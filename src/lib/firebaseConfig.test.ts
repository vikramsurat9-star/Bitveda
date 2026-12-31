import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPermissionDeniedError,
  isTransientFirestoreError,
  resolveFirebaseConfig,
  resolveProfileEmail,
  type FallbackFirebaseConfig,
} from './firebaseConfig';

const FALLBACK: FallbackFirebaseConfig = {
  apiKey: 'fallback-key',
  authDomain: 'fallback-project.firebaseapp.com',
  projectId: 'fallback-project',
  storageBucket: 'fallback-project.firebasestorage.app',
  messagingSenderId: '123456',
  appId: '1:123456:web:fallback',
  measurementId: '',
  firestoreDatabaseId: 'custom-fallback-db',
};

test('uses fallback config and databaseId when no VITE_FIREBASE vars are set', () => {
  const result = resolveFirebaseConfig({}, FALLBACK);
  assert.equal(result.source, 'fallback');
  assert.deepEqual(result.missingRequiredKeys, []);
  assert.equal(result.config.projectId, 'fallback-project');
  assert.equal(result.config.measurementId, undefined);
  assert.equal(result.databaseId, 'custom-fallback-db');
});

test('uses env config with default Firestore database when database id is omitted', () => {
  const result = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: 'new-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'my-new-app.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'my-new-app',
      VITE_FIREBASE_APP_ID: '1:999:web:abc',
      VITE_FIREBASE_STORAGE_BUCKET: 'my-new-app.firebasestorage.app',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '999',
    },
    FALLBACK
  );
  assert.equal(result.source, 'env');
  assert.deepEqual(result.missingRequiredKeys, []);
  assert.equal(result.config.projectId, 'my-new-app');
  assert.equal(result.config.storageBucket, 'my-new-app.firebasestorage.app');
  assert.equal(result.config.measurementId, undefined);
  assert.equal(result.databaseId, undefined);
});

test('treats (default) database id as undefined and trims surrounding whitespace', () => {
  const result = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: '  new-key  ',
      VITE_FIREBASE_AUTH_DOMAIN: '  my-new-app.firebaseapp.com ',
      VITE_FIREBASE_PROJECT_ID: ' my-new-app ',
      VITE_FIREBASE_APP_ID: ' 1:999:web:abc ',
      VITE_FIREBASE_DATABASE_ID: ' (default) ',
    },
    FALLBACK
  );
  assert.equal(result.source, 'env');
  assert.equal(result.config.apiKey, 'new-key');
  assert.equal(result.config.projectId, 'my-new-app');
  assert.equal(result.databaseId, undefined);
});

test('preserves custom named Firestore database id from env', () => {
  const result = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: 'new-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'my-new-app.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'my-new-app',
      VITE_FIREBASE_APP_ID: '1:999:web:abc',
      VITE_FIREBASE_DATABASE_ID: 'bitveda-prod',
    },
    FALLBACK
  );
  assert.equal(result.source, 'env');
  assert.equal(result.databaseId, 'bitveda-prod');
});

test('reports missing required keys when env config is partial', () => {
  const result = resolveFirebaseConfig(
    {
      VITE_FIREBASE_API_KEY: 'partial-key',
      VITE_FIREBASE_PROJECT_ID: 'partial-project',
    },
    FALLBACK
  );
  assert.equal(result.source, 'fallback');
  assert.deepEqual(result.missingRequiredKeys, [
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_APP_ID',
  ]);
  assert.equal(result.config.projectId, 'fallback-project');
});

test('isTransientFirestoreError detects offline/unavailable errors without matching permission errors', () => {
  assert.equal(isTransientFirestoreError({ code: 'unavailable', message: 'Backend down' }), true);
  assert.equal(isTransientFirestoreError({ code: 'firestore/deadline-exceeded' }), true);
  assert.equal(isTransientFirestoreError(new Error('Connection failed.')), true);
  assert.equal(
    isTransientFirestoreError(new Error('Failed to get document because the client is offline.')),
    true
  );
  assert.equal(isTransientFirestoreError({ code: 'permission-denied', message: 'Denied' }), false);
  assert.equal(isTransientFirestoreError(new Error('Missing or insufficient permissions')), false);
  assert.equal(isTransientFirestoreError(null), false);
});

test('isPermissionDeniedError detects Firestore permission errors accurately', () => {
  assert.equal(isPermissionDeniedError({ code: 'permission-denied' }), true);
  assert.equal(isPermissionDeniedError({ code: 'firestore/permission-denied' }), true);
  assert.equal(isPermissionDeniedError(new Error('Missing or insufficient permissions.')), true);
  assert.equal(isPermissionDeniedError({ code: 'unavailable', message: 'Offline' }), false);
  assert.equal(isPermissionDeniedError(null), false);
});

test('resolveProfileEmail prefers token claim email, trims, lowercases, and clamps length', () => {
  assert.equal(
    resolveProfileEmail('  VikramSurat2002@GMAIL.COM ', 'other@example.com'),
    'vikramsurat2002@gmail.com'
  );
  assert.equal(resolveProfileEmail(undefined, '  User@Example.Com  '), 'user@example.com');
  assert.equal(resolveProfileEmail('', 'fallback@example.com'), 'fallback@example.com');
  assert.equal(resolveProfileEmail('a'.repeat(200) + '@x.com', null).length, 160);
  assert.equal(resolveProfileEmail(null, null), '');
});

