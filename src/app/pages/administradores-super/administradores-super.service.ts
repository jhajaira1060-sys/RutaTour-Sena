import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, timeout } from 'rxjs/operators';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';

export const ROL_ADMIN_ID = 2;

export interface AdministradorSuper {
  id: number;
  nombre_completo: string;
  agencia_id: number | null;
  rol_id: number | null;
  tipo_documento: string;
  numero_documento: string;
  correo: string;
  telefono: string;
  contrasena?: string;
  /** false = suspendido: no puede iniciar sesión ni usar su token (lo valida el backend). */
  activo?: boolean;
  /** Foto de perfil (Cloudinary); null = sin foto. */
  foto_url?: string | null;
  /** A4: token de verificación del correo (solo al crear o al cambiar el correo). */
  token_correo?: string;
}

export interface AgenciaOpcionSuper {
  id: number;
  nombre: string;
}

/** Lo que necesita la página: los administradores (rol 2) y las agencias para mostrar su nombre. */
export interface DatosAdministradores {
  administradores: AdministradorSuper[];
  agencias: AgenciaOpcionSuper[];
}

/** Saca un mensaje legible de la respuesta de error del backend (o devuelve el de respaldo). */
export function mensajeDeError(err: unknown, respaldo: string): string {
  const cuerpo = (err as { error?: unknown })?.error ?? err;
  if (typeof cuerpo === 'string' && cuerpo.trim()) {
    return cuerpo;
  }
  if (cuerpo && typeof cuerpo === 'object') {
    const data = cuerpo as Record<string, unknown>;
    const directo = data['mensaje'] || data['message'] || data['detail'];
    if (directo) {
      return String(directo);
    }
    const primero = Object.values(data).find((valor) => {
      if (typeof valor === 'string' && valor.trim()) {
        return true;
      }
      return Array.isArray(valor) && valor.length;
    });
    if (typeof primero === 'string') {
      return primero;
    }
    if (Array.isArray(primero)) {
      return String(primero[0]);
    }
  }
  return respaldo;
}

/** El backend a veces responde 200 con un mensaje de error; esto lo detecta. */
export function respuestaInvalida(respuesta: unknown): boolean {
  const texto = String(
    (respuesta as { mensaje?: string; message?: string; detail?: string } | null)?.mensaje
    || (respuesta as { message?: string } | null)?.message
    || (respuesta as { detail?: string } | null)?.detail
    || ''
  ).toLowerCase();
  return texto.includes('invalid')
    || texto.includes('error')
    || texto.includes('existe')
    || texto.includes('incorrect');
}

@Injectable({ providedIn: 'root' })
export class AdministradoresSuperService {
  private readonly usuarioUrl = `${API_URL}/usuario/`;
  private readonly agenciaUrl = `${API_URL}/agencia/`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // BACKEND-PENDIENTE: no hay endpoint de administradores; se pide TODO /usuario/ y se filtra rol_id = 2 en el navegador | endpoint o campo sugerido: /usuario/?rol_id=2&agencia_id= (y ?search=&page=) | módulo: Súper Admin
  cargarTodo(): Observable<DatosAdministradores> {
    return forkJoin({
      usuarios: this.listar(),
      agencias: this.listarAgencias().pipe(catchError(() => of([] as AgenciaOpcionSuper[])))
    }).pipe(
      map((d) => ({
        administradores: d.usuarios.filter((u) => Number(u.rol_id) === ROL_ADMIN_ID),
        agencias: d.agencias
      }))
    );
  }

  listar(): Observable<AdministradorSuper[]> {
    return this.http.get<unknown>(this.usuarioUrl, {
      headers: this.authService.jwtHeaders()
    }).pipe(
      timeout(20000),
      map((respuesta) => this.comoLista<AdministradorSuper>(respuesta))
    );
  }

  crear(datos: Partial<AdministradorSuper>): Observable<unknown> {
    return this.http.post(this.usuarioUrl, this.cuerpo(datos), {
      headers: this.authService.jwtHeaders()
    }).pipe(timeout(20000));
  }

  actualizar(id: number, datos: Partial<AdministradorSuper>): Observable<unknown> {
    return this.http.put(`${this.usuarioUrl}${id}/`, this.cuerpo(datos), {
      headers: this.authService.jwtHeaders()
    }).pipe(timeout(20000));
  }

  /** Solo cambia el estado (activo ↔ suspendido); el resto de datos no se envía. */
  cambiarActivo(id: number, activo: boolean): Observable<unknown> {
    return this.http.put(`${this.usuarioUrl}${id}/`, { activo }, {
      headers: this.authService.jwtHeaders()
    }).pipe(timeout(20000));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.usuarioUrl}${id}/`, {
      headers: this.authService.jwtHeaders()
    }).pipe(timeout(20000));
  }

  listarAgencias(): Observable<AgenciaOpcionSuper[]> {
    return this.http.get<unknown>(this.agenciaUrl, {
      headers: this.authService.jwtHeaders()
    }).pipe(
      timeout(20000),
      map((respuesta) => this.comoLista<AgenciaOpcionSuper>(respuesta))
    );
  }

  private cuerpo(datos: Partial<AdministradorSuper>): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      nombre_completo: String(datos.nombre_completo || '').trim(),
      agencia_id: Number(datos.agencia_id),
      rol_id: ROL_ADMIN_ID,
      tipo_documento: String(datos.tipo_documento || '').trim(),
      numero_documento: String(datos.numero_documento || '').trim(),
      correo: String(datos.correo || '').trim(),
      telefono: String(datos.telefono || '').trim()
    };
    const contrasena = String(datos.contrasena || '');
    if (contrasena) {
      payload['contrasena'] = contrasena;
    }
    if (datos.token_correo) {
      payload['token_correo'] = datos.token_correo;
    }
    return payload;
  }

  private comoLista<T>(respuesta: unknown): T[] {
    if (Array.isArray(respuesta)) {
      return respuesta;
    }
    if (respuesta && typeof respuesta === 'object') {
      const cuerpo = respuesta as Record<string, unknown>;
      for (const clave of ['results', 'data', 'usuarios', 'agencias']) {
        if (Array.isArray(cuerpo[clave])) {
          return cuerpo[clave] as T[];
        }
      }
    }
    return [];
  }
}
