import 'server-only';

import { cache } from 'react';
import connectDB from '@/lib/mongodb';
import SiteSettingsModel from '@/models/SiteSettings';

/**
 * The SiteSettings singleton, loaded at most once per render: the root layout
 * (metadata, analytics, defaults) and the homepage share the same query.
 */
export const getSiteSettings = cache(async () => {
  await connectDB();
  const settings = await SiteSettingsModel.findOne().lean();
  return settings ? JSON.parse(JSON.stringify(settings)) : null;
});
