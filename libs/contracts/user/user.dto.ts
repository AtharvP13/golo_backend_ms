export interface UserDto {
  id: string;
  email: string;
  role?: string;
  name?: string | null;
  accountType?: 'user' | 'merchant';
  isBanned?: boolean;
  banReason?: string;
  isEmailVerified?: boolean;
  profile?: Record<string, unknown>;
  profilePhoto?: string | null;
  preferredCategories?: string[];
  merchantProfile?: unknown;
  iWantPreference?: {
    category?: string;
    title?: string;
    description?: string;
    createdAt?: Date;
    updatedAt?: Date;
  } | null;
  createdAt?: Date;
  loyaltyPoints?: number;
  merchantLoyaltyPoints?: Record<string, number>;
  loyaltyTier?: string;
}
