export interface UserDeletedEventV1 {
  eventVersion: 1;
  userId: string;
  email?: string;
  deletedAt: string;
}
