export interface UserCreatedEventV1 {
    eventVersion: 1;
    userId: string;
    email?: string;
    role?: string;
    createdAt?: string;
}
