import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { readFirebaseConfig } from './firebaseConfig';

const firebaseConfig = readFirebaseConfig(import.meta.env);
const app = firebaseConfig ? initializeApp(firebaseConfig.options) : null;
export const auth = app ? getAuth(app) : null;
export function requireAuth() {
  if (!auth) throw new Error('Google sign-in is unavailable in preview mode.');
  return auth;
}
export function requireDb() {
  if (!app || !firebaseConfig) throw new Error('Firebase is unavailable in preview mode.');
  return getFirestore(app, firebaseConfig.databaseId);
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_CONFIG_META = {
  projectId: firebaseConfig?.options.projectId,
  firestoreDatabaseId: firebaseConfig?.databaseId,
} as const;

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
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatReadableFirestoreError(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as Partial<FirestoreErrorInfo>;
    const msg = parsed.error ?? rawMessage;
    if (msg.includes('Quota exceeded')) {
      return `Daily Firestore free-tier quota reached (resets midnight Pacific). Manage upgrade at https://console.firebase.google.com/project/${FIREBASE_CONFIG_META.projectId}/firestore/databases/${FIREBASE_CONFIG_META.firestoreDatabaseId}/data?openUpgradeDialog=true`;
    }
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return 'You do not have permission for this action on the board.';
    }
    return msg;
  } catch {
    return rawMessage;
  }
}
