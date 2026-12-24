import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';

export interface CurrentUser {
  name: string;
  role: string;
  /** Para cambiar su propia foto (PUT /usuario/<id>/). */
  id?: number;
  /** Foto de perfil (Cloudinary); sin foto se muestra la inicial. */
  foto?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = API_URL;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  getCurrentUser(): Observable<CurrentUser> {
    if (!isPlatformBrowser(this.platformId)) {
      return of({ name: '', role: '' });
    }

    const token = localStorage.getItem('token');
    if (!token) {
      return of(this.usuarioLocal());
    }

    const headers = this.jwtHeaders();
    return this.http.get<Record<string, unknown>>(`${this.apiUrl}/usuario/perfil/`, { headers }).pipe(
      map((user) => ({
        name: String(user['name'] || user['nombre_completo'] || user['correo'] || ''),
        role: String(user['role'] || user['rol'] || user['rol_id'] || ''),
        id: Number(user['id']) || undefined,
        foto: (user['foto_url'] as string | null) || null
      })),
      catchError(() => of(this.usuarioLocal()))
    );
  }

  jwtHeaders(): HttpHeaders {
    if (!isPlatformBrowser(this.platformId)) {
      return new HttpHeaders();
    }

    const token = localStorage.getItem('token');
    if (!token) {
      return new HttpHeaders();
    }

    // JWT (simplejwt): el access se envía con la palabra "Bearer".
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getSesion(): { rolId: number | null; agenciaId: number | null } {
    if (!isPlatformBrowser(this.platformId)) {
      return { rolId: null, agenciaId: null };
    }

    const rol = localStorage.getItem('usuarioRolId');
    const agencia = localStorage.getItem('usuarioAgenciaId');
    return {
      rolId: rol ? Number(rol) : null,
      agenciaId: agencia ? Number(agencia) : null
    };
  }

  /** Nombre de la agencia de la sesión (GET /agencia/<id>/). '' si no hay agencia o la petición falla. */
  getNombreAgencia(): Observable<string> {
    const { agenciaId } = this.getSesion();
    if (agenciaId == null) {
      return of('');
    }
    return this.http.get<{ nombre?: string }>(`${this.apiUrl}/agencia/${agenciaId}/`, { headers: this.jwtHeaders() }).pipe(
      map((agencia) => String(agencia?.nombre || '').trim()),
      catchError(() => of(''))
    );
  }

  cerrarSesion(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Pone los tokens en la lista negra del servidor; si falla, igual se borra la sesión local.
    const refresh = localStorage.getItem('refresh');
    if (localStorage.getItem('token') && refresh) {
      this.http.post(`${this.apiUrl}/logout/`, { refresh }).subscribe({ error: () => undefined });
    }

    localStorage.removeItem('token');
    localStorage.removeItem('refresh');
    localStorage.removeItem('usuarioCorreo');
    localStorage.removeItem('usuarioRolId');
    localStorage.removeItem('usuarioAgenciaId');
    localStorage.removeItem('ultimaActividad');
  }

  private usuarioLocal(): CurrentUser {
    const rolId = localStorage.getItem('usuarioRolId');
    const nombres: Record<string, string> = {
      '1': 'Superadministrador',
      '2': 'Administrador',
      '3': 'Conductor',
      '4': 'Usuarios'
    };
    return {
      name: localStorage.getItem('usuarioCorreo') || '',
      role: rolId ? (nombres[rolId] || '') : ''
    };
  }
}
