import type { CommissionTier, FaqItem, SellOrder, WalletTransaction } from '../types/bitveda';
import { DEMO_TRC20_ADDRESS } from '../utils/exchange';

export const INITIAL_DEMO_ORDERS: SellOrder[] = [
  {
    id: 'BV-842910-104',
    usdtAmount: 1250,
    rate: 119.0,
    inrAmount: 148750,
    payoutMethod: 'bank',
    paymentOptionId: 'opt-bank-imps',
    paymentOptionLabel: 'Bank IMPS',
    feePercent: 0,
    beneficiaryName: 'Rohan Sharma',
    accountIdentifier: 'Bitveda INR Wallet',
    network: 'TRC20',
    depositAddress: DEMO_TRC20_ADDRESS,
    txHash: '8a4f9c2e1b7d3e6f5a0c9b8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f',
    adminNote: 'Waiting for 19 TRON block confirmations.',
    creditedToWallet: false,
    status: 'Awaiting Deposit',
    createdAt: '2026-12-28T16:40:00.000Z',
  },
  {
    id: 'BV-841205-218',
    usdtAmount: 420,
    rate: 119.0,
    inrAmount: 49980,
    payoutMethod: 'upi',
    paymentOptionId: 'opt-upi',
    paymentOptionLabel: 'UPI',
    feePercent: 0,
    beneficiaryName: 'Priya Patel',
    accountIdentifier: 'Bitveda INR Wallet',
    network: 'TRC20',
    depositAddress: DEMO_TRC20_ADDRESS,
    txHash: '4d2e1f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e',
    adminNote: 'Hash verified. Ready to credit INR Wallet.',
    creditedToWallet: false,
    status: 'Confirming',
    createdAt: '2026-12-28T14:15:00.000Z',
  },
  {
    id: 'BV-839881-309',
    usdtAmount: 800,
    rate: 119.0,
    inrAmount: 95200,
    payoutMethod: 'bank',
    paymentOptionId: 'opt-bank-imps',
    paymentOptionLabel: 'Bank IMPS',
    feePercent: 0,
    beneficiaryName: 'Vikram Nair',
    accountIdentifier: 'Bitveda INR Wallet',
    network: 'TRC20',
    depositAddress: DEMO_TRC20_ADDRESS,
    txHash: '1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d',
    adminNote: 'Credited to INR Wallet balance.',
    creditedToWallet: true,
    status: 'Settled',
    createdAt: '2026-12-28T11:05:00.000Z',
  },
  {
    id: 'BV-837412-412',
    usdtAmount: 150,
    rate: 119.0,
    inrAmount: 17850,
    payoutMethod: 'upi',
    paymentOptionId: 'opt-upi',
    paymentOptionLabel: 'UPI',
    feePercent: 0,
    beneficiaryName: 'Ananya Verma',
    accountIdentifier: 'Bitveda INR Wallet',
    network: 'TRC20',
    depositAddress: DEMO_TRC20_ADDRESS,
    adminNote: 'No on-chain transfer received within window.',
    creditedToWallet: false,
    status: 'Rejected',
    createdAt: '2026-12-27T19:22:00.000Z',
  },
];

export const INITIAL_WALLET_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'CR-839881-309',
    type: 'credit',
    amountInr: 95200,
    orderId: 'BV-839881-309',
    description: 'Settled 800 USDT sell order',
    status: 'Credited',
    createdAt: '2026-12-28T11:12:00.000Z',
  },
  {
    id: 'WD-840100-012',
    type: 'withdrawal',
    amountInr: 25000,
    description: 'Bank withdrawal to HDFC Bank',
    payoutMethod: 'bank',
    paymentOptionLabel: 'Bank IMPS',
    beneficiaryName: 'Vikram Nair',
    accountIdentifier: '309281746509',
    ifscCode: 'HDFC0001234',
    status: 'Paid',
    adminNote: 'UTR #636218490122',
    createdAt: '2026-12-28T12:00:00.000Z',
  },
];

