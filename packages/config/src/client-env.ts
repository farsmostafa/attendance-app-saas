import { z } from 'zod';

export const clientEnvSchema = z.object({
  EXPO_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']),
  EXPO_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_APP_ID: z.string().min(1),
  EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID: z.string().min(1).optional(),
  EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: z.string().min(1),
  EXPO_PUBLIC_DEFAULT_LOCALE: z.enum(['en', 'ar']).default('en'),
  EXPO_PUBLIC_APP_NAME: z.string().optional(),
  EXPO_PUBLIC_SUPPORT_EMAIL: z.string().optional(),
  EXPO_PUBLIC_BACKEND_MODE: z.enum(['functions_live', 'functions_deferred']).default('functions_deferred'),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

let parsedClientEnv: ClientEnv | null = null;

export function loadClientEnv(): ClientEnv {
  if (parsedClientEnv) return parsedClientEnv;

  const raw = {
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    EXPO_PUBLIC_FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    EXPO_PUBLIC_FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
    EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: process.env.EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY,
    EXPO_PUBLIC_DEFAULT_LOCALE: process.env.EXPO_PUBLIC_DEFAULT_LOCALE,
    EXPO_PUBLIC_APP_NAME: process.env.EXPO_PUBLIC_APP_NAME,
    EXPO_PUBLIC_SUPPORT_EMAIL: process.env.EXPO_PUBLIC_SUPPORT_EMAIL,
    EXPO_PUBLIC_BACKEND_MODE: process.env.EXPO_PUBLIC_BACKEND_MODE,
  };

  const result = clientEnvSchema.safeParse(raw);
  if (!result.success) {
    const errors = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid client environment variables:\n${errors}`);
  }

  parsedClientEnv = result.data;
  return parsedClientEnv;
}

export function resetClientEnvCache(): void {
  parsedClientEnv = null;
}
