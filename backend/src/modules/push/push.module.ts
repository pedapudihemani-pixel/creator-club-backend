import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities';
import { PushService } from './push.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [PushService],
  exports: [PushService],
})
export class PushModule {}