export const COMMISSION_TIERS: CommissionTier[] = [
  {
    id: 'lvl1',
    levelLabel: 'Level 1',
    title: 'Direct Referrals',
    ratePercent: 0.1,
    rateLabel: '0.10% Commission',
    description: 'Earned on eligible conversions completed by traders you invite directly.',
    accentColor: '#3B82F6',
    badgeBg: 'rgba(59, 130, 246, 0.18)',
  },
  {
    id: 'lvl2',
    levelLabel: 'Level 2',
    title: 'Network Referrals',
    ratePercent: 0.03,
    rateLabel: '0.03% Commission',
    description: 'Earned when your direct referrals invite active participants to Bitveda.',
    accentColor: '#06B6D4',
    badgeBg: 'rgba(6, 182, 212, 0.18)',
  },
  {
    id: 'lvl3',
    levelLabel: 'Level 3',
    title: 'Growing Network',
    ratePercent: 0.02,
    rateLabel: '0.02% Commission',
    description: 'Compounds automatically as third-tier volume moves across the desk.',
    accentColor: '#8B5CF6',
    badgeBg: 'rgba(139, 92, 246, 0.18)',
  },
  {
    id: 'lvl45',
    levelLabel: 'Levels 4 & 5',
    title: 'Extended Network',
    ratePercent: 0.01,
    rateLabel: '0.01% Commission',
    description: 'Ongoing depth rewards across your fourth and fifth referral layers.',
    accentColor: '#10B981',
    badgeBg: 'rgba(16, 185, 129, 0.18)',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    number: '01',
    question: 'Where can I sell USDT for INR in India?',
    answer:
      'You can convert USDT to INR directly through Bitveda. Deposit your supported USDT (TRC20), review the live reference exchange rate, enter your bank account or UPI details, and place a conversion request with zero platform fees.',
    keywords: ['india', 'sell', 'bitveda', 'where', 'usdt', 'inr'],
  },
  {
    id: 'faq-2',
    number: '02',
    question: 'How can I convert USDT into INR and receive money in my bank account?',
    answer:
      'Create your Bitveda account or sign in, select your preferred payout rail (Bank IMPS/NEFT or UPI), enter the USDT amount you want to convert, and transfer USDT on the TRC20 network to the assigned order address. After confirmation, INR settlement is queued to your linked destination.',
    keywords: ['convert', 'bank', 'account', 'process', 'steps', 'upi'],
  },
  {
    id: 'faq-3',
    number: '03',
    question: 'Which USDT network does Bitveda support?',
    answer:
      'Bitveda supports USDT deposits on the TRON (TRC20) network only. Always verify both the network type and exact deposit address before initiating any transfer—sending assets via ERC20, BEP20, or other unsupported chains may cause permanent loss of funds.',
    keywords: ['network', 'trc20', 'tron', 'erc20', 'bep20', 'blockchain', 'chain'],
  },
  {
    id: 'faq-4',
    number: '04',
    question: 'What is the USDT to INR exchange rate on Bitveda?',
    answer:
      'The reference exchange rate displayed on the homepage updates with current desk pricing. Check the live Bank and UPI rates inside the Estimate Conversion calculator before confirming your order so you know the exact INR estimate upfront.',
    keywords: ['rate', 'price', 'exchange', 'value', 'calculator'],
  },
  {
    id: 'faq-5',
    number: '05',
    question: 'Does Bitveda charge any platform fees for selling USDT?',
    answer:
      'No. Bitveda charges 0% platform fees on USDT-to-INR conversions. Standard TRON (TRC20) blockchain network fees charged by your sending wallet still apply.',
    keywords: ['fee', 'fees', 'charge', 'cost', 'commission', 'zero'],
  },
  {
    id: 'faq-6',
    number: '06',
    question: 'How long does it take to receive INR in my bank account after selling USDT?',
    answer:
      'Settlement timing depends on TRON blockchain confirmation, order verification, and banking rail clearing speeds. IMPS and UPI transfers typically complete swiftly after confirmation, though bank maintenance windows can introduce brief delays.',
    keywords: ['time', 'instant', 'long', 'payout', 'imps', 'upi', 'delay'],
  },
  {
    id: 'faq-7',
    number: '07',
    question: 'What are the minimum and maximum USDT conversion amounts?',
    answer:
      'Single conversion orders start at 10 USDT and go up to 50,000 USDT per request. For higher-volume OTC desk settlements, reach out via WhatsApp Support with your preferred size and payout rail.',
    keywords: ['minimum', 'maximum', 'limit', 'amount', 'otc', 'volume'],
  },
  {
    id: 'faq-8',
    number: '08',
    question: 'How does the Bitveda onboarding and KYC policy work?',
    answer:
      'Getting started on Bitveda is streamlined with quick account creation using your name, mobile number, and email. Applicable compliance checks and transaction limits may vary by order volume and payment partner requirements.',
    keywords: ['kyc', 'verification', 'account', 'documents', 'onboarding'],
  },
  {
    id: 'faq-9',
    number: '09',
    question: 'How does the Bitveda Refer & Earn program work?',
    answer:
      'Once registered, open your Account Drawer to copy your unique Bitveda referral link. Share it with your network to earn tiered commissions across five levels: 0.10% (Level 1), 0.03% (Level 2), 0.02% (Level 3), and 0.01% (Levels 4 & 5).',
    keywords: ['refer', 'referral', 'earn', 'affiliate', 'link', 'commission'],
  },
  {
    id: 'faq-10',
    number: '10',
    question: 'What should I do if my USDT deposit or INR withdrawal is delayed?',
    answer:
      'Start by checking your order status inside the Account Drawer and confirming the TRC20 transaction hash on a TRON block explorer. Double-check your submitted UPI ID or bank account/IFSC details. If the order still needs attention, contact Bitveda on WhatsApp Support with your order reference ID.',
    keywords: ['delay', 'delayed', 'stuck', 'support', 'whatsapp', 'help', 'hash', 'pending'],
  },
];

