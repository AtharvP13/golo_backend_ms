export interface UserUpdatedEventV1 {
  eventVersion: 1;
  userId: string;
  email?: string;
  role?: string;
  updatedAt: string;
}
