import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapFirebaseAuthError,
  validateEmailAddress,
  validateEmailSignIn,
  validateEmailSignUp,
} from './authErrors.ts';

test('mapFirebaseAuthError translates common Firebase auth codes into clear guidance', () => {
  assert.match(mapFirebaseAuthError({ code: 'auth/invalid-credential' }), /Incorrect email/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/email-already-in-use' }), /already exists/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/weak-password' }), /at least 6/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }), /Firebase Console/i);
  assert.match(
    mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'bitveda-seven.vercel.app'),
    /bitveda-seven\.vercel\.app/
  );
  assert.match(mapFirebaseAuthError({ code: 'auth/too-many-requests' }), /Too many attempts/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/network-request-failed' }), /Network error/i);
});

test('validateEmailAddress accepts valid emails and rejects invalid ones', () => {
  assert.equal(validateEmailAddress('trader@bitveda.in'), null);
  assert.ok(validateEmailAddress(''));
  assert.ok(validateEmailAddress('bad-email'));
});

test('validateEmailSignUp validates full name, email, password length, and confirmation', () => {
  assert.deepEqual(
    validateEmailSignUp({
      fullName: 'Vikram Patel',
      email: 'vikram@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    }),
    {}
  );

  const errors = validateEmailSignUp({
    fullName: 'A',
    email: 'invalid',
    password: '123',
    confirmPassword: '456',
  });
  assert.ok(errors.fullName);
  assert.ok(errors.email);
  assert.ok(errors.password);
  assert.ok(errors.confirmPassword);
});

test('validateEmailSignIn requires valid email and non-empty password', () => {
  assert.deepEqual(
    validateEmailSignIn({ email: 'user@example.com', password: 'secret' }),
    {}
  );
  const errors = validateEmailSignIn({ email: '', password: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);
});
