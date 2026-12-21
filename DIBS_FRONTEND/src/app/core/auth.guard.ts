import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';
import { UserRole } from './models';

export const authGuard = (requiredRole?: UserRole): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const loginRoute = requiredRole === 'admin' ? '/admin/connexion' : '/connexion';
  if (!auth.token) {
    return router.createUrlTree([loginRoute], { queryParams: { retour: router.url } });
  }

  return auth.refreshProfile().pipe(
    map((user) =>
      !requiredRole || user.role === requiredRole
        ? true
        : router.createUrlTree([user.role === 'admin' ? '/admin' : '/espace-client'])
    ),
    catchError((error: HttpErrorResponse) =>
      of(
        router.createUrlTree(
          [loginRoute],
          { queryParams: { retour: router.url } }
        )
      )
    )
  );
};
