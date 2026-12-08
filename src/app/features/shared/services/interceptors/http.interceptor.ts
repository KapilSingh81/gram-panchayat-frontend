import { HttpInterceptorFn, HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { BsModalService } from 'ngx-bootstrap/modal';
import { catchError, throwError } from 'rxjs';
import { StorageService } from '../storage-service/storage.service';

let isRedirecting = false;

export const HttpInterceptorService: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const cookieService = inject(CookieService);
  const storageService = inject(StorageService);
  const bsModalService = inject(BsModalService);

  const isEcommerceRequest = req.url.includes('/ecommerce/');

  if (isEcommerceRequest) {
    const customerToken =
      typeof localStorage !== 'undefined' ? localStorage.getItem('gram-bazaar-customer-token') : null;
    if (customerToken) {
      req = req.clone({
        setHeaders: {
          Authorization: `Bearer ${customerToken}`,
        },
      });
    }
    return next(req).pipe(
      catchError((error: HttpErrorResponse) => {
        if ((error.status === 401 || error.status === 403) && typeof localStorage !== 'undefined') {
          localStorage.removeItem('gram-bazaar-customer-token');
          localStorage.removeItem('gram-bazaar-customer-profile');
        }
        return throwError(() => error);
      }),
    );
  }

  const token = cookieService.get('gram-connect-token');
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: token ? `Bearer ${token}` : ""
      }
    });
  }

  const isAuthEndpoint =
    req.url.includes('refresh-token') || req.url.includes('logout') || req.url.includes('login');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthError = error.status === 401 || error.status === 403;
      const isInvalidToken =
        Array.isArray(error.error?.errors) &&
        error.error.errors.some(
          (e: any) =>
            e?.type === 'InvalidTokenError' ||
            e?.type === 'UnauthorizedError' ||
            e?.type === 'TokenExpiredError',
        );

      if ((isAuthError || isInvalidToken) && !isAuthEndpoint) {
        if (!isRedirecting) {
          isRedirecting = true;
          cookieService.delete('gram-connect-token', '/');
          storageService.clear();

          while (bsModalService.getModalsCount() > 0) {
            bsModalService.hide();
          }

          router.navigate(['/login']).then(() => {
            isRedirecting = false;
          });
        }
      }

      return throwError(() => error);
    }),
  );
};