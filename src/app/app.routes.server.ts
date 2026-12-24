import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Pantallas con sesión: dependen del token del navegador, así que no se pre-renderizan.
  // Si se pre-renderizan, el build llama a la API y puede fallar por timeout.
  {
    path: 'admin/**',
    renderMode: RenderMode.Client
  },
  {
    path: 'super/**',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
