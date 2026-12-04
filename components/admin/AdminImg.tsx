import type { ImgHTMLAttributes } from 'react';

/**
 * Plain <img> for admin previews. These show arbitrary user-entered URLs (any host,
 * local uploads, Blob), which next/image could only optimize for hosts listed in
 * next.config.ts — so optimization is intentionally skipped here. Lazy-loaded and
 * decoded off the main thread so long media lists stay fast.
 */
export default function AdminImg({ alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt ?? ''} loading="lazy" decoding="async" {...props} />;
}
