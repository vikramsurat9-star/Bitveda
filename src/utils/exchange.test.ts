import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_RATES,
  buildSupportReply,
  buildUpiDeepLink,
  calculateInrEstimate,
  calculateReferralCommission,
  calculateUsdtFromInr,
  calculateWalletBalance,
  canPayBuyOrderWithWallet,
  computeOrderStats,
  DEFAULT_BUY_SETTINGS,
  DEFAULT_DEPOSIT_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  deriveHoverHex,
  filterFaqs,
  filterOrders,
  formatInr,
  formatRateDigits,
  generateBuyOrderId,
  generateOrderId,
  generateReferralCode,
  generateWalletPaymentId,
  generateWithdrawalId,
  isValidHexColor,
  isLightHexColor,
  mixHexColors,
  THEME_PRESETS,
  validateBuyOrderForm,
  validateBuySettings,
  validateDepositSettings,
  validateEmail,
  validateOrderForm,
  validatePaymentOption,
  validateRegistration,
  validateSiteSettings,
  validateWithdrawalForm,
} from './exchange';
import type { FaqItem, SellOrder, WalletTransaction } from '../types/bitveda';

test('calculateInrEstimate computes exact conversion with rounding and fee support', () => {
  assert.equal(calculateInrEstimate(100, BASE_RATES.bank), 11900);
  assert.equal(calculateInrEstimate(500, 119), 59500);
  assert.equal(calculateInrEstimate(100, 100, 2), 9800);
  assert.equal(calculateInrEstimate(12.345, 119), 1469.06);
  assert.equal(calculateInrEstimate(0, 119), 0);
  assert.equal(calculateInrEstimate(-10, 119), 0);
});

test('formatInr applies Indian rupee grouping', () => {
  assert.equal(formatInr(11900), '₹11,900.00');
  assert.equal(formatInr(119000), '₹1,19,000.00');
});

test('formatRateDigits splits rate into individual digit cells', () => {
  assert.deepEqual(formatRateDigits(119), ['1', '1', '9', '.', '0', '0']);
  assert.deepEqual(formatRateDigits(94.5), ['9', '4', '.', '5', '0']);
});

test('calculateReferralCommission returns accurate tier earnings', () => {
  assert.equal(calculateReferralCommission(100000, 0.1), 100);
  assert.equal(calculateReferralCommission(100000, 0.03), 30);
  assert.equal(calculateReferralCommission(50000, 0.02), 10);
  assert.equal(calculateReferralCommission(100000, 0.01), 10);
});

test('filterFaqs matches across question, answer, and keywords', () => {
  const sample: FaqItem[] = [
    {
      id: '1',
      number: '01',
      question: 'Which network is supported?',
      answer: 'Only TRC20 is supported.',
      keywords: ['tron', 'blockchain'],
    },
    {
      id: '2',
      number: '02',
      question: 'Are there platform fees?',
      answer: 'Zero platform fees on conversions.',
      keywords: ['cost', 'charges'],
    },
  ];
  assert.equal(filterFaqs(sample, '').length, 2);
  assert.equal(filterFaqs(sample, 'TRC20').length, 1);
  assert.equal(filterFaqs(sample, 'zero cost')[0]?.id, '2');
  assert.equal(filterFaqs(sample, 'bitcoin').length, 0);
});

test('validateEmail accepts valid and rejects invalid emails', () => {
  assert.equal(validateEmail('trader@bitveda.in'), null);
  assert.ok(validateEmail(''));
  assert.ok(validateEmail('not-an-email'));
});

