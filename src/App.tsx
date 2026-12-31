import { useEffect, useState } from 'react';
import { onAuthStateChanged, reload, sendEmailVerification, signOut } from 'firebase/auth';
import { Header } from './components/Header';
import { HeroSection, type TradeMode } from './components/HeroSection';
import { EducationalGuide } from './components/EducationalGuide';
import { HowItWorksSection } from './components/HowItWorksSection';
import { FeaturesSection } from './components/FeaturesSection';
import { ReferralSection } from './components/ReferralSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { SellOrderModal } from './components/SellOrderModal';
import { BuyOrderModal } from './components/BuyOrderModal';
import { AccountDrawer } from './components/AccountDrawer';
import { WalletDrawer } from './components/WalletDrawer';
import { SupportDrawer } from './components/SupportDrawer';
import { LegalModal } from './components/LegalModal';
import { AdminPanel } from './components/AdminPanel';
import { FrontBannerCarousel } from './components/FrontBannerCarousel';
import { HomeWalletSection } from './components/HomeWalletSection';
import { ScanPayModal } from './components/ScanPayModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { auth, isAdminEmail, testConnection } from './lib/firebase';
import { isTransientFirestoreError } from './lib/firebaseConfig';
import {
  checkIsAdmin,
  createBuyOrderInDb,
  createBuyOrderWithWalletAtomic,
  createOrderInDb,
  createWithdrawalInDb,
  deleteBannerSlideFromDb,
  deleteBuyOrderFromDb,
  deleteOrderFromDb,
  deletePaymentOptionFromDb,
  deleteSupportThread,
  deleteWithdrawalFromDb,
  ensureUserProfile,
  markSupportThreadReadByAdmin,
  markSupportThreadReadByUser,
  saveBannerSlideToDb,
  saveBuySettingsToDb,
  saveDepositSettingsToDb,
  savePaymentOptionToDb,
  saveRateAlertToDb,
  saveSiteSettingsToDb,
  seedDefaultsToDb,
  sendAdminSupportReply,
  sendUserSupportMessage,
  settleOrderAndCreditWalletAtomic,
  subscribeBannerSlides,
  subscribeBuyOrders,
  subscribeBuySettings,
  subscribeDepositSettings,
  subscribeOrders,
  subscribePaymentOptions,
  subscribeSiteSettings,
  subscribeSupportMessages,
  subscribeSupportThreadsForAdmin,
  subscribeUserSupportThread,
  subscribeWalletTransactions,
  updateBuyOrderInDb,
  updateBuyOrderWithWalletSync,
  updateOrderInDb,
  updateSupportThreadStatus,
  updateWithdrawalInDb,
} from './lib/firestoreRepo';
import {
  calculateWalletBalance,
  DEFAULT_BUY_SETTINGS,
  DEFAULT_DEPOSIT_SETTINGS,
  DEFAULT_PAYMENT_OPTIONS,
  DEFAULT_SITE_SETTINGS,
  generateReferralCode,
  hexToRgba,
  mixHexColors,
  normalizeHexColor,
} from './utils/exchange';
import type {
  BannerSlide,
  BuyOrder,
  BuyOrderStatus,
  BuySettings,
  DepositSettings,
  LegalDocType,
  PaymentOption,
  SellOrder,
  SiteSettings,
  SupportMessage,
  SupportThread,
  SupportThreadStatus,
  UserAccount,
  WalletTransaction,
  WithdrawalStatus,
} from './types/bitveda';

function isAdminUrl(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'admin' || params.has('admin')) return true;
    const pathname = window.location.pathname.toLowerCase();
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return true;
    const hash = window.location.hash.toLowerCase();
    if (hash === '#admin' || hash === '#/admin') return true;
    return false;
  } catch {
    return false;
  }
}

