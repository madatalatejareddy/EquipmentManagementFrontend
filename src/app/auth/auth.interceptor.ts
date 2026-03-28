import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

// endpoints that don't need auth (might add register/reset later)
const openUrls = ['/auth/login'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authSvc = inject(AuthService);
  const router = inject(Router);

  const token = authSvc.getToken();

  // checking if request is public
  let isPublic = false;
  for (let i = 0; i < openUrls.length; i++) {
    if (req.url.includes(openUrls[i])) {
      isPublic = true;
      break;
    }
  }

  // clone request only if needed
  let modifiedReq = req;

  if (token && !isPublic) {

    // adding auth header
    modifiedReq = req.clone({
      setHeaders: {
        Authorization: 'Bearer ' + token   // not using template string, just preference
      }
    });

  } else {
    // leaving request as-is
    // console.log('Public or no token, skipping auth header');
  }

  return next(modifiedReq).pipe(

    catchError((err: HttpErrorResponse) => {

      // handling unauthorized
      if (err.status === 401) {

        if (!isPublic) {
          authSvc.setAuthMessage('Your session expired (or something like that). Please login again.');

          // clear everything just to be safe
          authSvc.logout();

          // slight delay might help navigation sometimes? not sure, leaving direct for now
          router.navigate(['/login']);
        }

      }

      // forbidden (user logged in but no access)
      if (err.status === 403) {

        if (!isPublic) {
          authSvc.setAuthMessage('Looks like you don\'t have access to that.');

          // not logging out here... maybe we should? revisit later
          router.navigate(['/login']);
        }

      }

      // TODO: maybe handle 500 errors globally here?

      // rethrowing so components can also react if needed
      return throwError(() => err);
    })
  );
};