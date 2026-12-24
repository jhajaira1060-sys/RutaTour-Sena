import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';

export interface Usuario {
  id: number;
  nombre_completo: string;
  agencia_id: number | null;
  rol_id: number | null;
  tipo_documento: string;
  numero_documento: string;
  correo: string;
  telefono: string;
  licencia?: string;
  contrasena?: string;
  activo?: boolean;
  /** Foto de perfil (Cloudinary); null = sin foto. */
  foto_url?: string | null;
}

export interface Rol {
  id: number;
  nombre: string;
}

export interface Agencia {
  id: number;
  nombre: string;
}

/** Todo lo que necesita la página: usuarios, roles y agencias ya filtrados según quién inició sesión. */
export interface DatosUsuarios {
  usuarios: Usuario[];
  roles: Rol[];
  agencias: Agencia[];
}

const ROLES: Rol[] = [
  { id: 1, nombre: 'Superadministrador' },
  { id: 2, nombre: 'Administrador' },
  { id: 3, nombre: 'Conductor' },
  { id: 4, nombre: 'Usuarios' }
];

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  // Mismo host y patron singular que ya usabas en el componente
  private readonly apiUrl = `${API_URL}/usuario/`;

  private readonly agenciaUrl = `${API_URL}/agencia/`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // BACKEND-PENDIENTE: /usuario/ devuelve todos los usuarios y el filtro por agencia se hace en el navegador | endpoint o campo sugerido: filtrar por la agencia del token en /usuario/ (y ?search=&page=) | módulo: Usuarios
  // BACKEND-PENDIENTE: los roles no vienen del servidor (lista fija en el frontend) | endpoint o campo sugerido: GET /rol/ | módulo: Usuarios
  cargarTodo(): Observable<DatosUsuarios> {
    return forkJoin({
      usuarios: this.listar(),
      agencias: this.listarAgencias().pipe(catchError(() => of([] as Agencia[])))
    }).pipe(
      map((d) => {
        const sesion = this.authService.getSesion();
        // El administrador (rol 2) solo ve su agencia y no puede crear superadministradores.
        if (sesion.rolId !== 2) {
          return { usuarios: d.usuarios, roles: ROLES, agencias: d.agencias };
        }
        const usuarios =
          sesion.agenciaId == null ? [] : d.usuarios.filter((u) => Number(u.agencia_id) === sesion.agenciaId);
        const agencias = sesion.agenciaId == null ? [] : d.agencias.filter((a) => a.id === sesion.agenciaId);
        return { usuarios, roles: ROLES.filter((r) => r.id === 4), agencias };
      })
    );
  }

  listar(): Observable<Usuario[]> {
    // Esta página es solo de clientes: los conductores tienen la suya y los administradores no van aquí.
    return this.http.get<Usuario[]>(this.apiUrl, { params: { rol_id: '4' } });
  }

  crear(datos: Partial<Usuario> & { token_correo?: string }): Observable<unknown> {
    return this.http.post(this.apiUrl, datos);
  }

  actualizar(id: number, datos: Partial<Usuario> & { token_correo?: string }): Observable<unknown> {
    return this.http.put(`${this.apiUrl}${id}/`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}${id}/`);
  }

  listarRoles(): Observable<Rol[]> {
    return of(ROLES);
  }

  listarAgencias(): Observable<Agencia[]> {
    return this.http.get<Agencia[]>(this.agenciaUrl);
  }
}