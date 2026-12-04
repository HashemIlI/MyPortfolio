import 'server-only';

import { revalidatePath } from 'next/cache';
import type { Model } from 'mongoose';

/** Refresh the cached public site (homepage and shared layout/metadata) after a CMS change. */
export function revalidatePublicSite() {
  revalidatePath('/');
  revalidatePath('/', 'layout');
}

/**
 * Persist a drag-and-drop order: the document with ids[i] gets `field = i`.
 * Uses one bulkWrite instead of one update round-trip per item.
 */
export async function saveOrderByIds<T>(model: Model<T>, ids: string[], field: string) {
  if (ids.length === 0) return;
  const operations = ids.map((id, index) => ({
    updateOne: { filter: { _id: id }, update: { $set: { [field]: index } } },
  }));
  await model.bulkWrite(operations as Parameters<Model<T>['bulkWrite']>[0]);
}
