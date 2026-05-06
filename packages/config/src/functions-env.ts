import { z } from 'zod';

export const functionsEnvSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']),
  FIREBASE_ADMIN_SERVICE_ACCOUNT: z.string().min(1).optional(),
  AUDIT_LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  INTERNAL_API_BASE_URL: z.string().url().optional(),
});

export type FunctionsEnv = z.infer<typeof functionsEnvSchema>;

let parsedFunctionsEnv: FunctionsEnv | null = null;

export function loadFunctionsEnv(): FunctionsEnv {
  if (parsedFunctionsEnv) return parsedFunctionsEnv;

  const raw = {
    APP_ENV: process.env.APP_ENV,
    FIREBASE_ADMIN_SERVICE_ACCOUNT: process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT,
    AUDIT_LOG_LEVEL: process.env.AUDIT_LOG_LEVEL,
    INTERNAL_API_BASE_URL: process.env.INTERNAL_API_BASE_URL,
  };

  const result = functionsEnvSchema.safeParse(raw);
  if (!result.success) {
    const errors = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid functions environment variables:\n${errors}`);
  }

  parsedFunctionsEnv = result.data;
  return parsedFunctionsEnv;
}

export function resetFunctionsEnvCache(): void {
  parsedFunctionsEnv = null;
}
