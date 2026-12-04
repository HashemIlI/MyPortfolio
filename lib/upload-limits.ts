// Vercel serverless functions reject request bodies over 4.5 MB before our code runs,
// so the upload limit has to stay below that.
export const MAX_UPLOAD_MB = 4;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const UPLOAD_TOO_LARGE_MESSAGE = `File too large (max ${MAX_UPLOAD_MB}MB)`;
