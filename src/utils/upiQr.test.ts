import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUpiPaymentLink,
  generateScanPayId,
  getCameraErrorMessage,
  getScaledScanDimensions,
  isValidUpiId,
  parseUpiQrPayload,
  validateScanPayForm,
} from './upiQr.ts';

test('isValidUpiId accepts standard UPI handles and rejects malformed strings', () => {
  assert.equal(isValidUpiId('merchant@okhdfcbank'), true);
  assert.equal(isValidUpiId('rahul.kumar-1@ybl'), true);
  assert.equal(isValidUpiId('paytm123@paytm'), true);
  assert.equal(isValidUpiId('not-a-upi'), false);
  assert.equal(isValidUpiId('a@b'), false);
  assert.equal(isValidUpiId('user@domain.com'), false);
});

test('parseUpiQrPayload parses NPCI upi://pay URIs and plain UPI IDs safely', () => {
  const full = parseUpiQrPayload(
    'upi://pay?pa=coffee.shop@okaxis&pn=Metro%20Cafe&am=250.5&tn=Espresso&cu=INR'
  );
  assert.deepEqual(full, {
    upiId: 'coffee.shop@okaxis',
    payeeName: 'Metro Cafe',
    amountInr: 250.5,
    note: 'Espresso',
  });

  const plain = parseUpiQrPayload('vikram@okicici');
  assert.deepEqual(plain, {
    upiId: 'vikram@okicici',
    payeeName: '',
    amountInr: null,
    note: '',
  });

  assert.equal(parseUpiQrPayload('https://example.com/not-upi'), null);
  assert.equal(parseUpiQrPayload('upi://pay?pn=MissingPa'), null);
});

test('buildUpiPaymentLink creates encoded INR UPI deep links', () => {
  const link = buildUpiPaymentLink({
    upiId: 'shop@ybl',
    payeeName: 'Fresh Mart',
    amountInr: 499,
    note: 'Order 12',
  });
  assert.match(link, /^upi:\/\/pay\?/);
  assert.match(link, /pa=shop%40ybl/);
  assert.match(link, /am=499\.00/);
  assert.match(link, /cu=INR/);
  assert.match(link, /pn=Fresh\+Mart/);
});

test('validateScanPayForm enforces balance, minimum, and UPI ID rules', () => {
  assert.deepEqual(
    validateScanPayForm({
      upiId: 'shop@okhdfcbank',
      payeeName: 'Shop Owner',
      amountInr: 250,
      paymentSource: 'wallet',
      availableBalance: 500,
    }),
    {}
  );

  const walletErrors = validateScanPayForm({
    upiId: 'bad',
    payeeName: 'A',
    amountInr: 5,
    paymentSource: 'wallet',
    availableBalance: 100,
  });
  assert.ok(walletErrors.upiId);
  assert.ok(walletErrors.payeeName);
  assert.ok(walletErrors.amountInr);

  const overBalance = validateScanPayForm({
    upiId: 'shop@ybl',
    payeeName: 'Shop',
    amountInr: 600,
    paymentSource: 'wallet',
    availableBalance: 500,
  });
  assert.ok(overBalance.amountInr);

  // External UPI app payments allow amounts under ₹10 and skip wallet balance check
  assert.deepEqual(
    validateScanPayForm({
      upiId: 'shop@ybl',
      payeeName: '',
      amountInr: 5,
      paymentSource: 'upi_app',
      availableBalance: 0,
    }),
    {}
  );
});

test('generateScanPayId produces Firestore-safe alphanumeric IDs', () => {
  const id = generateScanPayId(170000123456, 7);
  assert.match(id, /^SP-\d{6}-\d{3}$/);
});

test('getCameraErrorMessage gives specific guidance for common camera errors', () => {
  assert.match(getCameraErrorMessage('NotAllowedError', false), /HTTPS/i);
  assert.match(getCameraErrorMessage('NotAllowedError', true), /permission/i);
  assert.match(getCameraErrorMessage('NotFoundError', true), /No camera/i);
  assert.match(getCameraErrorMessage('NotReadableError', true), /another app/i);
  assert.match(getCameraErrorMessage(undefined, true), /Retry Camera/i);
});

test('getScaledScanDimensions downscales large camera frames proportionally', () => {
  assert.deepEqual(getScaledScanDimensions(640, 480, 720), { width: 640, height: 480 });
  assert.deepEqual(getScaledScanDimensions(1920, 1080, 720), { width: 720, height: 405 });
  assert.deepEqual(getScaledScanDimensions(1080, 1920, 720), { width: 405, height: 720 });
});
