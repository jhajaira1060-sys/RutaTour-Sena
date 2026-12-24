import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';

export interface StatCardSuper {
  label: string;
  value: string;
}

export interface WeeklySaleSuper {
  day: string;
  value: number;
}

export interface AgenciaResumenSuper {
  id: number;
  nombre: string;
  correo: string;
  activo: boolean;
  buses: number;
  conductores: number;
  paquetes: number;
  viajes_mes: number;
  reservas: number;
  ingresos_aprobados: string;
}

interface Agencia {
  id: number;
  nombre: string;
  correo: string;
}

interface Usuario {
  nombre_completo: string;
  correo: string;
  rol_id: number | null;
  agencia_id: number | null;
}

interface Bus {
  agencia_id: number;
}

interface Paquete {
  nombre: string;
  estado: string;
}

export interface Pago {
  precio: number | string;
  fecha_pago: string;
  referencia: string;
  estado: string;
}

function claveDia(fecha: Date): string {
  return `${fecha.getFullYear()}-${fecha.getMonth()}-${fecha.getDate()}`;
}

/**
 * Pagos aprobados de los últimos 7 días, del más antiguo a hoy. Un pago pendiente o rechazado no es
 * una venta. La fecha se lee en hora local: el backend la guarda en UTC y un pago de la noche en
 * Colombia ya es el día siguiente en UTC.
 */
export function ventasUltimos7Dias(pagos: Pago[], hoy: Date): WeeklySaleSuper[] {
  const nombres = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dias = Array.from({ length: 7 }, (_, indice) => {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (6 - indice));
    return { clave: claveDia(fecha), day: nombres[fecha.getDay()], value: 0 };
  });

  for (const pago of pagos.filter((item) => item.estado === 'aprobado')) {
    const dia = dias.find((item) => item.clave === claveDia(new Date(pago.fecha_pago)));
    if (dia) {
      dia.value += Number(pago.precio) || 0;
    }
  }

  return dias.map(({ day, value }) => ({ day, value }));
}

@Injectable({
  providedIn: 'root'
})
export class DashboardSuperService {
  private readonly apiUrl = API_URL;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getUserName(): Observable<{ userName: string }> {
    return this.authService.getCurrentUser().pipe(
      map((user) => ({ userName: user.name }))
    );
  }

  getInicioStats(): Observable<StatCardSuper[]> {
    return forkJoin({
      agencias: this.lista<Agencia>('/agencia/'),
      usuarios: this.lista<Usuario>('/usuario/'),
      buses: this.lista<Bus>('/bus/'),
      paquetes: this.lista<Paquete>('/paquete/')
    }).pipe(
      map(({ agencias, usuarios, buses, paquetes }) => [
        { label: 'Agencias', value: String(agencias.length) },
        { label: 'Administradores', value: String(usuarios.filter((u) => Number(u.rol_id) === 2).length) },
        { label: 'Buses', value: String(buses.length) },
        { label: 'Paquetes', value: String(paquetes.length) }
      ])
    );
  }

  getDashboardStats(): Observable<StatCardSuper[]> {
    return forkJoin({
      usuarios: this.lista<Usuario>('/usuario/'),
      pagos: this.lista<Pago>('/pago/')
    }).pipe(
      map(({ usuarios, pagos }) => [
        { label: 'Usuarios', value: String(usuarios.length) },
        { label: 'Conductores', value: String(usuarios.filter((u) => Number(u.rol_id) === 3).length) },
        { label: 'Viajeros', value: String(usuarios.filter((u) => Number(u.rol_id) === 4).length) },
        { label: 'Pagos', value: String(pagos.length) }
      ])
    );
  }

  getWeeklySales(): Observable<WeeklySaleSuper[]> {
    return this.lista<Pago>('/pago/').pipe(map((pagos) => ventasUltimos7Dias(pagos, new Date())));
  }

  /** Una fila por agencia. Sin catchError: la pantalla debe avisar si falla, no mostrar ceros. */
  getAgenciasResumen(): Observable<AgenciaResumenSuper[]> {
    return this.http.get<AgenciaResumenSuper[]>(`${this.apiUrl}/dashboard/agencias/`, {
      headers: this.authService.jwtHeaders()
    });
  }

  private lista<T>(ruta: string): Observable<T[]> {
    return this.http.get<T[]>(`${this.apiUrl}${ruta}`, {
      headers: this.authService.jwtHeaders()
    }).pipe(
      map((respuesta) => (Array.isArray(respuesta) ? respuesta : [])),
      catchError(() => of([]))
    );
  }
}