export const LEGAL_CONTENT = {
  terms: {
    title: 'Terms and Conditions',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Platform Overview',
        body: 'Bitveda provides an informational interface and order estimation experience for Tether (USDT TRC20) to Indian Rupee (INR) conversion workflows. Rates displayed in this web application are illustrative reference rates and do not constitute binding financial quotes or brokerage services.',
      },
      {
        heading: '2. Supported Network Responsibility',
        body: 'Only the TRON (TRC20) network is referenced for USDT deposits. Users are solely responsible for verifying wallet addresses, network selection, and destination bank or UPI details prior to initiating any real-world transfer outside this interface.',
      },
      {
        heading: '3. Local Demo Storage',
        body: 'Account profiles, sample conversion orders, referral codes, admin settings, and alert subscriptions created inside this application are stored locally in your browser (localStorage) for interactive evaluation purposes. No real cryptocurrency custody or banking transfers occur on this page.',
      },
      {
        heading: '4. Referral Program & Rates',
        body: 'Tiered commission figures (0.10%, 0.03%, 0.02%, and 0.01%) describe the platform schedule. Exchange rates fluctuate with market liquidity and may be adjusted without prior notice.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Information Handled Locally',
        body: 'When you test registration, order creation, admin panel edits, support messages, or rate alert subscriptions on Bitveda, the details you enter remain strictly inside your browser session and localStorage.',
      },
      {
        heading: '2. Email Rate Alerts',
        body: 'Submitting an email address in the footer Rate Alerts box registers your preference locally to demonstrate subscription confirmation and validation states.',
      },
      {
        heading: '3. Data Control',
        body: 'You can sign out at any time from the Account Drawer or clear your browser storage to immediately remove all stored demo profile details, orders, and referral codes.',
      },
      {
        heading: '4. Security Best Practices',
        body: 'Always avoid entering real banking passwords, wallet seed phrases, or private keys into any web interface. Never share your recovery phrase with support staff.',
      },
    ],
  },
};

export const QUICK_SUPPORT_TOPICS = [
  'What is the current rate?',
  'Which USDT network is supported?',
  'Are there any platform fees?',
  'How do referrals work?',
];
