import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService, UserRole } from './auth.service';

// basic auth check guard
export const authGuard: CanActivateFn = () => {

  const auth = inject(AuthService);
  const router = inject(Router);

  const loggedIn = auth.isAuthenticated(); // storing just for readability

  if (loggedIn) {
    return true;
  }

  // not authenticated → cleanup (might already be handled inside service but just in case)
  auth.logout();

  // redirecting to login
  return router.createUrlTree(['/login']);
};


// for pages like login/register (basically "guest only")
export const guestGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const currentUser = authService.getCurrentUser();

  if (!currentUser) {

    // not logged in → allowed
    // calling logout here feels a bit redundant but keeping it for safety
    authService.logout();

    return true;
  }

  // already logged in → redirect based on role
  let redirectUrl = '/user-dashboard';

  if (currentUser.role === 'admin') {
    redirectUrl = '/admin-dashboard';
  }

  return router.createUrlTree([redirectUrl]);
};


// role-based guard (admin/user etc.)
export const roleGuard = (expected: UserRole): CanActivateFn => {

  return () => {

    const authSvc = inject(AuthService);
    const router = inject(Router);

    const user = authSvc.getCurrentUser();

    if (!user) {

      // no user found → probably token expired or something
      authSvc.logout();

      return router.createUrlTree(['/login']);
    }

    // check role match
    if (user.role === expected) {
      return true;
    }

    // fallback redirect (not ideal UX but works for now)
    const fallback = user.role === 'admin'
      ? '/admin-dashboard'
      : '/user-dashboard';

    // TODO: maybe show a toast instead of silent redirect?
    return router.createUrlTree([fallback]);
  };
};