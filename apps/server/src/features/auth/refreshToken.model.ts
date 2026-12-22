import { Schema, model, Types } from 'mongoose';

/**
 * "Remember me": one row per signed-in device. Only the token's SHA-256 hash is stored, so a database
 * leak gives no usable token. `sessionVersion` is the account's version when it was issued — a password
 * reset raises the account's version and every older row stops working (and is deleted).
 */
export interface RefreshTokenFields {
  userId: Types.ObjectId;
  tokenHash: string;
  sessionVersion: number;
  expiresAt: Date;
  lastUsedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<RefreshTokenFields>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    sessionVersion: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// MongoDB removes expired rows by itself.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = model<RefreshTokenFields>('RefreshToken', refreshTokenSchema);
