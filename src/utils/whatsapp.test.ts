import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsappSupportUrl,
  formatWhatsappDisplay,
  isValidWhatsappNumber,
  normalizeWhatsappNumber,
} from './whatsapp';

test('normalizeWhatsappNumber strips formatting and leading zeros', () => {
  assert.equal(normalizeWhatsappNumber('+91 98765-43210'), '919876543210');
  assert.equal(normalizeWhatsappNumber('0091 (987) 654 3210'), '919876543210');
  assert.equal(normalizeWhatsappNumber(''), '');
  assert.equal(normalizeWhatsappNumber('+1234567890123456789'), '123456789012345');
});

test('isValidWhatsappNumber allows empty string or 8-15 digit international numbers', () => {
  assert.equal(isValidWhatsappNumber(''), true);
  assert.equal(isValidWhatsappNumber('+91 98765 43210'), true);
  assert.equal(isValidWhatsappNumber('14155552671'), true);
  assert.equal(isValidWhatsappNumber('12345'), false);
  assert.equal(isValidWhatsappNumber('abc'), true); // strips to empty
});

test('buildWhatsappSupportUrl builds encoded wa.me URL or returns null when empty/invalid', () => {
  assert.equal(buildWhatsappSupportUrl(''), null);
  assert.equal(buildWhatsappSupportUrl('12345'), null);
  assert.equal(buildWhatsappSupportUrl(null), null);
  assert.equal(buildWhatsappSupportUrl('+91 98765 43210', ''), 'https://wa.me/919876543210');
  assert.equal(
    buildWhatsappSupportUrl('+91 98765 43210', 'Hi Bitveda & Support!'),
    'https://wa.me/919876543210?text=Hi%20Bitveda%20%26%20Support!'
  );
});

test('formatWhatsappDisplay formats Indian and international numbers readably', () => {
  assert.equal(formatWhatsappDisplay('919876543210'), '+91 98765 43210');
  assert.equal(formatWhatsappDisplay('+14155552671'), '+14155552671');
  assert.equal(formatWhatsappDisplay(''), '');
});
