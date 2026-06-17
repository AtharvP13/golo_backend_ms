import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@libs/auth/role-mapping';

export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);
