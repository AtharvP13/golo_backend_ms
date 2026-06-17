import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CurrentUser as SharedCurrentUser } from '@libs/auth/current-user';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SharedCurrentUser | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
