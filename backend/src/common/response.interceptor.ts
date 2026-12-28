import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((payload) => {
        if (payload && typeof payload === 'object' && 'success' in payload) {
          return payload;
        }
        if (
          payload &&
          typeof payload === 'object' &&
          '__customResponse' in payload
        ) {
          return {
            success: true,
            message: payload.message ?? 'OK',
            ...(payload.data !== undefined ? { data: payload.data } : {}),
          };
        }
        return {
          success: true,
          message: 'OK',
          data: payload ?? {},
        };
      }),
    );
  }
}