test('validateRegistration checks name, Indian mobile, email, and password', () => {
  const invalid = validateRegistration({
    fullName: 'A',
    mobile: '12345',
    email: 'bad',
    password: '123',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.mobile);
  assert.ok(invalid.email);
  assert.ok(invalid.password);

  const valid = validateRegistration({
    fullName: 'Aarav Mehta',
    mobile: '9876543210',
    email: 'aarav@example.com',
    password: 'securePassword',
  });
  assert.deepEqual(valid, {});
});

test('validateOrderForm validates UPI, Bank fields, and custom admin min/max limits', () => {
  const badUpi = validateOrderForm({
    usdtAmount: 5,
    payoutMethod: 'upi',
    beneficiaryName: 'Aarav',
    accountIdentifier: 'invalid-upi',
    ifscCode: '',
    confirmedNetwork: false,
  });
  assert.ok(badUpi.usdtAmount);
  assert.ok(badUpi.accountIdentifier);
  assert.ok(badUpi.confirmedNetwork);

  const belowCustomMin = validateOrderForm({
    usdtAmount: 25,
    payoutMethod: 'upi',
    beneficiaryName: 'Aarav',
    accountIdentifier: 'aarav@okaxis',
    ifscCode: '',
    confirmedNetwork: true,
    minAmount: 50,
    maxAmount: 1000,
  });
  assert.ok(belowCustomMin.usdtAmount);

  const goodBank = validateOrderForm({
    usdtAmount: 250,
    payoutMethod: 'bank',
    beneficiaryName: 'Aarav Mehta',
    accountIdentifier: '50100456789123',
    ifscCode: 'HDFC0001234',
    confirmedNetwork: true,
  });
  assert.deepEqual(goodBank, {});
});

test('filterOrders and computeOrderStats summarize deposit requests accurately', () => {
  const orders: SellOrder[] = [
    {
      id: 'BV-1',
      usdtAmount: 100,
      rate: 119,
      inrAmount: 11900,
      payoutMethod: 'bank',
      beneficiaryName: 'Rohan Sharma',
      accountIdentifier: '50100123456',
      network: 'TRC20',
      depositAddress: 'TVbV7eDa20k9Lm8pQr4sTu6vWx3yZa5BcN',
      status: 'Awaiting Deposit',
      createdAt: '2026-12-28T10:00:00Z',
    },
    {
      id: 'BV-2',
      usdtAmount: 200,
      rate: 119,
      inrAmount: 23800,
      payoutMethod: 'upi',
      beneficiaryName: 'Priya Patel',
      accountIdentifier: 'priya@okaxis',
      network: 'TRC20',
      depositAddress: 'TVbV7eDa20k9Lm8pQr4sTu6vWx3yZa5BcN',
      status: 'Settled',
      createdAt: '2026-12-28T11:00:00Z',
    },
    {
      id: 'BV-3',
      usdtAmount: 50,
      rate: 119,
      inrAmount: 5950,
      payoutMethod: 'upi',
      beneficiaryName: 'Ananya Verma',
      accountIdentifier: 'ananya@ybl',
      network: 'TRC20',
      depositAddress: 'TVbV7eDa20k9Lm8pQr4sTu6vWx3yZa5BcN',
      status: 'Rejected',
      createdAt: '2026-12-28T12:00:00Z',
    },
  ];

  assert.equal(filterOrders(orders, 'All', '').length, 3);
  assert.equal(filterOrders(orders, 'Settled', '').length, 1);
  assert.equal(filterOrders(orders, 'All', 'rohan').length, 1);
  assert.equal(filterOrders(orders, 'Awaiting Deposit', 'priya').length, 0);

  const stats = computeOrderStats(orders);
  assert.equal(stats.totalCount, 3);
  assert.equal(stats.awaitingCount, 1);
  assert.equal(stats.settledCount, 1);
  assert.equal(stats.rejectedCount, 1);
  assert.equal(stats.totalUsdtVolume, 300);
  assert.equal(stats.settledInrTotal, 23800);
  assert.equal(stats.pendingInrTotal, 11900);
});

test('validateDepositSettings and validatePaymentOption guard invalid admin edits', () => {
  assert.deepEqual(validateDepositSettings(DEFAULT_DEPOSIT_SETTINGS), {});
  const badDeposit = validateDepositSettings({
    networkLabel: '',
    walletAddress: 'short',
    minUsdt: 100,
    maxUsdt: 50,
    receivingAccountName: '',
    receivingNote: '',
  });
  assert.ok(badDeposit.networkLabel);
  assert.ok(badDeposit.walletAddress);
  assert.ok(badDeposit.maxUsdt);

  assert.deepEqual(
    validatePaymentOption({
      label: 'IMPS Express',
      rate: 119.5,
      feePercent: 0.5,
      processingTime: 'Instant',
      instructions: 'Fast bank payout',
    }),
    {}
  );
  const badOption = validatePaymentOption({
    label: 'A',
    rate: 0,
    feePercent: 40,
    processingTime: '',
    instructions: '',
  });
  assert.ok(badOption.label);
  assert.ok(badOption.rate);
  assert.ok(badOption.feePercent);
  assert.ok(badOption.processingTime);
});

test('generateReferralCode, generateOrderId, and generateWithdrawalId are deterministic', () => {
  const code1 = generateReferralCode('Aarav Mehta', 'aarav@example.com');
  const code2 = generateReferralCode('Aarav Mehta', 'aarav@example.com');
  assert.equal(code1, code2);
  assert.match(code1, /^BV[A-Z0-9]{8}$/);
  assert.equal(generateOrderId(170000123456, 7), 'BV-123456-007');
  assert.equal(generateWithdrawalId(170000123456, 12), 'WD-123456-012');
});

test('calculateWalletBalance computes credits, pending, paid, and rejected refunds cleanly', () => {
  const ledger: WalletTransaction[] = [
    {
      id: 'CR-1',
      type: 'credit',
      amountInr: 11900,
      description: 'Sell 100 USDT',
      status: 'Credited',
      createdAt: '2026-12-28T10:00:00Z',
    },
    {
      id: 'WD-1',
      type: 'withdrawal',
      amountInr: 4000,
      description: 'Bank payout',
      status: 'Pending',
      createdAt: '2026-12-28T11:00:00Z',
    },
    {
      id: 'WD-2',
      type: 'withdrawal',
      amountInr: 2500,
      description: 'UPI payout',
      status: 'Paid',
      createdAt: '2026-12-28T12:00:00Z',
    },
    {
      id: 'WD-3',
      type: 'withdrawal',
      amountInr: 1500,
      description: 'Rejected payout',
      status: 'Rejected',
      createdAt: '2026-12-28T13:00:00Z',
    },
  ];
  const balance = calculateWalletBalance(ledger);
  assert.equal(balance.totalCreditedInr, 11900);
  assert.equal(balance.pendingWithdrawalInr, 4000);
  assert.equal(balance.totalWithdrawnInr, 2500);
  assert.equal(balance.availableInr, 5400);
});

test('validateWithdrawalForm enforces available balance and bank/UPI format', () => {
  const over = validateWithdrawalForm({
    amountInr: 20000,
    availableBalance: 5000,
    payoutMethod: 'bank',
    beneficiaryName: 'Aarav Mehta',
    accountIdentifier: '50100456789123',
    ifscCode: 'HDFC0001234',
  });
  assert.ok(over.amountInr);

  const badUpi = validateWithdrawalForm({
    amountInr: 500,
    availableBalance: 5000,
    payoutMethod: 'upi',
    beneficiaryName: 'Aarav Mehta',
    accountIdentifier: 'bad-upi',
    ifscCode: '',
  });
  assert.ok(badUpi.accountIdentifier);

  const valid = validateWithdrawalForm({
    amountInr: 5000,
    availableBalance: 5000,
    payoutMethod: 'bank',
    beneficiaryName: 'Aarav Mehta',
    accountIdentifier: '50100456789123',
    ifscCode: 'HDFC0001234',
  });
  assert.deepEqual(valid, {});
});

test('calculateUsdtFromInr, generateBuyOrderId, and buildUpiDeepLink work accurately', () => {
  assert.equal(calculateUsdtFromInr(12100, 121), 100);
  assert.equal(calculateUsdtFromInr(1000, 121), 8.26);
  assert.equal(calculateUsdtFromInr(0, 121), 0);
  assert.equal(generateBuyOrderId(170000123456, 45), 'BUY-123456-045');
  assert.equal(generateWalletPaymentId(170000123456, 9), 'WP-123456-009');
  assert.equal(canPayBuyOrderWithWallet(5000, 5000), true);
  assert.equal(canPayBuyOrderWithWallet(5000, 4999.99), true);
  assert.equal(canPayBuyOrderWithWallet(4999, 5000), false);
  assert.equal(canPayBuyOrderWithWallet(0, 500), false);
  const link = buildUpiDeepLink('bitveda@upi', 'Bitveda Desk', 5000, 'BUY-123');
  assert.match(link, /^upi:\/\/pay\?/);
  assert.match(link, /pa=bitveda%40upi/);
  assert.match(link, /am=5000\.00/);
  assert.match(link, /cu=INR/);
});

test('validateBuySettings and validateBuyOrderForm guard invalid inputs', () => {
  assert.deepEqual(validateBuySettings(DEFAULT_BUY_SETTINGS), {});
  const badSettings = validateBuySettings({
    buyRate: 0,
    minBuyInr: 1000,
    maxBuyInr: 500,
    upiId: 'invalid',
    upiPayeeName: 'A',
    upiQrImageUrl: 'http://insecure.example/qr.png',
    upiNote: '',
  });
  assert.ok(badSettings.buyRate);
  assert.ok(badSettings.maxBuyInr);
  assert.ok(badSettings.upiId);
  assert.ok(badSettings.upiPayeeName);
  assert.ok(badSettings.upiQrImageUrl);

  const badOrder = validateBuyOrderForm({
    inrAmount: 100,
    minInr: 500,
    maxInr: 500000,
    buyerName: 'A',
    receivingWalletAddress: 'short',
    confirmedNetwork: false,
  });
  assert.ok(badOrder.inrAmount);
  assert.ok(badOrder.buyerName);
  assert.ok(badOrder.receivingWalletAddress);
  assert.ok(badOrder.confirmedNetwork);

  const goodOrder = validateBuyOrderForm({
    inrAmount: 5000,
    minInr: 500,
    maxInr: 500000,
    buyerName: 'Rohan Mehta',
    receivingWalletAddress: 'TVbV7eDa20k9Lm8pQr4sTu6vWx3yZa5BcN',
    confirmedNetwork: true,
  });
  assert.deepEqual(goodOrder, {});
});

test('validateSiteSettings guards brand name, hero title, HTTPS image URLs, and hex colors', () => {
  assert.deepEqual(validateSiteSettings(DEFAULT_SITE_SETTINGS), {});
  for (const preset of THEME_PRESETS) {
    assert.deepEqual(
      validateSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...preset.colors }),
      {}
    );
  }
  const bad = validateSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    brandName: 'A',
    heroTitle: 'X',
    logoImageUrl: 'http://insecure.example/logo.png',
    heroImageUrl: 'javascript:alert(1)',
    promoImageUrl: 'ftp://example.com/promo.png',
    primaryColor: 'blue',
    accentColor: '#123',
    footerBgColor: '#GGGGGG',
    walletBgColor: 'not-a-hex',
    whatsappNumber: '12345',
    whatsappMessage: 'x'.repeat(305),
  });
  assert.ok(bad.brandName);
  assert.ok(bad.heroTitle);
  assert.ok(bad.logoImageUrl);
  assert.ok(bad.heroImageUrl);
  assert.ok(bad.promoImageUrl);
  assert.ok(bad.primaryColor);
  assert.ok(bad.accentColor);
  assert.ok(bad.footerBgColor);
  assert.ok(bad.walletBgColor);
  assert.ok(bad.whatsappNumber);
  assert.ok(bad.whatsappMessage);
  assert.equal(isValidHexColor('#0B52F5'), true);
  assert.equal(isValidHexColor('0B52F5'), false);
  assert.equal(isLightHexColor('#FFFFFF'), true);
  assert.equal(isLightHexColor('#EEF4FF'), true);
  assert.equal(isLightHexColor('#081024'), false);
  assert.equal(isLightHexColor('#181209'), false);
  assert.equal(mixHexColors('#FFFFFF', '#000000', 0.5), '#808080');
  assert.match(deriveHoverHex('#0B52F5'), /^#[0-9A-F]{6}$/);
});

test('buildSupportReply responds accurately by topic', () => {
  assert.match(buildSupportReply('What is the TRC20 network?'), /TRC20/);
  assert.match(buildSupportReply('Any fee?'), /0%/);
  assert.match(buildSupportReply('referral commission?'), /0\.10%/);
});
