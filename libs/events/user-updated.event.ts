export interface UserUpdatedEvent {
  userId: string;
  email?: string;
  updatedFields?: string[];
  updatedAt?: string;
}
