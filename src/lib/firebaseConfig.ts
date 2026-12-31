export interface FallbackFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

export interface FirebaseEnvInput {
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_STORAGE_BUCKET?: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_MEASUREMENT_ID?: string;
  VITE_FIREBASE_DATABASE_ID?: string;
}

export interface ResolvedFirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

export interface ResolvedFirebaseResult {
  config: ResolvedFirebaseWebConfig;
  databaseId: string | undefined;
  source: 'env' | 'fallback';
  missingRequiredKeys: string[];
}

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

function cleanValue(value?: string): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeDatabaseId(value?: string): string | undefined {
  const cleaned = cleanValue(value);
  if (!cleaned || cleaned === '(default)') return undefined;
  return cleaned;
}

export function resolveFirebaseConfig(
  env: FirebaseEnvInput,
  fallback: FallbackFirebaseConfig
): ResolvedFirebaseResult {
  const apiKey = cleanValue(env.VITE_FIREBASE_API_KEY);
  const authDomain = cleanValue(env.VITE_FIREBASE_AUTH_DOMAIN);
  const projectId = cleanValue(env.VITE_FIREBASE_PROJECT_ID);
  const appId = cleanValue(env.VITE_FIREBASE_APP_ID);
  const storageBucket = cleanValue(env.VITE_FIREBASE_STORAGE_BUCKET);
  const messagingSenderId = cleanValue(env.VITE_FIREBASE_MESSAGING_SENDER_ID);
  const measurementId = cleanValue(env.VITE_FIREBASE_MEASUREMENT_ID);
  const databaseId = normalizeDatabaseId(env.VITE_FIREBASE_DATABASE_ID);

  const requiredMap: Record<(typeof REQUIRED_ENV_KEYS)[number], string | undefined> = {
    VITE_FIREBASE_API_KEY: apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: authDomain,
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_APP_ID: appId,
  };

  const missingRequiredKeys = REQUIRED_ENV_KEYS.filter((key) => !requiredMap[key]);
  const hasAnyRequired = missingRequiredKeys.length < REQUIRED_ENV_KEYS.length;

  if (missingRequiredKeys.length === 0 && apiKey && authDomain && projectId && appId) {
    const config: ResolvedFirebaseWebConfig = {
      apiKey,
      authDomain,
      projectId,
      appId,
      ...(storageBucket ? { storageBucket } : {}),
      ...(messagingSenderId ? { messagingSenderId } : {}),
      ...(measurementId ? { measurementId } : {}),
    };
    return {
      config,
      databaseId,
      source: 'env',
      missingRequiredKeys: [],
    };
  }

  const fallbackConfig: ResolvedFirebaseWebConfig = {
    apiKey: fallback.apiKey,
    authDomain: fallback.authDomain,
    projectId: fallback.projectId,
    appId: fallback.appId,
    ...(fallback.storageBucket ? { storageBucket: fallback.storageBucket } : {}),
    ...(fallback.messagingSenderId ? { messagingSenderId: fallback.messagingSenderId } : {}),
    ...(fallback.measurementId ? { measurementId: fallback.measurementId } : {}),
  };

  return {
    config: fallbackConfig,
    databaseId: normalizeDatabaseId(fallback.firestoreDatabaseId),
    source: 'fallback',
    missingRequiredKeys: hasAnyRequired ? [...missingRequiredKeys] : [],
  };
}

export function isTransientFirestoreError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code.endsWith('/unavailable') ||
    code.endsWith('/deadline-exceeded')
  ) {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return /connection failed|client is offline|could not reach cloud firestore|failed to get document because the client is offline|unavailable|networkerror|fetch failed/i.test(
    message
  );
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  if (code === 'permission-denied' || code.endsWith('/permission-denied')) {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return /missing or insufficient permissions|permission[-_ ]denied/i.test(message);
}

export function resolveProfileEmail(tokenEmail: unknown, userEmail?: string | null): string {
  const fromToken = typeof tokenEmail === 'string' ? tokenEmail.trim() : '';
  const fromUser = typeof userEmail === 'string' ? userEmail.trim() : '';
  const chosen = fromToken || fromUser;
  return chosen.toLowerCase().slice(0, 160);
}


