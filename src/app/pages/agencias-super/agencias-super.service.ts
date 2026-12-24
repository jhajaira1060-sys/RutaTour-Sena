import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';

export interface AgenciaSuper {
  id: number;
  nombre: string;
  nit: string;
  direccion: string;
  telefono: string;
  correo: string;
  activo?: boolean;
  /** Cuenta donde los clientes transfieren; la app la muestra al subir el comprobante. */
  banco?: string;
  tipo_cuenta?: string;
  numero_cuenta?: string;
  titular?: string;
}

export interface ViajeAgencia {
  id: number;
  paquete: string;
  bus_id: number;
  placa: string;
  fecha: string;
  hora: string;
  estado: string;
}

export interface ReservaAgencia {
  id: number;
  codigo: string;
  cliente_nombre: string;
  paquete: string;
  viaje_fecha: string | null;
  placa: string | null;
  asientos: string;
  total: string;
  estado: string;
}

@Injectable({ providedIn: 'root' })
export class AgenciasSuperService {
  private readonly apiUrl = `${API_URL}/agencia/`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // BACKEND-PENDIENTE: sin paginación ni búsqueda en servidor (se filtra en el navegador) y el borrado falla sin explicación si la agencia tiene usuarios o paquetes | endpoint o campo sugerido: /agencia/?search=&page= y mensaje claro (409) al eliminar | módulo: Súper Admin
  listar(): Observable<AgenciaSuper[]> {
    return this.http.get<AgenciaSuper[]>(this.apiUrl, {
      headers: this.authService.jwtHeaders()
    });
  }

  obtener(id: number): Observable<AgenciaSuper> {
    return this.http.get<AgenciaSuper>(`${this.apiUrl}${id}/`, {
      headers: this.authService.jwtHeaders()
    });
  }

  listarViajes(agenciaId: number): Observable<ViajeAgencia[]> {
    return this.http.get<ViajeAgencia[]>(`${API_URL}/viaje/`, {
      headers: this.authService.jwtHeaders(),
      params: { agencia_id: String(agenciaId) }
    });
  }

  listarReservas(agenciaId: number): Observable<ReservaAgencia[]> {
    return this.http.get<ReservaAgencia[]>(`${API_URL}/reserva/`, {
      headers: this.authService.jwtHeaders(),
      params: { agencia_id: String(agenciaId) }
    });
  }

  eliminarViaje(id: number): Observable<unknown> {
    return this.http.delete(`${API_URL}/viaje/${id}/`, { headers: this.authService.jwtHeaders() });
  }

  /** El backend no borra la reserva: la marca como cancelada y libera sus sillas. */
  cancelarReserva(id: number): Observable<unknown> {
    return this.http.delete(`${API_URL}/reserva/${id}/`, { headers: this.authService.jwtHeaders() });
  }

  crear(datos: Partial<AgenciaSuper>): Observable<unknown> {
    return this.http.post(this.apiUrl, datos, {
      headers: this.authService.jwtHeaders()
    });
  }

  actualizar(id: number, datos: Partial<AgenciaSuper>): Observable<unknown> {
    return this.http.put(`${this.apiUrl}${id}/`, datos, {
      headers: this.authService.jwtHeaders()
    });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}${id}/`, {
      headers: this.authService.jwtHeaders()
    });
  }
}
