import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const OPTIMIZABLE_IMAGE_HOST_SUFFIX = '.public.blob.vercel-storage.com';

/**
 * next/image can only optimize local paths and hosts listed in next.config.ts
 * (images.remotePatterns). Any other absolute URL must be rendered unoptimized,
 * otherwise the optimizer rejects it and the image shows as broken.
 */
export function canOptimizeImage(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && url.hostname.endsWith(OPTIMIZABLE_IMAGE_HOST_SUFFIX);
  } catch {
    return false;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

