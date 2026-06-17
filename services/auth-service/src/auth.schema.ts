import * as mongoose from 'mongoose';
import { UserRole } from '@libs/auth/role-mapping';

export const AuthPilotUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  name: { type: String, default: null },
  role: { type: String, default: UserRole.USER },
  accountType: { type: String, default: 'user' },
  refreshTokens: { type: [String], default: [] },
}, {
  timestamps: true,
  collection: 'users',
});
