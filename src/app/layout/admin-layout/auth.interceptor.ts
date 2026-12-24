import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { API_URL } from '../../api';

const API = API_URL;

// Si varias peticiones fallan con 401 a la vez, todas esperan el mismo refresh.
let renovando$: Observable<{ access: string; refresh?: string }> | null = null;

function limpiarSesion(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('refresh');
  localStorage.removeItem('usuarioCorreo');
  localStorage.removeItem('usuarioRolId');
  localStorage.removeItem('usuarioAgenciaId');
}

/**
 * Agrega "Authorization: Bearer <access>" a todas las peticiones al backend (JWT).
 * Si el servidor responde 401 (access vencido) se pide un access nuevo con el refresh
 * (POST /token/refresh/) y la petición se repite una sola vez.
 * Si no hay refresh o también falla, se limpia la sesión y se vuelve al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  const router = inject(Router);
  const http = inject(HttpClient);
  if (!isPlatformBrowser(platformId) || !req.url.startsWith(API)) {
    return next(req);
  }

  const token = localStorage.getItem('token');
  const esLogin = req.url.includes('/login/');
  const esRefresh = req.url.includes('/token/refresh/');
  const conToken = (access: string) => req.clone({ setHeaders: { Authorization: `Bearer ${access}` } });
  const peticion = token && !esLogin && !esRefresh ? conToken(token) : req;

  return next(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !token || esLogin || esRefresh) {
        return throwError(() => error);
      }

      const refresh = localStorage.getItem('refresh');
      if (!refresh) {
        limpiarSesion();
        router.navigate(['/login']);
        return throwError(() => error);
      }

      if (!renovando$) {
        // El backend rota el refresh: trae uno nuevo con 7 días más desde este uso.
        renovando$ = http.post<{ access: string; refresh?: string }>(`${API}/token/refresh/`, { refresh }).pipe(
          finalize(() => (renovando$ = null)),
          shareReplay(1)
        );
      }

      return renovando$.pipe(
        // Si falla el refresh, la sesión terminó: se limpia y se vuelve al login.
        catchError(() => {
          limpiarSesion();
          router.navigate(['/login']);
          return throwError(() => error);
        }),
        switchMap(({ access, refresh: refreshNuevo }) => {
          localStorage.setItem('token', access);
          if (refreshNuevo) {
            localStorage.setItem('refresh', refreshNuevo);
          }
          return next(conToken(access));
        })
      );
    })
  );
};
