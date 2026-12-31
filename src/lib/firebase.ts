import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import fallbackFirebaseConfig from '../../firebase-applet-config.json';
import { isTransientFirestoreError, resolveFirebaseConfig } from './firebaseConfig';

const resolvedFirebase = resolveFirebaseConfig(import.meta.env, fallbackFirebaseConfig);

if (resolvedFirebase.missingRequiredKeys.length > 0) {
  console.error(
    `Incomplete VITE_FIREBASE_* configuration. Missing: ${resolvedFirebase.missingRequiredKeys.join(
      ', '
    )}. Falling back to bundled firebase-applet-config.json.`
  );
}

const app = initializeApp(resolvedFirebase.config);

function createFirestoreInstance(): Firestore {
  const settings = {
    experimentalAutoDetectLongPolling: true,
  };
  try {
    return resolvedFirebase.databaseId
      ? initializeFirestore(app, settings, resolvedFirebase.databaseId)
      : initializeFirestore(app, settings);
  } catch {
    return resolvedFirebase.databaseId
      ? getFirestore(app, resolvedFirebase.databaseId)
      : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'vikramsurat9@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'settings', 'site'));
    return true;
  } catch (error) {
    if (isTransientFirestoreError(error)) {
      return false;
    }
    console.warn('Firestore connection check warning:', error);
    return false;
  }
}

export function isAdminEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(
    emailVerified && email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

