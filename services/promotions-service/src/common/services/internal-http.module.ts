import { Module, Global } from '@nestjs/common';
import { InternalHttpService } from './internal-http.service';

@Global()
@Module({
  providers: [InternalHttpService],
  exports: [InternalHttpService],
})
export class InternalHttpModule {}
