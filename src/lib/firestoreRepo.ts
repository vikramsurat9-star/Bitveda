import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  db,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from './firebase';
import {
  isPermissionDeniedError,
  isTransientFirestoreError,
  resolveProfileEmail,
} from './firebaseConfig';
import {
  DEFAULT_BUY_SETTINGS,
  DEFAULT_DEPOSIT_SETTINGS,
  DEFAULT_PAYMENT_OPTIONS,
  DEFAULT_SITE_SETTINGS,
  generateReferralCode,
} from '../utils/exchange';
import { normalizeWhatsappNumber } from '../utils/whatsapp';
import type {
  BannerSlide,
  BuyOrder,
  BuyOrderStatus,
  BuySettings,
  DepositSettings,
  PaymentOption,
  SellOrder,
  SiteSettings,
  SupportMessage,
  SupportThread,
  SupportThreadStatus,
  UserAccount,
  WalletTransaction,
  WithdrawalStatus,
} from '../types/bitveda';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

// ---------------------------------------------------------
// Admin Check
// ---------------------------------------------------------
export async function checkIsAdmin(firebaseUser: User): Promise<boolean> {
  if (isAdminEmail(firebaseUser.email, firebaseUser.emailVerified)) {
    return true;
  }
  const path = `admins/${firebaseUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------------------------------------------------------
// User Profile (/users/{uid})
// ---------------------------------------------------------
const inFlightProfiles = new Map<string, Promise<UserAccount>>();

export async function ensureUserProfile(firebaseUser: User): Promise<UserAccount> {
  const existingPromise = inFlightProfiles.get(firebaseUser.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const email = clampStr(firebaseUser.email ?? '', 160).toLowerCase();
  const rawName = clampStr(
    firebaseUser.displayName ?? email.split('@')[0] ?? 'Bitveda Trader',
    100
  );
  const fullName = rawName.length >= 2 ? rawName : 'Bitveda Trader';
  const referralCode = generateReferralCode(fullName, email);

  const fallbackAccount: UserAccount = {
    id: firebaseUser.uid,
    fullName,
    mobile: '',
    email,
    referralCode,
    createdAt: new Date().toISOString(),
  };

  // Firestore rules require email_verified == true for creating/updating user profiles.
  // Keep newly signed-up email/password accounts in memory until they verify their email.
  if (!firebaseUser.emailVerified) {
    return fallbackAccount;
  }

  const task = (async (): Promise<UserAccount> => {
    const path = `users/${firebaseUser.uid}`;
    const ref = doc(db, 'users', firebaseUser.uid);
    const retryDelays = [700, 1600];

    const mapExisting = (data: Record<string, unknown>, activeEmail: string): UserAccount => ({
      id: String(data.uid ?? firebaseUser.uid),
      fullName: String(data.fullName ?? fullName),
      mobile: String(data.mobile ?? ''),
      email: String(data.email ?? activeEmail),
      referralCode: String(data.referralCode ?? referralCode),
      createdAt: toIsoString(data.createdAt),
    });

    // Ensure the signed JWT ID token carries email_verified == true and the matching email claim.
    // After email-link verification, user.emailVerified can flip true while the cached JWT is still stale.
    let activeEmail = email;
    try {
      let tokenResult = await firebaseUser.getIdTokenResult();
      if (tokenResult.claims.email_verified !== true) {
        tokenResult = await firebaseUser.getIdTokenResult(true);
      }
      if (tokenResult.claims.email_verified !== true) {
        return fallbackAccount;
      }
      activeEmail = resolveProfileEmail(tokenResult.claims.email, firebaseUser.email) || email;
    } catch {
      // Proceed with fallback email check if offline/token fetch fails transiently
    }

    const activeAccount: UserAccount = {
      ...fallbackAccount,
      email: activeEmail,
      referralCode: generateReferralCode(fullName, activeEmail),
    };

    if (!activeEmail) {
      return activeAccount;
    }

    let didRefreshForPermission = false;
    let currentOp: OperationType = OperationType.GET;

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        currentOp = OperationType.GET;
        const snap = await getDoc(ref);
        if (snap.exists()) {
          return mapExisting(snap.data(), activeEmail);
        }

        currentOp = OperationType.CREATE;
        await setDoc(ref, {
          uid: firebaseUser.uid,
          fullName,
          mobile: '',
          email: activeEmail,
          referralCode: activeAccount.referralCode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return activeAccount;
      } catch (error) {
        if (isTransientFirestoreError(error)) {
          if (attempt < retryDelays.length) {
            await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
            continue;
          }
          // Transient offline/backend hiccup — keep user signed in smoothly without crashing
          return activeAccount;
        }

        if (isPermissionDeniedError(error) && !didRefreshForPermission) {
          didRefreshForPermission = true;
          try {
            // Force-refresh ID token and allow Firestore's auth listener a moment to pick it up
            const freshToken = await firebaseUser.getIdTokenResult(true);
            if (freshToken.claims.email_verified !== true) {
              return activeAccount;
            }
            activeEmail = resolveProfileEmail(freshToken.claims.email, firebaseUser.email) || activeEmail;
            activeAccount.email = activeEmail;
            activeAccount.referralCode = generateReferralCode(fullName, activeEmail);

            await new Promise((resolve) => setTimeout(resolve, 350));

            // Re-check server doc in case another tab already created it (setDoc would hit update rule)
            try {
              const serverSnap = await getDocFromServer(ref);
              if (serverSnap.exists()) {
                return mapExisting(serverSnap.data(), activeEmail);
              }
            } catch {
              // Ignore transient read errors and let the retry attempt handle it
            }

            currentOp = OperationType.CREATE;
            await setDoc(ref, {
              uid: firebaseUser.uid,
              fullName,
              mobile: '',
              email: activeEmail,
              referralCode: activeAccount.referralCode,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return activeAccount;
          } catch (retryError) {
            if (isTransientFirestoreError(retryError)) {
              return activeAccount;
            }
            handleFirestoreError(retryError, currentOp, path);
          }
        }

        handleFirestoreError(error, currentOp, path);
      }
    }

    return activeAccount;
  })().finally(() => {
    inFlightProfiles.delete(firebaseUser.uid);
  });

  inFlightProfiles.set(firebaseUser.uid, task);
  return task;
}

export async function updateUserProfile(
  uid: string,
  patch: { fullName: string; mobile: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: clampStr(patch.fullName, 100),
      mobile: patch.mobile.replace(/\D/g, '').slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------
// Public Settings (/settings/deposit & /paymentOptions)
// ---------------------------------------------------------
export function subscribeDepositSettings(
  onData: (settings: DepositSettings | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'settings/deposit';
  return onSnapshot(
    doc(db, 'settings', 'deposit'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        networkLabel: String(d.networkLabel ?? 'TRC20'),
        walletAddress: String(d.walletAddress ?? ''),
        minUsdt: Number(d.minUsdt ?? 10),
        maxUsdt: Number(d.maxUsdt ?? 50000),
        receivingAccountName: String(d.receivingAccountName ?? 'Bitveda Treasury Desk'),
        receivingNote: String(d.receivingNote ?? ''),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function saveDepositSettingsToDb(settings: DepositSettings): Promise<void> {
  const path = 'settings/deposit';
  try {
    await setDoc(doc(db, 'settings', 'deposit'), {
      networkLabel: clampStr(settings.networkLabel, 20).toUpperCase(),
      walletAddress: clampStr(settings.walletAddress, 120),
      minUsdt: Number(settings.minUsdt),
      maxUsdt: Number(settings.maxUsdt),
      receivingAccountName: clampStr(settings.receivingAccountName, 100),
      receivingNote: clampStr(settings.receivingNote, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeBuySettings(
  onData: (settings: BuySettings | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'settings/buy';
  return onSnapshot(
    doc(db, 'settings', 'buy'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        buyRate: Number(d.buyRate ?? 121),
        minBuyInr: Number(d.minBuyInr ?? 500),
        maxBuyInr: Number(d.maxBuyInr ?? 500000),
        upiId: String(d.upiId ?? 'bitveda@upi'),
        upiPayeeName: String(d.upiPayeeName ?? 'Bitveda Exchange Desk'),
        upiQrImageUrl: String(d.upiQrImageUrl ?? ''),
        upiNote: String(d.upiNote ?? ''),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function saveBuySettingsToDb(settings: BuySettings): Promise<void> {
  const path = 'settings/buy';
  try {
    await setDoc(doc(db, 'settings', 'buy'), {
      buyRate: Number(settings.buyRate),
      minBuyInr: Number(settings.minBuyInr),
      maxBuyInr: Number(settings.maxBuyInr),
      upiId: clampStr(settings.upiId, 100),
      upiPayeeName: clampStr(settings.upiPayeeName, 100),
      upiQrImageUrl: clampStr(settings.upiQrImageUrl, 500),
      upiNote: clampStr(settings.upiNote, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'settings/site';
  return onSnapshot(
    doc(db, 'settings', 'site'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        brandName: String(d.brandName ?? DEFAULT_SITE_SETTINGS.brandName),
        logoImageUrl: String(d.logoImageUrl ?? ''),
        bannerText: String(d.bannerText ?? ''),
        heroEyebrow: String(d.heroEyebrow ?? DEFAULT_SITE_SETTINGS.heroEyebrow),
        heroTitle: String(d.heroTitle ?? DEFAULT_SITE_SETTINGS.heroTitle),
        heroHighlight: String(d.heroHighlight ?? DEFAULT_SITE_SETTINGS.heroHighlight),
        heroSubtitle: String(d.heroSubtitle ?? DEFAULT_SITE_SETTINGS.heroSubtitle),
        heroImageUrl: String(d.heroImageUrl ?? ''),
        heroImageAlt: String(d.heroImageAlt ?? DEFAULT_SITE_SETTINGS.heroImageAlt),
        promoHeading: String(d.promoHeading ?? ''),
        promoDescription: String(d.promoDescription ?? ''),
        promoImageUrl: String(d.promoImageUrl ?? ''),
        footerTagline: String(d.footerTagline ?? DEFAULT_SITE_SETTINGS.footerTagline),
        footerCopyright: String(d.footerCopyright ?? DEFAULT_SITE_SETTINGS.footerCopyright),
        primaryColor: String(d.primaryColor ?? DEFAULT_SITE_SETTINGS.primaryColor),
        primaryHoverColor: String(d.primaryHoverColor ?? DEFAULT_SITE_SETTINGS.primaryHoverColor),
        accentColor: String(d.accentColor ?? DEFAULT_SITE_SETTINGS.accentColor),
        backgroundColor: String(d.backgroundColor ?? DEFAULT_SITE_SETTINGS.backgroundColor),
        surfaceColor: String(d.surfaceColor ?? DEFAULT_SITE_SETTINGS.surfaceColor),
        textColor: String(d.textColor ?? DEFAULT_SITE_SETTINGS.textColor),
        footerBgColor: String(d.footerBgColor ?? DEFAULT_SITE_SETTINGS.footerBgColor),
        walletBgColor: String(
          d.walletBgColor ?? d.footerBgColor ?? DEFAULT_SITE_SETTINGS.walletBgColor
        ),
        whatsappNumber: typeof d.whatsappNumber === 'string' ? normalizeWhatsappNumber(d.whatsappNumber) : '',
        whatsappMessage:
          typeof d.whatsappMessage === 'string'
            ? d.whatsappMessage
            : DEFAULT_SITE_SETTINGS.whatsappMessage,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function saveSiteSettingsToDb(settings: SiteSettings): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      brandName: clampStr(settings.brandName, 40),
      logoImageUrl: clampStr(settings.logoImageUrl, 500),
      bannerText: clampStr(settings.bannerText, 220),
      heroEyebrow: clampStr(settings.heroEyebrow, 100),
      heroTitle: clampStr(settings.heroTitle, 100),
      heroHighlight: clampStr(settings.heroHighlight, 100),
      heroSubtitle: clampStr(settings.heroSubtitle, 350),
      heroImageUrl: clampStr(settings.heroImageUrl, 500),
      heroImageAlt: clampStr(settings.heroImageAlt, 120),
      promoHeading: clampStr(settings.promoHeading, 100),
      promoDescription: clampStr(settings.promoDescription, 260),
      promoImageUrl: clampStr(settings.promoImageUrl, 500),
      footerTagline: clampStr(settings.footerTagline, 280),
      footerCopyright: clampStr(settings.footerCopyright, 180),
      primaryColor: clampStr(settings.primaryColor, 7).toUpperCase(),
      primaryHoverColor: clampStr(settings.primaryHoverColor, 7).toUpperCase(),
      accentColor: clampStr(settings.accentColor, 7).toUpperCase(),
      backgroundColor: clampStr(settings.backgroundColor, 7).toUpperCase(),
      surfaceColor: clampStr(settings.surfaceColor, 7).toUpperCase(),
      textColor: clampStr(settings.textColor, 7).toUpperCase(),
      footerBgColor: clampStr(settings.footerBgColor, 7).toUpperCase(),
      walletBgColor: clampStr(settings.walletBgColor, 7).toUpperCase(),
      whatsappNumber: normalizeWhatsappNumber(settings.whatsappNumber),
      whatsappMessage: clampStr(settings.whatsappMessage, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeBannerSlides(
  onData: (slides: BannerSlide[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'bannerSlides';
  const q = query(collection(db, path), orderBy('order', 'asc'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const items: BannerSlide[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          imageUrl: String(d.imageUrl ?? ''),
          title: String(d.title ?? ''),
          linkUrl: String(d.linkUrl ?? ''),
          order: Number(d.order ?? 0),
          enabled: Boolean(d.enabled),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function saveBannerSlideToDb(slide: BannerSlide): Promise<void> {
  const path = `bannerSlides/${slide.id}`;
  try {
    await setDoc(doc(db, 'bannerSlides', slide.id), {
      id: clampStr(slide.id, 128),
      imageUrl: clampStr(slide.imageUrl, 500),
      title: clampStr(slide.title, 80),
      linkUrl: clampStr(slide.linkUrl, 300),
      order: Math.max(0, Math.min(999, Math.round(Number(slide.order) || 0))),
      enabled: Boolean(slide.enabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBannerSlideFromDb(slideId: string): Promise<void> {
  const path = `bannerSlides/${slideId}`;
  try {
    await deleteDoc(doc(db, 'bannerSlides', slideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePaymentOptions(
  onData: (options: PaymentOption[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'paymentOptions';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: PaymentOption[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          label: String(d.label ?? ''),
          railType: d.railType === 'upi' ? 'upi' : 'bank',
          rate: Number(d.rate ?? 119),
          feePercent: Number(d.feePercent ?? 0),
          processingTime: String(d.processingTime ?? 'Instant'),
          instructions: String(d.instructions ?? ''),
          enabled: Boolean(d.enabled),
          isDefault: typeof d.isDefault === 'boolean' ? d.isDefault : undefined,
          upiId: typeof d.upiId === 'string' ? d.upiId : undefined,
          upiQrImageUrl: typeof d.upiQrImageUrl === 'string' ? d.upiQrImageUrl : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function savePaymentOptionToDb(option: PaymentOption): Promise<void> {
  const path = `paymentOptions/${option.id}`;
  try {
    await setDoc(
      doc(db, 'paymentOptions', option.id),
      stripUndefined({
        id: clampStr(option.id, 128),
        label: clampStr(option.label, 60),
        railType: option.railType,
        rate: Number(option.rate),
        feePercent: Number(option.feePercent),
        processingTime: clampStr(option.processingTime, 60),
        instructions: clampStr(option.instructions, 300),
        enabled: Boolean(option.enabled),
        isDefault: option.isDefault,
        upiId: option.upiId !== undefined ? clampStr(option.upiId, 100) : undefined,
        upiQrImageUrl:
          option.upiQrImageUrl !== undefined ? clampStr(option.upiQrImageUrl, 500) : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePaymentOptionFromDb(optionId: string): Promise<void> {
  const path = `paymentOptions/${optionId}`;
  try {
    await deleteDoc(doc(db, 'paymentOptions', optionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultsToDb(): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'deposit'), {
    networkLabel: DEFAULT_DEPOSIT_SETTINGS.networkLabel,
    walletAddress: DEFAULT_DEPOSIT_SETTINGS.walletAddress,
    minUsdt: DEFAULT_DEPOSIT_SETTINGS.minUsdt,
    maxUsdt: DEFAULT_DEPOSIT_SETTINGS.maxUsdt,
    receivingAccountName: DEFAULT_DEPOSIT_SETTINGS.receivingAccountName,
    receivingNote: DEFAULT_DEPOSIT_SETTINGS.receivingNote,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'settings', 'buy'), {
    buyRate: DEFAULT_BUY_SETTINGS.buyRate,
    minBuyInr: DEFAULT_BUY_SETTINGS.minBuyInr,
    maxBuyInr: DEFAULT_BUY_SETTINGS.maxBuyInr,
    upiId: DEFAULT_BUY_SETTINGS.upiId,
    upiPayeeName: DEFAULT_BUY_SETTINGS.upiPayeeName,
    upiQrImageUrl: DEFAULT_BUY_SETTINGS.upiQrImageUrl,
    upiNote: DEFAULT_BUY_SETTINGS.upiNote,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'settings', 'site'), {
    ...DEFAULT_SITE_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  for (const opt of DEFAULT_PAYMENT_OPTIONS) {
    batch.set(
      doc(db, 'paymentOptions', opt.id),
      stripUndefined({
        id: opt.id,
        label: opt.label,
        railType: opt.railType,
        rate: opt.rate,
        feePercent: opt.feePercent,
        processingTime: opt.processingTime,
        instructions: opt.instructions,
        enabled: opt.enabled,
        isDefault: opt.isDefault,
        upiId: opt.upiId,
        upiQrImageUrl: opt.upiQrImageUrl,
        updatedAt: serverTimestamp(),
      })
    );
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/deposit');
  }
}

// ---------------------------------------------------------
// Orders (/orders/{orderId})
// ---------------------------------------------------------
function mapOrderDoc(docId: string, d: Record<string, unknown>): SellOrder {
  return {
    id: docId,
    userId: typeof d.userId === 'string' ? d.userId : undefined,
    usdtAmount: Number(d.usdtAmount ?? 0),
    rate: Number(d.rate ?? 0),
    inrAmount: Number(d.inrAmount ?? 0),
    payoutMethod: d.payoutMethod === 'upi' ? 'upi' : 'bank',
    paymentOptionId: typeof d.paymentOptionId === 'string' ? d.paymentOptionId : undefined,
    paymentOptionLabel: typeof d.paymentOptionLabel === 'string' ? d.paymentOptionLabel : undefined,
    feePercent: typeof d.feePercent === 'number' ? d.feePercent : undefined,
    beneficiaryName: String(d.beneficiaryName ?? ''),
    accountIdentifier: String(d.accountIdentifier ?? ''),
    ifscCode: typeof d.ifscCode === 'string' ? d.ifscCode : undefined,
    network: String(d.network ?? 'TRC20'),
    depositAddress: String(d.depositAddress ?? ''),
    txHash: typeof d.txHash === 'string' ? d.txHash : undefined,
    adminNote: typeof d.adminNote === 'string' ? d.adminNote : undefined,
    creditedToWallet: Boolean(d.creditedToWallet),
    status: (d.status as SellOrder['status']) ?? 'Awaiting Deposit',
    createdAt: toIsoString(d.createdAt),
  };
}

export function subscribeOrders(
  uid: string,
  isAdmin: boolean,
  onData: (orders: SellOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = isAdmin
    ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
    : query(
        collection(db, path),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(100)
      );

  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function createOrderInDb(order: SellOrder, ownerUid: string): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await setDoc(
      doc(db, 'orders', order.id),
      stripUndefined({
        id: clampStr(order.id, 128),
        userId: clampStr(ownerUid, 128),
        usdtAmount: Number(order.usdtAmount),
        rate: Number(order.rate),
        inrAmount: Number(order.inrAmount),
        payoutMethod: order.payoutMethod,
        paymentOptionId: order.paymentOptionId ? clampStr(order.paymentOptionId, 128) : undefined,
        paymentOptionLabel: order.paymentOptionLabel
          ? clampStr(order.paymentOptionLabel, 60)
          : undefined,
        feePercent: typeof order.feePercent === 'number' ? order.feePercent : undefined,
        beneficiaryName: clampStr(order.beneficiaryName, 100),
        accountIdentifier: clampStr(order.accountIdentifier, 100),
        ifscCode: order.ifscCode ? clampStr(order.ifscCode, 20) : undefined,
        network: clampStr(order.network, 20),
        depositAddress: clampStr(order.depositAddress, 120),
        txHash: order.txHash ? clampStr(order.txHash, 160) : undefined,
        adminNote: order.adminNote ? clampStr(order.adminNote, 500) : undefined,
        creditedToWallet: false,
        status: 'Awaiting Deposit',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderInDb(
  orderId: string,
  patch: Partial<SellOrder>
): Promise<void> {
  const path = `orders/${orderId}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.txHash !== undefined) cleanPatch.txHash = clampStr(patch.txHash, 160);
  if (patch.adminNote !== undefined) cleanPatch.adminNote = clampStr(patch.adminNote, 500);
  if (patch.creditedToWallet !== undefined) cleanPatch.creditedToWallet = Boolean(patch.creditedToWallet);

  try {
    await updateDoc(doc(db, 'orders', orderId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function settleOrderAndCreditWalletAtomic(order: SellOrder): Promise<void> {
  if (!order.userId) {
    throw new Error('Cannot credit wallet: order is missing userId.');
  }
  const orderRef = doc(db, 'orders', order.id);
  const creditId = `CR-${order.id.replace(/^BV-/, '')}`;
  const txRef = doc(db, 'walletTransactions', creditId);

  const batch = writeBatch(db);
  batch.update(orderRef, {
    status: 'Settled',
    creditedToWallet: true,
    updatedAt: serverTimestamp(),
  });
  batch.set(txRef, {
    id: creditId,
    userId: order.userId,
    type: 'credit',
    amountInr: Number(order.inrAmount),
    orderId: order.id,
    description: clampStr(
      `Sale of ${order.usdtAmount} USDT (${order.paymentOptionLabel ?? 'INR'})`,
      200
    ),
    status: 'Credited',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${order.id}`);
  }
}

export async function deleteOrderFromDb(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------
// Wallet Transactions (/walletTransactions/{txId})
// ---------------------------------------------------------
function mapWalletTxDoc(docId: string, d: Record<string, unknown>): WalletTransaction {
  return {
    id: docId,
    userId: typeof d.userId === 'string' ? d.userId : undefined,
    type: d.type === 'credit' ? 'credit' : 'withdrawal',
    amountInr: Number(d.amountInr ?? 0),
    orderId: typeof d.orderId === 'string' ? d.orderId : undefined,
    description: String(d.description ?? ''),
    payoutMethod:
      d.payoutMethod === 'bank' || d.payoutMethod === 'upi' ? d.payoutMethod : undefined,
    paymentOptionLabel: typeof d.paymentOptionLabel === 'string' ? d.paymentOptionLabel : undefined,
    beneficiaryName: typeof d.beneficiaryName === 'string' ? d.beneficiaryName : undefined,
    accountIdentifier: typeof d.accountIdentifier === 'string' ? d.accountIdentifier : undefined,
    ifscCode: typeof d.ifscCode === 'string' ? d.ifscCode : undefined,
    status: (d.status as WalletTransaction['status']) ?? 'Pending',
    adminNote: typeof d.adminNote === 'string' ? d.adminNote : undefined,
    createdAt: toIsoString(d.createdAt),
  };
}

export function subscribeWalletTransactions(
  uid: string,
  isAdmin: boolean,
  onData: (txs: WalletTransaction[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'walletTransactions';
  const q = isAdmin
    ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
    : query(
        collection(db, path),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(100)
      );

  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapWalletTxDoc(docSnap.id, docSnap.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function createWithdrawalInDb(
  tx: WalletTransaction,
  ownerUid: string
): Promise<void> {
  const path = `walletTransactions/${tx.id}`;
  try {
    await setDoc(
      doc(db, 'walletTransactions', tx.id),
      stripUndefined({
        id: clampStr(tx.id, 128),
        userId: clampStr(ownerUid, 128),
        type: 'withdrawal',
        amountInr: Number(tx.amountInr),
        description: clampStr(tx.description, 200),
        payoutMethod: tx.payoutMethod,
        paymentOptionLabel: tx.paymentOptionLabel
          ? clampStr(tx.paymentOptionLabel, 60)
          : undefined,
        beneficiaryName: tx.beneficiaryName ? clampStr(tx.beneficiaryName, 100) : undefined,
        accountIdentifier: tx.accountIdentifier ? clampStr(tx.accountIdentifier, 100) : undefined,
        ifscCode: tx.ifscCode ? clampStr(tx.ifscCode, 20) : undefined,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWithdrawalInDb(
  id: string,
  patch: { status?: WithdrawalStatus; adminNote?: string }
): Promise<void> {
  const path = `walletTransactions/${id}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.adminNote !== undefined) cleanPatch.adminNote = clampStr(patch.adminNote, 500);
  try {
    await updateDoc(doc(db, 'walletTransactions', id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWithdrawalFromDb(id: string): Promise<void> {
  const path = `walletTransactions/${id}`;
  try {
    await deleteDoc(doc(db, 'walletTransactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------
// Buy Orders (/buyOrders/{buyOrderId})
// ---------------------------------------------------------
function mapBuyOrderDoc(docId: string, d: Record<string, unknown>): BuyOrder {
  return {
    id: docId,
    userId: typeof d.userId === 'string' ? d.userId : undefined,
    buyerName: String(d.buyerName ?? ''),
    inrAmount: Number(d.inrAmount ?? 0),
    buyRate: Number(d.buyRate ?? 0),
    usdtAmount: Number(d.usdtAmount ?? 0),
    network: String(d.network ?? 'TRC20'),
    receivingWalletAddress: String(d.receivingWalletAddress ?? ''),
    upiId: String(d.upiId ?? ''),
    paymentMethod: d.paymentMethod === 'wallet' ? 'wallet' : 'upi',
    walletTxId: typeof d.walletTxId === 'string' ? d.walletTxId : undefined,
    utrRef: typeof d.utrRef === 'string' ? d.utrRef : undefined,
    adminNote: typeof d.adminNote === 'string' ? d.adminNote : undefined,
    status: (d.status as BuyOrderStatus) ?? 'Awaiting Verification',
    createdAt: toIsoString(d.createdAt),
  };
}

export function subscribeBuyOrders(
  uid: string,
  isAdmin: boolean,
  onData: (orders: BuyOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'buyOrders';
  const q = isAdmin
    ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
    : query(
        collection(db, path),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(100)
      );

  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapBuyOrderDoc(docSnap.id, docSnap.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function createBuyOrderInDb(order: BuyOrder, ownerUid: string): Promise<void> {
  const path = `buyOrders/${order.id}`;
  try {
    await setDoc(
      doc(db, 'buyOrders', order.id),
      stripUndefined({
        id: clampStr(order.id, 128),
        userId: clampStr(ownerUid, 128),
        buyerName: clampStr(order.buyerName, 100),
        inrAmount: Number(order.inrAmount),
        buyRate: Number(order.buyRate),
        usdtAmount: Number(order.usdtAmount),
        network: clampStr(order.network, 20),
        receivingWalletAddress: clampStr(order.receivingWalletAddress, 120),
        upiId: clampStr(order.upiId, 100),
        paymentMethod: 'upi',
        utrRef: order.utrRef ? clampStr(order.utrRef, 100) : undefined,
        adminNote: order.adminNote ? clampStr(order.adminNote, 500) : undefined,
        status: 'Awaiting Verification',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createBuyOrderWithWalletAtomic(
  order: BuyOrder,
  walletTxId: string,
  ownerUid: string
): Promise<void> {
  const buyRef = doc(db, 'buyOrders', order.id);
  const txRef = doc(db, 'walletTransactions', walletTxId);
  const safeAmount = Number(order.inrAmount);
  const batch = writeBatch(db);

  batch.set(
    buyRef,
    stripUndefined({
      id: clampStr(order.id, 128),
      userId: clampStr(ownerUid, 128),
      buyerName: clampStr(order.buyerName, 100),
      inrAmount: safeAmount,
      buyRate: Number(order.buyRate),
      usdtAmount: Number(order.usdtAmount),
      network: clampStr(order.network, 20),
      receivingWalletAddress: clampStr(order.receivingWalletAddress, 120),
      upiId: 'WALLET',
      paymentMethod: 'wallet',
      walletTxId: clampStr(walletTxId, 128),
      utrRef: clampStr(walletTxId, 100),
      adminNote: order.adminNote ? clampStr(order.adminNote, 500) : undefined,
      status: 'Awaiting Verification',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  batch.set(txRef, {
    id: clampStr(walletTxId, 128),
    userId: clampStr(ownerUid, 128),
    type: 'withdrawal',
    amountInr: safeAmount,
    orderId: clampStr(order.id, 128),
    description: clampStr(`Buy ${order.usdtAmount} USDT via Wallet (${order.id})`, 200),
    paymentOptionLabel: 'Wallet Payment',
    beneficiaryName: clampStr(order.buyerName, 100),
    accountIdentifier: 'BITVEDA-WALLET',
    status: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `buyOrders/${order.id}`);
  }
}

export async function updateBuyOrderInDb(
  buyOrderId: string,
  patch: { status?: BuyOrderStatus; utrRef?: string; adminNote?: string }
): Promise<void> {
  const path = `buyOrders/${buyOrderId}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.utrRef !== undefined) cleanPatch.utrRef = clampStr(patch.utrRef, 100);
  if (patch.adminNote !== undefined) cleanPatch.adminNote = clampStr(patch.adminNote, 500);
  try {
    await updateDoc(doc(db, 'buyOrders', buyOrderId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBuyOrderWithWalletSync(
  order: BuyOrder,
  patch: { status?: BuyOrderStatus; utrRef?: string; adminNote?: string }
): Promise<void> {
  const buyRef = doc(db, 'buyOrders', order.id);
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.utrRef !== undefined) cleanPatch.utrRef = clampStr(patch.utrRef, 100);
  if (patch.adminNote !== undefined) cleanPatch.adminNote = clampStr(patch.adminNote, 500);

  if (order.paymentMethod !== 'wallet' || !order.walletTxId || patch.status === undefined) {
    return updateBuyOrderInDb(order.id, patch);
  }

  let mappedWalletStatus: WithdrawalStatus = 'Pending';
  if (patch.status === 'Completed') mappedWalletStatus = 'Paid';
  else if (patch.status === 'Rejected') mappedWalletStatus = 'Rejected';
  else if (patch.status === 'Processing') mappedWalletStatus = 'Processing';

  const txPatch: Record<string, unknown> = {
    status: mappedWalletStatus,
    updatedAt: serverTimestamp(),
  };
  if (patch.adminNote !== undefined) {
    txPatch.adminNote = clampStr(
      patch.status === 'Rejected' && !patch.adminNote.trim()
        ? `Refunded: buy order ${order.id} rejected`
        : patch.adminNote,
      500
    );
  } else if (patch.status === 'Rejected') {
    txPatch.adminNote = clampStr(`Refunded: buy order ${order.id} rejected`, 500);
  }

  const batch = writeBatch(db);
  batch.update(buyRef, cleanPatch);
  batch.update(doc(db, 'walletTransactions', order.walletTxId), txPatch);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `buyOrders/${order.id}`);
  }
}

export async function deleteBuyOrderFromDb(buyOrderId: string): Promise<void> {
  const path = `buyOrders/${buyOrderId}`;
  try {
    await deleteDoc(doc(db, 'buyOrders', buyOrderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------
// Rate Alerts (/rateAlerts/{alertId})
// ---------------------------------------------------------
export async function saveRateAlertToDb(email: string): Promise<void> {
  const clean = clampStr(email.toLowerCase(), 160);
  const safeId = `alert-${Date.now()}-${clean.replace(/[^a-z0-9]/g, '').slice(0, 12)}`;
  const path = `rateAlerts/${safeId}`;
  try {
    await setDoc(doc(db, 'rateAlerts', safeId), {
      email: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchRateAlertCountForAdmin(): Promise<number> {
  const path = 'rateAlerts';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------
// Live Support Chat (/supportThreads/{userId} & messages)
// ---------------------------------------------------------
function formatChatTime(val: unknown): string {
  const date = val instanceof Timestamp ? val.toDate() : new Date(toIsoString(val));
  if (Number.isNaN(date.getTime())) return 'Now';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function mapSupportThreadDoc(docId: string, d: Record<string, unknown>): SupportThread {
  return {
    uid: typeof d.uid === 'string' ? d.uid : docId,
    userName: String(d.userName ?? 'Bitveda Trader'),
    userEmail: String(d.userEmail ?? ''),
    lastMessage: String(d.lastMessage ?? ''),
    lastSender: d.lastSender === 'admin' ? 'admin' : 'user',
    unreadForAdmin: Number(d.unreadForAdmin ?? 0),
    unreadForUser: Number(d.unreadForUser ?? 0),
    status: d.status === 'resolved' ? 'resolved' : 'open',
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt),
  };
}

function mapSupportMessageDoc(docId: string, d: Record<string, unknown>): SupportMessage {
  return {
    id: docId,
    sender: d.sender === 'admin' ? 'admin' : 'user',
    senderName: typeof d.senderName === 'string' ? d.senderName : undefined,
    text: String(d.text ?? ''),
    timestamp: formatChatTime(d.createdAt),
    createdAt: toIsoString(d.createdAt),
  };
}

function generateMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `msg-${Date.now()}-${rand}`;
}

export function subscribeUserSupportThread(
  uid: string,
  onData: (thread: SupportThread | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `supportThreads/${uid}`;
  return onSnapshot(
    doc(db, 'supportThreads', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapSupportThreadDoc(snap.id, snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribeSupportThreadsForAdmin(
  onData: (threads: SupportThread[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'supportThreads';
  const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapSupportThreadDoc(docSnap.id, docSnap.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribeSupportMessages(
  userId: string,
  onData: (messages: SupportMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `supportThreads/${userId}/messages`;
  const q = query(collection(db, 'supportThreads', userId, 'messages'), orderBy('createdAt', 'asc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapSupportMessageDoc(docSnap.id, docSnap.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function sendUserSupportMessage(
  user: { id: string; fullName: string; email: string },
  text: string
): Promise<void> {
  const cleanText = clampStr(text, 1000);
  if (!cleanText) return;
  const rawName = clampStr(user.fullName, 100);
  const safeName = rawName.length >= 2 ? rawName : 'Bitveda Trader';
  const safeEmail = clampStr(user.email, 160).toLowerCase();
  const preview = cleanText.slice(0, 500);
  const threadRef = doc(db, 'supportThreads', user.id);
  const msgId = generateMessageId();
  const msgRef = doc(db, 'supportThreads', user.id, 'messages', msgId);
  const path = `supportThreads/${user.id}`;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(threadRef);
      if (!snap.exists()) {
        tx.set(threadRef, {
          uid: user.id,
          userName: safeName,
          userEmail: safeEmail,
          lastMessage: preview,
          lastSender: 'user',
          unreadForAdmin: 1,
          unreadForUser: 0,
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const currentUnread = Number(snap.data().unreadForAdmin ?? 0);
        tx.update(threadRef, {
          userName: safeName,
          lastMessage: preview,
          lastSender: 'user',
          unreadForAdmin: Math.min(1000, currentUnread + 1),
          status: 'open',
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(msgRef, {
        id: msgId,
        sender: 'user',
        senderName: safeName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendAdminSupportReply(
  userId: string,
  adminName: string,
  text: string
): Promise<void> {
  const cleanText = clampStr(text, 1000);
  if (!cleanText) return;
  const safeAdminName = clampStr(adminName || 'Bitveda Support', 100) || 'Bitveda Support';
  const preview = cleanText.slice(0, 500);
  const threadRef = doc(db, 'supportThreads', userId);
  const msgId = generateMessageId();
  const msgRef = doc(db, 'supportThreads', userId, 'messages', msgId);
  const path = `supportThreads/${userId}`;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(threadRef);
      if (!snap.exists()) {
        throw new Error('Conversation thread no longer exists.');
      }
      const currentUnreadUser = Number(snap.data().unreadForUser ?? 0);
      tx.update(threadRef, {
        lastMessage: preview,
        lastSender: 'admin',
        unreadForAdmin: 0,
        unreadForUser: Math.min(1000, currentUnreadUser + 1),
        status: 'open',
        updatedAt: serverTimestamp(),
      });
      tx.set(msgRef, {
        id: msgId,
        sender: 'admin',
        senderName: safeAdminName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markSupportThreadReadByUser(uid: string): Promise<void> {
  const path = `supportThreads/${uid}`;
  try {
    await updateDoc(doc(db, 'supportThreads', uid), {
      unreadForUser: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markSupportThreadReadByAdmin(userId: string): Promise<void> {
  const path = `supportThreads/${userId}`;
  try {
    await updateDoc(doc(db, 'supportThreads', userId), {
      unreadForAdmin: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSupportThreadStatus(
  userId: string,
  status: SupportThreadStatus
): Promise<void> {
  const path = `supportThreads/${userId}`;
  try {
    await updateDoc(doc(db, 'supportThreads', userId), {
      status,
      unreadForAdmin: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportThread(userId: string): Promise<void> {
  const path = `supportThreads/${userId}`;
  try {
    const msgsSnap = await getDocs(
      query(collection(db, 'supportThreads', userId, 'messages'), limit(150))
    );
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    batch.delete(doc(db, 'supportThreads', userId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
