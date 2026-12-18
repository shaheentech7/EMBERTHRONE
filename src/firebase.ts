import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, Auth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, Firestore } from 'firebase/firestore';
import { getDatabase, Database } from 'firebase/database';
import appletConfig from '../firebase-applet-config.json';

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

interface RawFirebaseConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  databaseURL?: string;
}

function resolveFirebaseConfig(): RawFirebaseConfig | null {
  if (import.meta.env.VITE_OFFLINE_ONLY === 'true') {
    return null;
  }
  const envCfg: RawFirebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (appletConfig as RawFirebaseConfig).apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || (appletConfig as RawFirebaseConfig).authDomain,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || (appletConfig as RawFirebaseConfig).projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || (appletConfig as RawFirebaseConfig).storageBucket,
    messagingSenderId:
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || (appletConfig as RawFirebaseConfig).messagingSenderId,
    appId: import.meta.env.VITE_FIREBASE_APP_ID || (appletConfig as RawFirebaseConfig).appId,
    firestoreDatabaseId:
      import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || (appletConfig as RawFirebaseConfig).firestoreDatabaseId,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || (appletConfig as RawFirebaseConfig).databaseURL,
  };

  if (
    !envCfg.apiKey ||
    !envCfg.projectId ||
    envCfg.projectId === 'remixed-project-id' ||
    envCfg.firestoreDatabaseId === 'remixed-firestore-database-id'
  ) {
    return null;
  }
  return envCfg;
}

const resolvedConfig = resolveFirebaseConfig();

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let rtdb: Database | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (resolvedConfig) {
  try {
    app = getApps().length ? getApp() : initializeApp(resolvedConfig);
    auth = getAuth(app);
    db = resolvedConfig.firestoreDatabaseId
      ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
      : getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    if (resolvedConfig.databaseURL) {
      rtdb = getDatabase(app, resolvedConfig.databaseURL);
    }
  } catch (err) {
    console.warn('Firebase initialization skipped (running in offline mode):', err);
    app = null;
    auth = null;
    db = null;
    rtdb = null;
  }
}

export const isFirebaseConfigured = Boolean(app && auth && db);
export const isRtdbConfigured = Boolean(rtdb);
export { app, auth, db, rtdb, googleProvider };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined' && db) {
  testConnection();
}
