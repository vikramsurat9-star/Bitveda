import { useState } from 'react';
import { Menu, ScanLine, User, UserPlus, X } from 'lucide-react';
import { BitvedaWordmark } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';
import type { SiteSettings, UserAccount } from '../types/bitveda';

interface HeaderProps {
  user: UserAccount | null;
  isAdmin: boolean;
  orderCount: number;
  siteSettings?: SiteSettings;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  onOpenWallet: () => void;
  onOpenScanPay: () => void;
  onOpenBuy: () => void;
  onOpenSell: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Guide', href: '#guide' },
  { label: 'FAQ', href: '#faq' },
];

export function Header({
  user,
  isAdmin,
  orderCount,
  siteSettings,
  onOpenAuth,
  onOpenAccount,
  onOpenWallet,
  onOpenScanPay,
  onOpenBuy,
  onOpenSell,
  onOpenAdmin,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const firstName = user ? user.fullName.trim().split(/\s+/)[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#home"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5]"
        >
          <BitvedaWordmark
            brandName={siteSettings?.brandName}
            logoImageUrl={siteSettings?.logoImageUrl}
          />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center md:flex md:gap-2.5 lg:gap-5"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 rounded-sm text-sm font-medium text-[#526075] transition-colors hover:text-[#0B52F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:text-[12px] lg:text-sm"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenScanPay}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-sm text-sm font-semibold text-[#0B52F5] transition-colors hover:text-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:text-[12px] lg:text-sm"
          >
            <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan &amp; Pay</span>
          </button>
          {user && (
            <>
              <button
                type="button"
                onClick={onOpenBuy}
                className="whitespace-nowrap shrink-0 rounded-sm text-sm font-semibold text-[#059669] transition-colors hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] md:text-[12px] lg:text-sm"
              >
                Buy USDT
              </button>
              <button
                type="button"
                onClick={onOpenSell}
                className="whitespace-nowrap shrink-0 rounded-sm text-sm font-semibold text-[#0B52F5] transition-colors hover:text-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:text-[12px] lg:text-sm"
              >
                Sell USDT
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onOpenWallet}
            className="whitespace-nowrap shrink-0 rounded-sm text-sm font-medium text-[#526075] transition-colors hover:text-[#0B52F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:text-[12px] lg:text-sm"
          >
            Wallet
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="whitespace-nowrap shrink-0 rounded-sm text-sm font-medium text-[#526075] transition-colors hover:text-[#0B52F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:text-[12px] lg:text-sm"
            >
              Admin
            </button>
          )}
          <PWAInstallButton variant="nav" />
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#0B52F5] px-4 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="max-w-[110px] truncate">{firstName}</span>
              {orderCount > 0 && (
                <span className="font-mono text-xs text-blue-100">({orderCount})</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-[#0B52F5] px-5 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#0842CC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] focus-visible:ring-offset-2"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Register</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0B1220] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B52F5] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenScanPay();
              }}
              className="mb-1 flex h-11 items-center gap-2 rounded-lg bg-[#0B52F5] px-3 text-left text-sm font-semibold text-white transition-colors hover:bg-[#0842CC]"
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              <span>Scan &amp; Pay (UPI)</span>
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenBuy();
                  }}
                  className="flex h-11 items-center rounded-lg bg-emerald-50 px-3 text-left text-sm font-semibold text-[#059669] transition-colors hover:bg-emerald-100"
                >
                  Buy USDT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSell();
                  }}
                  className="mb-1 flex h-11 items-center rounded-lg bg-[#EEF4FF] px-3 text-left text-sm font-semibold text-[#0B52F5] transition-colors hover:bg-blue-100"
                >
                  Sell USDT
                </button>
              </>
            )}
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-[#0B1220] transition-colors hover:bg-[#EEF4FF] hover:text-[#0B52F5]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWallet();
              }}
              className="flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-[#0B1220] transition-colors hover:bg-[#EEF4FF] hover:text-[#0B52F5]"
            >
              Wallet
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className="flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-[#0B52F5] transition-colors hover:bg-[#EEF4FF]"
              >
                Admin Panel
              </button>
            )}
            <PWAInstallButton variant="mobile" onAction={() => setMobileMenuOpen(false)} />
          </div>
        </nav>
      )}
    </header>
  );
}
