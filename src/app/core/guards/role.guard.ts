import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService, UserRole } from '../services/auth';

export const roleGuard: CanActivateChildFn = (childRoute) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.ensureSession()) {
    return router.createUrlTree(['/login']);
  }

  const allowedRoles = (childRoute.data['roles'] as UserRole[] | undefined) ?? [];
  if (allowedRoles.length === 0 || auth.hasRole(allowedRoles)) {
    return true;
  }

  const role = auth.role();
  return router.createUrlTree([role ? auth.homeRouteFor(role) : '/login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.ensureSession()) {
    return true;
  }

  const role = auth.role();
  return role ? router.createUrlTree([auth.homeRouteFor(role)]) : true;
};