export default function App() {
  const [view, setView] = useState<'site' | 'admin'>(() => (isAdminUrl() ? 'admin' : 'site'));

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [emailVerified, setEmailVerified] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [orders, setOrders] = useState<SellOrder[]>([]);
  const [buyOrders, setBuyOrders] = useState<BuyOrder[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([]);
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>([]);
  const [userSupportThread, setUserSupportThread] = useState<SupportThread | null>(null);
  const [userSupportMessages, setUserSupportMessages] = useState<SupportMessage[]>([]);
  const [paymentOptions, setPaymentOptions] = useState<PaymentOption[]>(DEFAULT_PAYMENT_OPTIONS);
  const [depositSettings, setDepositSettings] = useState<DepositSettings>(DEFAULT_DEPOSIT_SETTINGS);
  const [buySettings, setBuySettings] = useState<BuySettings>(DEFAULT_BUY_SETTINGS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [bannerSlides, setBannerSlides] = useState<BannerSlide[]>([]);
  const [promoImgFailed, setPromoImgFailed] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const [tradeMode, setTradeMode] = useState<TradeMode>('sell');
  const [amountInput, setAmountInput] = useState('100');
  const [buyAmountInput, setBuyAmountInput] = useState('5000');
  const [selectedOptionId, setSelectedOptionId] = useState<string>(DEFAULT_PAYMENT_OPTIONS[0].id);

  const [authOpen, setAuthOpen] = useState(false);
  const [sellOpen, setSellOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [scanPayOpen, setScanPayOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [pendingAction, setPendingAction] = useState<'sell' | 'buy' | 'account' | 'wallet' | 'scanPay' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => setToast(message);

  // 1. Validate Firestore connection on startup & sync admin URL changes
  useEffect(() => {
    void testConnection();
    const syncRoute = () => setView(isAdminUrl() ? 'admin' : 'site');
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // 2. Public config listeners (live rates, buy settings & deposit settings)
  useEffect(() => {
    const unsubSettings = subscribeDepositSettings(
      (next) => {
        if (next) setDepositSettings(next);
      },
      () => {
        // Keep local defaults on transient read errors
      }
    );

    const unsubBuySettings = subscribeBuySettings(
      (next) => {
        if (next) setBuySettings(next);
      },
      () => {
        // Keep local defaults on transient read errors
      }
    );

    const unsubSiteSettings = subscribeSiteSettings(
      (next) => {
        if (next) {
          setSiteSettings(next);
          setPromoImgFailed(false);
        }
      },
      () => {
        // Keep local defaults on transient read errors
      }
    );

    const unsubOptions = subscribePaymentOptions(
      (items) => {
        if (items.length > 0) {
          setPaymentOptions(items);
          setSelectedOptionId((prev) =>
            items.some((o) => o.id === prev && o.enabled)
              ? prev
              : (items.find((o) => o.enabled)?.id ?? items[0].id)
          );
        }
      },
      () => {
        // Keep local defaults on transient read errors
      }
    );

    return () => {
      unsubSettings();
      unsubBuySettings();
      unsubSiteSettings();
      unsubOptions();
    };
  }, []);

  // 2b. Apply live customizable site colors as CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    const primary = normalizeHexColor(siteSettings.primaryColor, DEFAULT_SITE_SETTINGS.primaryColor);
    const primaryHover = normalizeHexColor(
      siteSettings.primaryHoverColor,
      DEFAULT_SITE_SETTINGS.primaryHoverColor
    );
    const accent = normalizeHexColor(siteSettings.accentColor, DEFAULT_SITE_SETTINGS.accentColor);
    const bg = normalizeHexColor(siteSettings.backgroundColor, DEFAULT_SITE_SETTINGS.backgroundColor);
    const surface = normalizeHexColor(siteSettings.surfaceColor, DEFAULT_SITE_SETTINGS.surfaceColor);
    const ink = normalizeHexColor(siteSettings.textColor, DEFAULT_SITE_SETTINGS.textColor);
    const footerBg = normalizeHexColor(
      siteSettings.footerBgColor,
      DEFAULT_SITE_SETTINGS.footerBgColor
    );
    const walletBg = normalizeHexColor(
      siteSettings.walletBgColor,
      footerBg
    );

    root.style.setProperty('--bv-primary', primary);
    root.style.setProperty('--bv-primary-hover', primaryHover);
    root.style.setProperty('--bv-primary-soft', mixHexColors(primary, '#FFFFFF', 0.1));
    root.style.setProperty('--bv-primary-soft-2', mixHexColors(primary, '#FFFFFF', 0.05));
    root.style.setProperty('--bv-primary-glow', hexToRgba(primary, 0.16));
    root.style.setProperty('--bv-primary-cta-shadow', hexToRgba(primary, 0.5));
    root.style.setProperty('--bv-accent', accent);
    root.style.setProperty('--bv-accent-soft', mixHexColors(accent, '#FFFFFF', 0.1));
    root.style.setProperty('--bv-accent-glow', hexToRgba(accent, 0.14));
    root.style.setProperty('--bv-bg', bg);
    root.style.setProperty('--bv-surface', surface);
    root.style.setProperty('--bv-ink', ink);
    root.style.setProperty('--bv-footer-bg', footerBg);
    root.style.setProperty('--bv-footer-card', mixHexColors(footerBg, '#FFFFFF', 0.92));
    root.style.setProperty('--bv-wallet-bg', walletBg);

    root.style.setProperty('--color-brand', primary);
    root.style.setProperty('--color-brand-hover', primaryHover);
    root.style.setProperty('--color-brand-soft', mixHexColors(primary, '#FFFFFF', 0.1));
    root.style.setProperty('--color-usdt', accent);
    root.style.setProperty('--color-usdt-soft', mixHexColors(accent, '#FFFFFF', 0.1));
    root.style.setProperty('--color-ink', ink);
    root.style.setProperty('--color-navy-surface', footerBg);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', primary);
    }
  }, [siteSettings]);

  // 3. Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setFirebaseUid(null);
        setUser(null);
        setEmailVerified(true);
        setIsAdmin(false);
        setOrders([]);
        setBuyOrders([]);
        setWalletTransactions([]);
        setSupportThreads([]);
        setUserSupportThread(null);
        setUserSupportMessages([]);
        setBannerSlides([]);
        setAuthReady(true);
        return;
      }

      setFirebaseUid(fbUser.uid);
      setEmailVerified(Boolean(fbUser.emailVerified));
      // Set immediate admin flag for verified bootstrapped email so admin gate never stalls
      const emailAdmin = isAdminEmail(fbUser.email, fbUser.emailVerified);
      if (emailAdmin) {
        setIsAdmin(true);
      }

      const [profileResult, adminResult] = await Promise.allSettled([
        ensureUserProfile(fbUser),
        checkIsAdmin(fbUser),
      ]);

      if (profileResult.status === 'fulfilled') {
        setUser(profileResult.value);
      } else {
        if (!isTransientFirestoreError(profileResult.reason)) {
          console.error('Auth profile sync failed:', profileResult.reason);
        }
        const email = (fbUser.email ?? '').trim().toLowerCase();
        const rawName = (fbUser.displayName ?? email.split('@')[0] ?? 'Bitveda Trader').trim();
        const fullName = rawName.length >= 2 ? rawName : 'Bitveda Trader';
        setUser({
          id: fbUser.uid,
          fullName,
          mobile: '',
          email,
          referralCode: generateReferralCode(fullName, email),
          createdAt: new Date().toISOString(),
        });
      }

      if (adminResult.status === 'fulfilled') {
        setIsAdmin(emailAdmin || adminResult.value);
      } else {
        setIsAdmin(emailAdmin);
      }

      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // 4. Authenticated real-time listeners for orders, buyOrders & wallet transactions
  useEffect(() => {
    if (!authReady || !firebaseUid) return;

    const unsubOrders = subscribeOrders(
      firebaseUid,
      isAdmin,
      (nextOrders) => setOrders(nextOrders),
      () => showToast('Unable to sync orders from Firestore.')
    );

    const unsubBuyOrders = subscribeBuyOrders(
      firebaseUid,
      isAdmin,
      (nextBuyOrders) => setBuyOrders(nextBuyOrders),
      () => showToast('Unable to sync buy orders from Firestore.')
    );

    const unsubTx = subscribeWalletTransactions(
      firebaseUid,
      isAdmin,
      (nextTxs) => setWalletTransactions(nextTxs),
      () => showToast('Unable to sync wallet transactions from Firestore.')
    );

    const unsubUserThread = subscribeUserSupportThread(
      firebaseUid,
      (thread) => setUserSupportThread(thread),
      () => {
        // Ignore transient permission errors on thread bootstrap
      }
    );

    const unsubUserMsgs = subscribeSupportMessages(
      firebaseUid,
      (msgs) => setUserSupportMessages(msgs),
      () => {
        // Ignore transient read errors
      }
    );

    const unsubBannerSlides = subscribeBannerSlides(
      (nextSlides) => setBannerSlides(nextSlides),
      () => {
        // Keep current slides on transient read errors
      }
    );

    const unsubAdminThreads = isAdmin
      ? subscribeSupportThreadsForAdmin(
          (threads) => setSupportThreads(threads),
          () => showToast('Unable to sync support chats from Firestore.')
        )
      : undefined;

    return () => {
      unsubOrders();
      unsubBuyOrders();
      unsubTx();
      unsubUserThread();
      unsubUserMsgs();
      unsubBannerSlides();
      unsubAdminThreads?.();
    };
  }, [authReady, firebaseUid, isAdmin]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleOpenAdmin = () => {
    setView('admin');
    try {
      window.history.replaceState({}, '', '/?view=admin');
    } catch {
      // Ignore history API restrictions in embedded contexts
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleExitAdmin = () => {
    setView('site');
    try {
      window.history.replaceState({}, '', '/');
    } catch {
      // Ignore history API restrictions in embedded contexts
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAuthenticated = (account: UserAccount) => {
    setUser(account);
    setEmailVerified(Boolean(auth.currentUser?.emailVerified));
    setAuthOpen(false);
    showToast(`Welcome to Bitveda, ${account.fullName.split(/\s+/)[0]}!`);
    if (pendingAction === 'sell') {
      setSellOpen(true);
    } else if (pendingAction === 'buy') {
      setBuyOpen(true);
    } else if (pendingAction === 'account') {
      setAccountOpen(true);
    } else if (pendingAction === 'wallet') {
      setWalletOpen(true);
    } else if (pendingAction === 'scanPay') {
      setScanPayOpen(true);
    }
    setPendingAction(null);
  };

  const handleResendVerification = async () => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      await sendEmailVerification(current);
      showToast(`Verification link sent to ${current.email ?? 'your email'}.`);
    } catch {
      showToast('Unable to send verification email right now. Please wait a minute.');
    }
  };

  const handleRefreshVerification = async () => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      await reload(current);
      if (!current.emailVerified) {
        showToast('Email not verified yet. Open the link in your inbox first.');
        return;
      }
      await current.getIdToken(true);
      setEmailVerified(true);
      const profile = await ensureUserProfile(current);
      setUser(profile);
      showToast('Email verified! Your account is now active.');
    } catch {
      showToast('Could not check verification status. Please try again.');
    }
  };

  const handleGetReferralLink = () => {
    if (user) {
      setAccountOpen(true);
    } else {
      setPendingAction('account');
      setAuthOpen(true);
    }
  };

  const handleOrderCreated = async (order: SellOrder) => {
    if (!firebaseUid) {
      setPendingAction('sell');
      setAuthOpen(true);
      return;
    }
    try {
      await createOrderInDb(order, order.userId ?? firebaseUid);
      showToast(`Deposit request ${order.id} saved to Firestore.`);
    } catch {
      showToast('Failed to save deposit request. Please check your permissions.');
    }
  };

  const handleCompleteSaleAndCreditWallet = async (order: SellOrder) => {
    if (!isAdmin) {
      showToast('Only administrators can settle orders and credit wallets.');
      return;
    }
    if (order.creditedToWallet) return;
    try {
      await settleOrderAndCreditWalletAtomic(order);
      showToast(`Sale complete! Credited ${order.inrAmount.toLocaleString('en-IN')} INR to wallet.`);
    } catch {
      showToast('Failed to settle order and credit wallet.');
    }
  };

  const handleUpdateOrder = async (orderId: string, patch: Partial<SellOrder>) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    try {
      if (patch.status === 'Settled' && !target.creditedToWallet && isAdmin) {
        await settleOrderAndCreditWalletAtomic({
          ...target,
          ...patch,
        });
        showToast(`Order ${orderId} settled and credited to wallet.`);
      } else {
        await updateOrderInDb(orderId, patch);
        showToast(patch.status ? `Order ${orderId} marked ${patch.status}.` : `Order ${orderId} updated.`);
      }
    } catch {
      showToast('Unable to update order in Firestore.');
    }
  };

  const handleAdvanceOrderStatus = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || !isAdmin) return;
    if (target.status === 'Awaiting Deposit') {
      await handleUpdateOrder(orderId, { status: 'Confirming' });
    } else if (target.status === 'Confirming') {
      await handleUpdateOrder(orderId, { status: 'Settled' });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderFromDb(orderId);
      showToast(`Order ${orderId} deleted.`);
    } catch {
      showToast('Unable to delete order.');
    }
  };

  const handleCreateWithdrawal = async (tx: WalletTransaction) => {
    if (!firebaseUid) {
      setPendingAction('wallet');
      setAuthOpen(true);
      return;
    }
    try {
      await createWithdrawalInDb(tx, firebaseUid);
      showToast(`Withdrawal ${tx.id} submitted to Firestore.`);
    } catch {
      showToast('Unable to submit withdrawal request.');
    }
  };

  const handleCreateScanPay = async (tx: WalletTransaction) => {
    if (!firebaseUid) {
      setPendingAction('scanPay');
      setAuthOpen(true);
      throw new Error('Sign in required.');
    }
    try {
      await createWithdrawalInDb(tx, firebaseUid);
      showToast(`Scan & Pay request ${tx.id} submitted to Firestore.`);
    } catch (err) {
      showToast('Unable to submit Scan & Pay request.');
      throw err;
    }
  };

  const handleUpdateWithdrawal = async (
    id: string,
    patch: { status?: WithdrawalStatus; adminNote?: string }
  ) => {
    try {
      await updateWithdrawalInDb(id, patch);
      if (patch.status === 'Rejected') {
        showToast(`Withdrawal ${id} rejected and refunded to wallet.`);
      } else if (patch.status) {
        showToast(`Withdrawal ${id} marked ${patch.status}.`);
      } else {
        showToast(`Withdrawal ${id} updated.`);
      }
    } catch {
      showToast('Unable to update withdrawal.');
    }
  };

  const handleDeleteWithdrawal = async (id: string) => {
    try {
      await deleteWithdrawalFromDb(id);
      showToast(`Withdrawal ${id} removed.`);
    } catch {
      showToast('Unable to delete withdrawal.');
    }
  };

  const handleBuyOrderCreated = async (order: BuyOrder) => {
    if (!firebaseUid) {
      setPendingAction('buy');
      setAuthOpen(true);
      return;
    }
    try {
      await createBuyOrderInDb(order, firebaseUid);
      showToast(`Buy order ${order.id} submitted for verification.`);
    } catch (err) {
      showToast('Failed to submit buy order. Please try again.');
      throw err;
    }
  };

  const handleBuyWithWallet = async (order: BuyOrder, walletTxId: string) => {
    if (!firebaseUid) {
      setPendingAction('buy');
      setAuthOpen(true);
      return;
    }
    if (order.inrAmount > walletSummary.availableInr) {
      showToast('Insufficient wallet balance for this buy order.');
      throw new Error('Insufficient wallet balance.');
    }
    try {
      await createBuyOrderWithWalletAtomic(order, walletTxId, firebaseUid);
      showToast(`Paid ₹${order.inrAmount.toLocaleString('en-IN')} from wallet for ${order.id}.`);
    } catch (err) {
      showToast('Failed to process wallet payment. Please try again.');
      throw err;
    }
  };

  const handleUpdateBuyOrder = async (
    buyOrderId: string,
    patch: { status?: BuyOrderStatus; utrRef?: string; adminNote?: string }
  ) => {
    const target = buyOrders.find((b) => b.id === buyOrderId);
    try {
      if (target && target.paymentMethod === 'wallet' && target.walletTxId && patch.status) {
        await updateBuyOrderWithWalletSync(target, patch);
        if (patch.status === 'Rejected') {
          showToast(`Buy order ${buyOrderId} rejected & refunded to wallet.`);
        } else {
          showToast(`Buy order ${buyOrderId} marked ${patch.status} (wallet synced).`);
        }
      } else {
        await updateBuyOrderInDb(buyOrderId, patch);
        showToast(patch.status ? `Buy order ${buyOrderId} marked ${patch.status}.` : `Buy order ${buyOrderId} updated.`);
      }
    } catch {
      showToast('Unable to update buy order in Firestore.');
    }
  };

  const handleDeleteBuyOrder = async (buyOrderId: string) => {
    try {
      await deleteBuyOrderFromDb(buyOrderId);
      showToast(`Buy order ${buyOrderId} deleted.`);
    } catch {
      showToast('Unable to delete buy order.');
    }
  };

  const handleSaveDepositSettings = async (settings: DepositSettings) => {
    try {
      await saveDepositSettingsToDb(settings);
      showToast('Deposit wallet settings saved to Firestore.');
    } catch {
      showToast('Unable to save deposit settings.');
    }
  };

  const handleSaveBuySettings = async (settings: BuySettings) => {
    try {
      await saveBuySettingsToDb(settings);
      showToast('Buy USDT rate & UPI QR settings saved to Firestore.');
    } catch {
      showToast('Unable to save buy USDT settings.');
    }
  };

  const handleSaveSiteSettings = async (settings: SiteSettings) => {
    try {
      await saveSiteSettingsToDb(settings);
      setSiteSettings(settings);
      setPromoImgFailed(false);
      showToast('Site text & image settings saved to Firestore.');
    } catch (err) {
      showToast('Unable to save site customization settings.');
      throw err;
    }
  };

  const handleSaveBannerSlide = async (slide: BannerSlide) => {
    try {
      await saveBannerSlideToDb(slide);
      showToast('Banner slide saved to Firestore.');
    } catch (err) {
      showToast('Unable to save banner slide.');
      throw err;
    }
  };

  const handleDeleteBannerSlide = async (slideId: string) => {
    try {
      await deleteBannerSlideFromDb(slideId);
      showToast('Banner slide removed.');
    } catch {
      showToast('Unable to remove banner slide.');
    }
  };

  const handleSavePaymentOption = async (option: PaymentOption) => {
    try {
      await savePaymentOptionToDb(option);
      if (option.enabled) {
        setSelectedOptionId(option.id);
      }
      showToast(`Payment option "${option.label}" saved to Firestore.`);
    } catch {
      showToast('Unable to save payment option.');
    }
  };

  const handleTogglePaymentOption = async (optionId: string) => {
    const target = paymentOptions.find((item) => item.id === optionId);
    if (!target) return;
    const enabledCount = paymentOptions.filter((item) => item.enabled).length;
    if (target.enabled && enabledCount <= 1) {
      showToast('Keep at least one payment option enabled.');
      return;
    }
    try {
      await savePaymentOptionToDb({ ...target, enabled: !target.enabled });
      showToast(`${target.label} ${target.enabled ? 'disabled' : 'enabled'}.`);
    } catch {
      showToast('Unable to update payment option.');
    }
  };

  const handleDeletePaymentOption = async (optionId: string) => {
    if (paymentOptions.length <= 1) return;
    try {
      await deletePaymentOptionFromDb(optionId);
      showToast('Payment option removed.');
    } catch {
      showToast('Unable to remove payment option.');
    }
  };

  const handleSeedDefaults = async () => {
    try {
      await seedDefaultsToDb();
      showToast('Default payment options & deposit settings synced to Firestore.');
    } catch {
      showToast('Unable to initialize defaults. Sign in as admin first.');
    }
  };

  const handleSubscribe = async (email: string) => {
    try {
      await saveRateAlertToDb(email);
      setSubscribedEmail(email);
      showToast('Rate alert subscription saved.');
    } catch {
      showToast('Unable to save subscription right now.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAccountOpen(false);
      setWalletOpen(false);
      showToast('Signed out of Bitveda.');
    } catch {
      showToast('Unable to sign out right now.');
    }
  };

  const handleSendUserChatMessage = async (text: string) => {
    if (!user) return;
    await sendUserSupportMessage(user, text);
  };

  const handleMarkUserChatRead = () => {
    if (!firebaseUid || !userSupportThread || userSupportThread.unreadForUser <= 0) return;
    void markSupportThreadReadByUser(firebaseUid).catch(() => {
      // Non-blocking read marker
    });
  };

  const handleSendAdminSupportReply = async (userId: string, text: string) => {
    await sendAdminSupportReply(userId, user?.fullName || 'Bitveda Support', text);
    showToast('Reply sent to user.');
  };

  const handleMarkSupportReadByAdmin = (userId: string) => {
    void markSupportThreadReadByAdmin(userId).catch(() => {
      // Non-blocking read marker
    });
  };

  const handleUpdateSupportStatus = async (userId: string, status: SupportThreadStatus) => {
    await updateSupportThreadStatus(userId, status);
    showToast(status === 'resolved' ? 'Conversation marked resolved.' : 'Conversation reopened.');
  };

  const handleDeleteSupportThread = async (userId: string) => {
    await deleteSupportThread(userId);
    showToast('Conversation deleted.');
  };

  const handleSwitchAdminAccount = async () => {
    try {
      await signOut(auth);
      setAuthOpen(true);
    } catch {
      showToast('Unable to switch account right now.');
    }
  };

  const walletSummary = calculateWalletBalance(walletTransactions);
  const withdrawalRecords = walletTransactions.filter((tx) => tx.type === 'withdrawal');

  if (view === 'admin') {
    return (
      <>
        <AdminPanel
          authReady={authReady}
          userEmail={user?.email ?? null}
          isAdmin={isAdmin}
          orders={orders}
          buyOrders={buyOrders}
          withdrawals={withdrawalRecords}
          supportThreads={supportThreads}
          paymentOptions={paymentOptions}
          depositSettings={depositSettings}
          buySettings={buySettings}
          siteSettings={siteSettings}
          bannerSlides={bannerSlides}
          onExit={handleExitAdmin}
          onOpenAuth={() => setAuthOpen(true)}
          onSignOut={handleSignOut}
          onSwitchAccount={handleSwitchAdminAccount}
          onSeedDefaults={handleSeedDefaults}
          onUpdateOrder={handleUpdateOrder}
          onCreateOrder={handleOrderCreated}
          onDeleteOrder={handleDeleteOrder}
          onUpdateBuyOrder={handleUpdateBuyOrder}
          onDeleteBuyOrder={handleDeleteBuyOrder}
          onUpdateWithdrawal={handleUpdateWithdrawal}
          onDeleteWithdrawal={handleDeleteWithdrawal}
          onSendSupportReply={handleSendAdminSupportReply}
          onMarkSupportRead={handleMarkSupportReadByAdmin}
          onUpdateSupportStatus={handleUpdateSupportStatus}
          onDeleteSupportThread={handleDeleteSupportThread}
          onSaveDepositSettings={handleSaveDepositSettings}
          onSaveBuySettings={handleSaveBuySettings}
          onSaveSiteSettings={handleSaveSiteSettings}
          onSaveBannerSlide={handleSaveBannerSlide}
          onDeleteBannerSlide={handleDeleteBannerSlide}
          onSavePaymentOption={handleSavePaymentOption}
          onTogglePaymentOption={handleTogglePaymentOption}
          onDeletePaymentOption={handleDeletePaymentOption}
          onResetDefaults={handleSeedDefaults}
        />
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#081024] px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
          >
            {toast}
          </div>
        )}
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="bv-storefront-theme min-h-screen">
      {siteSettings.bannerText.trim() && (
        <div className="bg-[#0B52F5] px-4 py-2 text-center text-xs font-semibold text-white">
          {siteSettings.bannerText}
        </div>
      )}
      <Header
        user={user}
        isAdmin={isAdmin}
        orderCount={orders.length + buyOrders.length}
        siteSettings={siteSettings}
        onOpenAuth={() => {
          setPendingAction(null);
          setAuthOpen(true);
        }}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenWallet={() => setWalletOpen(true)}
        onOpenScanPay={() => setScanPayOpen(true)}
        onOpenBuy={() => setBuyOpen(true)}
        onOpenSell={() => setSellOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      <main>
        {user && <FrontBannerCarousel slides={bannerSlides} />}
        <HomeWalletSection
          user={user}
          transactions={walletTransactions}
          walletBgColor={normalizeHexColor(
            siteSettings.walletBgColor,
            DEFAULT_SITE_SETTINGS.walletBgColor
          )}
          onOpenWallet={() => setWalletOpen(true)}
          onOpenScanPay={() => setScanPayOpen(true)}
          onOpenBuy={() => setBuyOpen(true)}
          onOpenSell={() => setSellOpen(true)}
          onOpenAuth={() => {
            setPendingAction('wallet');
            setAuthOpen(true);
          }}
        />
        <HeroSection
          paymentOptions={paymentOptions}
          depositSettings={depositSettings}
          buySettings={buySettings}
          siteSettings={siteSettings}
          tradeMode={tradeMode}
          selectedOptionId={selectedOptionId}
          amountInput={amountInput}
          buyAmountInput={buyAmountInput}
          onTradeModeChange={setTradeMode}
          onAmountChange={setAmountInput}
          onBuyAmountChange={setBuyAmountInput}
          onSelectOption={setSelectedOptionId}
          onProceedToSell={() => setSellOpen(true)}
          onProceedToBuy={() => setBuyOpen(true)}
        />
        <EducationalGuide />
        <HowItWorksSection onStartSelling={() => setSellOpen(true)} />
        <FeaturesSection />
        <ReferralSection onGetReferralLink={handleGetReferralLink} />
        {(siteSettings.promoHeading.trim() ||
          siteSettings.promoDescription.trim() ||
          (/^https:\/\/.+/i.test(siteSettings.promoImageUrl.trim()) && !promoImgFailed)) && (
          <section className="border-t border-slate-100 bg-[#FAFCFF] py-12 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 md:grid-cols-12">
                <div
                  className={
                    /^https:\/\/.+/i.test(siteSettings.promoImageUrl.trim()) && !promoImgFailed
                      ? 'md:col-span-7'
                      : 'md:col-span-12'
                  }
                >
                  {siteSettings.promoHeading.trim() && (
                    <h2 className="font-display text-2xl font-extrabold text-[#0B1220] sm:text-3xl">
                      {siteSettings.promoHeading}
                    </h2>
                  )}
                  {siteSettings.promoDescription.trim() && (
                    <p className="mt-3 text-sm leading-relaxed text-[#526075] sm:text-base">
                      {siteSettings.promoDescription}
                    </p>
                  )}
                </div>
                {/^https:\/\/.+/i.test(siteSettings.promoImageUrl.trim()) && !promoImgFailed && (
                  <div className="md:col-span-5">
                    <img
                      src={siteSettings.promoImageUrl.trim()}
                      alt={siteSettings.promoHeading || 'Bitveda promotion'}
                      onError={() => setPromoImgFailed(true)}
                      className="max-h-64 w-full rounded-2xl object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        <FaqSection onOpenSupport={() => setSupportOpen(true)} />
      </main>

      <Footer
        subscribedEmail={subscribedEmail}
        isAdmin={isAdmin}
        siteSettings={siteSettings}
        onSubscribe={handleSubscribe}
        onOpenLegal={(doc) => setLegalDoc(doc)}
        onOpenSupport={() => setSupportOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      <AuthModal
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingAction(null);
        }}
        onAuthenticated={handleAuthenticated}
      />

      <SellOrderModal
        open={sellOpen}
        initialAmount={amountInput}
        initialOptionId={selectedOptionId}
        paymentOptions={paymentOptions}
        depositSettings={depositSettings}
        user={user}
        isAdmin={isAdmin}
        onClose={() => setSellOpen(false)}
        onOrderCreated={handleOrderCreated}
        onCompleteSaleAndCreditWallet={handleCompleteSaleAndCreditWallet}
        onOpenWallet={() => setWalletOpen(true)}
        onOpenAccount={() => {
          if (user) {
            setAccountOpen(true);
          } else {
            setPendingAction('account');
            setAuthOpen(true);
          }
        }}
        onOpenAuth={() => {
          setPendingAction('sell');
          setAuthOpen(true);
        }}
      />

      <BuyOrderModal
        open={buyOpen}
        initialInrAmount={buyAmountInput}
        buySettings={buySettings}
        depositSettings={depositSettings}
        user={user}
        walletBalance={walletSummary.availableInr}
        onClose={() => setBuyOpen(false)}
        onBuyOrderCreated={handleBuyOrderCreated}
        onBuyWithWallet={handleBuyWithWallet}
        onOpenAccount={() => {
          if (user) {
            setAccountOpen(true);
          } else {
            setPendingAction('account');
            setAuthOpen(true);
          }
        }}
        onOpenAuth={() => {
          setPendingAction('buy');
          setAuthOpen(true);
        }}
      />

      <WalletDrawer
        open={walletOpen}
        user={user}
        transactions={walletTransactions}
        paymentOptions={paymentOptions}
        walletBgColor={normalizeHexColor(
          siteSettings.walletBgColor,
          DEFAULT_SITE_SETTINGS.walletBgColor
        )}
        onClose={() => setWalletOpen(false)}
        onWithdraw={handleCreateWithdrawal}
        onOpenSell={() => setSellOpen(true)}
        onOpenBuy={() => setBuyOpen(true)}
        onOpenScanPay={() => setScanPayOpen(true)}
        onOpenAuth={() => {
          setPendingAction('wallet');
          setAuthOpen(true);
        }}
      />

      <ScanPayModal
        open={scanPayOpen}
        user={user}
        availableBalance={walletSummary.availableInr}
        txCount={walletTransactions.length}
        onClose={() => setScanPayOpen(false)}
        onSubmitWalletPayment={handleCreateScanPay}
        onOpenAuth={() => {
          setPendingAction('scanPay');
          setAuthOpen(true);
        }}
      />

      <AccountDrawer
        open={accountOpen}
        user={user}
        emailVerified={emailVerified}
        isAdmin={isAdmin}
        orders={orders}
        buyOrders={buyOrders}
        walletBalance={walletSummary.availableInr}
        onClose={() => setAccountOpen(false)}
        onOpenWallet={() => setWalletOpen(true)}
        onSignOut={handleSignOut}
        onResendVerification={() => void handleResendVerification()}
        onRefreshVerification={() => void handleRefreshVerification()}
        onAdvanceOrderStatus={handleAdvanceOrderStatus}
        onDeleteOrder={handleDeleteOrder}
        onStartOrder={() => setSellOpen(true)}
        onStartBuyOrder={() => setBuyOpen(true)}
      />

      <SupportDrawer
        open={supportOpen}
        user={user}
        liveMessages={userSupportMessages}
        unreadCount={userSupportThread?.unreadForUser ?? 0}
        onToggle={setSupportOpen}
        onOpenAuth={() => {
          setPendingAction(null);
          setAuthOpen(true);
        }}
        onSendMessage={handleSendUserChatMessage}
        onMarkRead={handleMarkUserChatRead}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#081024] px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
