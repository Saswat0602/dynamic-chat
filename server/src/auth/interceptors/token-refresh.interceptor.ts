import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  UnauthorizedException,
} from '@nestjs/common';
import { Observable, throwError, from } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../auth.service';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class TokenRefreshInterceptor implements NestInterceptor {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      catchError((error) => {
        if (error instanceof UnauthorizedException && error.message === 'Token expired') {
          const request = context.switchToHttp().getRequest();
          const refreshToken = request.headers['x-refresh-token'];

          if (!refreshToken) {
            return throwError(() => new UnauthorizedException('No refresh token provided'));
          }

          return from(this.authService.refreshTokens(refreshToken)).pipe(
            switchMap((tokens) => {
              // Update the request with new tokens
              request.headers.authorization = `Bearer ${tokens.accessToken}`;
              request.headers['x-refresh-token'] = tokens.refreshToken;

              // Retry the original request with new tokens
              return next.handle();
            }),
            catchError((refreshError) => {
              return throwError(() => new UnauthorizedException('Invalid refresh token'));
            }),
          );
        }
        return throwError(() => error);
      }),
    );
  }
} 