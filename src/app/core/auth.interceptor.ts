import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  const correlationId = req.headers.get('X-Correlation-Id') ?? 'WEB-' + crypto.randomUUID();
  const headers: Record<string, string> = { 'X-Correlation-Id': correlationId };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  return next(req.clone({ setHeaders: headers }));
};
