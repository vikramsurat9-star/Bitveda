export const DEFAULT_WHATSAPP_MESSAGE =
  'Hello Bitveda Support, I need help with my USDT order.';

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.replace(/^0+/, '').slice(0, 15);
}

export function isValidWhatsappNumber(raw: string): boolean {
  const cleaned = normalizeWhatsappNumber(raw);
  if (!cleaned) return true;
  return /^[1-9][0-9]{7,14}$/.test(cleaned);
}

export function buildWhatsappSupportUrl(
  rawNumber?: string | null,
  rawMessage?: string | null
): string | null {
  if (!rawNumber) return null;
  const digits = normalizeWhatsappNumber(rawNumber);
  if (!/^[1-9][0-9]{7,14}$/.test(digits)) return null;
  const message = (rawMessage ?? '').trim().slice(0, 300);
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsappDisplay(rawNumber?: string | null): string {
  if (!rawNumber) return '';
  const digits = normalizeWhatsappNumber(rawNumber);
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}
