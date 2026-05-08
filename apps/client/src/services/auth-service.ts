import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import type { AuthContext } from '@attendance/contracts';
import { useAuthStore } from '../stores/auth-store';
import { loadClientEnv } from '@attendance/config';

let appInitialized = false;
let auth: ReturnType<typeof getAuth> | null = null;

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
    appInitialized = true;
  }
}

export function getFirebaseAuth() {
  ensureInitialized();
  return auth!;
}

export interface SignInResult {
  success: boolean;
  requiresDeviceBind: boolean;
  requiresTenantSetup: boolean;
  error?: string;
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const env = loadClientEnv();
  const baseUrl = env.EXPO_PUBLIC_API_URL || 'https://api.your-domain.com';

  const user = auth?.currentUser;
  const token = user ? await user.getIdToken() : null;

  const response = await fetch(`${baseUrl}/api/${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'x-platform': 'web',
      'x-user-email': user?.email || '',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || 'Request failed');
  }

  return response.json();
}

export async function signInWithEmail(email: string, password: string): Promise<SignInResult> {
  ensureInitialized();

  try {
    const userCredential = await signInWithEmailAndPassword(auth!, email, password);
    const user = userCredential.user;

    const idToken = await user.getIdToken();

    const contextData = await apiCall<{
      success: boolean;
      context: AuthContext;
      availableTenants: Array<{ tenantId: string; name: string; slug: string; role: string }>;
    }>('resolve-tenant-context', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        Authorization: `Bearer ${idToken}`,
        'x-user-email': email,
      },
    });

    if (!contextData.context) {
      useAuthStore.getState().setUser(null);
      return {
        success: false,
        requiresDeviceBind: false,
        requiresTenantSetup: true,
        error: 'No tenant membership found. Please create or join a tenant.',
      };
    }

    const authContext: AuthContext = {
      uid: contextData.context.uid,
      email: contextData.context.email,
      tenantId: contextData.context.tenantId,
      role: contextData.context.role,
      employeeId: contextData.context.employeeId,
      displayName: contextData.context.displayName,
      status: contextData.context.status,
      scope: contextData.context.scope,
    };

    useAuthStore.getState().setUser(authContext);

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

export async function signUpWithEmail(email: string, password: string): Promise<User | null> {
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

export async function requestPasswordReset(
  email: string,
): Promise<{ success: boolean; error?: string }> {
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

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  ensureInitialized();
  return onAuthStateChanged(auth!, callback);
}

export async function bindDevice(
  deviceId: string,
  platform: 'mobile' | 'web',
): Promise<{ success: boolean; message: string; error?: string }> {
  ensureInitialized();

  try {
    const user = auth?.currentUser;
    if (!user) {
      return { success: false, message: '', error: 'Not authenticated' };
    }

    const idToken = await user.getIdToken();

    const data = await apiCall<{
      success: boolean;
      message: string;
      wasAlreadyBound: boolean;
      wasPendingReset: boolean;
    }>('bind-device', {
      method: 'POST',
      body: JSON.stringify({ deviceId, platform }),
      headers: {
        Authorization: `Bearer ${idToken}`,
        'x-user-email': user.email || '',
      },
    });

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
    const user = auth?.currentUser;
    if (!user) {
      return { success: false, error: 'Not authenticated' };
    }

    const idToken = await user.getIdToken();

    const data = await apiCall<{
      success: boolean;
      tenantId: string;
      message: string;
    }>('create-tenant', {
      method: 'POST',
      body: JSON.stringify({ name, slug, defaultLocale, ownerDisplayName }),
      headers: {
        Authorization: `Bearer ${idToken}`,
        'x-user-email': user.email || '',
      },
    });

    return {
      success: data.success,
      tenantId: data.tenantId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Tenant creation failed';
    return { success: false, error: message };
  }
}
