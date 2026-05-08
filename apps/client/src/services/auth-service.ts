import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import type { AuthContext } from '@attendance/contracts';
import { useAuthStore } from '../stores/auth-store';
import { loadClientEnv } from '@attendance/config';

let appInitialized = false;
let auth: ReturnType<typeof getAuth> | null = null;
let functions: ReturnType<typeof getFunctions> | null = null;
let db: ReturnType<typeof getFirestore> | null = null;

function ensureInitialized() {
  if (!appInitialized) {
    const env = loadClientEnv();
    const app = initializeApp({
      apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.EXPO_PUBLIC_FIREBASE_APP_ID,
    });
    auth = getAuth(app);
    functions = getFunctions(app);
    db = getFirestore(app);
    appInitialized = true;
  }
}

export function getFirebaseAuth() {
  ensureInitialized();
  return auth!;
}

export function getFirebaseFunctions() {
  ensureInitialized();
  return functions!;
}

export function getFirebaseFirestore() {
  ensureInitialized();
  return db!;
}

export interface SignInResult {
  success: boolean;
  requiresDeviceBind: boolean;
  requiresTenantSetup: boolean;
  error?: string;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<SignInResult> {
  ensureInitialized();

  try {
    const userCredential = await signInWithEmailAndPassword(auth!, email, password);
    const user = userCredential.user;

    // Resolve tenant context
    const resolveFn = httpsCallable(functions!, 'resolveTenantContext');
    const result = await resolveFn({});

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contextData = (result.data as any).context;

    if (!contextData) {
      // User exists in Auth but has no tenant membership
      useAuthStore.getState().setUser(null);
      return {
        success: false,
        requiresDeviceBind: false,
        requiresTenantSetup: true,
        error: 'No tenant membership found. Please create or join a tenant.',
      };
    }

    const authContext: AuthContext = {
      uid: contextData.uid,
      email: contextData.email,
      tenantId: contextData.tenantId,
      role: contextData.role,
      employeeId: contextData.employeeId,
      displayName: contextData.displayName,
      status: contextData.status,
      scope: contextData.scope,
    };

    useAuthStore.getState().setUser(authContext);

    // Check if device binding is required
    const requiresDeviceBind = !authContext.employeeId;

    return {
      success: true,
      requiresDeviceBind,
      requiresTenantSetup: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign in failed';
    useAuthStore.getState().setError(message);
    return {
      success: false,
      requiresDeviceBind: false,
      requiresTenantSetup: false,
      error: message,
    };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<User | null> {
  ensureInitialized();

  try {
    const userCredential = await createUserWithEmailAndPassword(auth!, email, password);
    return userCredential.user;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign up failed';
    useAuthStore.getState().setError(message);
    return null;
  }
}

export async function requestPasswordReset(email: string): Promise<{ success: boolean; error?: string }> {
  ensureInitialized();

  try {
    await sendPasswordResetEmail(auth!, email);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Password reset failed';
    return { success: false, error: message };
  }
}

export async function signOutUser(): Promise<void> {
  ensureInitialized();

  try {
    await signOut(auth!);
    useAuthStore.getState().clearSession();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign out failed';
    useAuthStore.getState().setError(message);
  }
}

export function subscribeToAuthState(
  callback: (user: User | null) => void,
): ReturnType<typeof onAuthStateChanged> {
  ensureInitialized();
  return onAuthStateChanged(auth!, callback);
}

export async function bindDevice(deviceId: string, platform: 'mobile' | 'web'): Promise<{ success: boolean; message: string; error?: string }> {
  ensureInitialized();

  try {
    const bindFn = httpsCallable(functions!, 'bindCurrentDevice');
    const result = await bindFn({ deviceId, platform });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = result.data as any;

    return {
      success: data.success,
      message: data.message,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Device binding failed';
    return { success: false, message: '', error: message };
  }
}

export async function createTenant(
  name: string,
  slug: string,
  defaultLocale: 'en' | 'ar',
  ownerDisplayName: string,
): Promise<{ success: boolean; tenantId?: string; error?: string }> {
  ensureInitialized();

  try {
    const createFn = httpsCallable(functions!, 'createTenant');
    const result = await createFn({ name, slug, defaultLocale, ownerDisplayName });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = result.data as any;

    return {
      success: data.success,
      tenantId: data.tenantId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Tenant creation failed';
    return { success: false, error: message };
  }
}
