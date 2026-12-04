import 'server-only';

import { Schema, Document, Model, models, model } from 'mongoose';

/**
 * One counter per (hashed client IP, time window). Documents delete themselves via
 * the TTL index on `expiresAt`, so the collection never grows beyond the active windows.
 */
export interface IContactRateLimit extends Document {
  key: string;
  count: number;
  expiresAt: Date;
}

const ContactRateLimitSchema = new Schema<IContactRateLimit>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true },
});

ContactRateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const ContactRateLimit =
  (models.ContactRateLimit as Model<IContactRateLimit>) ||
  model<IContactRateLimit>('ContactRateLimit', ContactRateLimitSchema);

export default ContactRateLimit;
