function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

const MIN_JWT_SECRET_LENGTH = 32;
let warnedAboutShortSecret = false;

export function getJwtSecret(): string {
  const value = readEnv('JWT_SECRET');
  if (value) {
    if (
      process.env.NODE_ENV === 'production' &&
      value.length < MIN_JWT_SECRET_LENGTH &&
      !warnedAboutShortSecret
    ) {
      warnedAboutShortSecret = true;
      console.warn(
        `[env] JWT_SECRET is shorter than ${MIN_JWT_SECRET_LENGTH} characters. Generate a stronger one with: openssl rand -base64 32`
      );
    }
    return value;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing required environment variable: JWT_SECRET');
  }

  return 'dev-only-jwt-secret-change-me';
}
