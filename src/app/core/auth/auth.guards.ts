import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Signed-in users only; others go to /login and come back after signing in. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Login, registration and password pages: a signed-in user goes to the home page instead. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() ? inject(Router).createUrlTree(['/']) : true;
};

/**
 * Route needs at least one of data.permissions. Menus hide what a user cannot open, and this guard
 * stops a typed URL; the API still checks every call.
 */
export const permissionGuard: CanMatchFn = (route) => {
  const auth = inject(AuthService);
  const needed = (route.data?.['permissions'] as string[] | undefined) ?? [];
  return auth.hasAny(needed) ? true : inject(Router).createUrlTree(['/forbidden']);
};

/** Home page: patients go to their portal, staff to the dashboard. */
export const homeRedirect = (): string => (inject(AuthService).isPatient() ? '/portal' : '/dashboard');
