import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';

export const adminGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  const router = inject(Router);

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const rolId = Number(localStorage.getItem('usuarioRolId'));
  if (rolId === 2) {
    return true;
  }
  if (rolId === 1) {
    return router.createUrlTree(['/super/inicio-super']);
  }

  return router.createUrlTree(['/login']);
};
