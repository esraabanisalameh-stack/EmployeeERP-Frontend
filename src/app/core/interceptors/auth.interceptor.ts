import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastrService } from '@relynn/ngx-toastr';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toastr = inject(ToastrService);

  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const isLoginRequest = req.url.endsWith('/Auth/login');
  const token = isApiRequest ? auth.getValidToken() : null;

  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isApiRequest && !isLoginRequest) {
        if (error.status === 401) {
          auth.logout(true);
        } else if (error.status === 403) {
          toastr.error('You do not have permission to perform this action.');
        }
      }
      return throwError(() => error);
    }),
  );
};
