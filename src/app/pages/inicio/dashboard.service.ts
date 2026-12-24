import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';
import { formatearPrecio } from '../../shared/formato';

export interface StatCard {
  label: string;
  value: string;
}

export interface WeeklySale {
  day: string;
  value: number;
  date?: string;
}

export interface ActivityItem {
  title: string;
  subtitle: string;
}

interface Pago {
  precio: number | string;
  fecha_pago: string;
  referencia: string;
  estado: string;
}

interface PaqueteResumen {
  nombre: string;
  estado: string;
}

interface UsuarioResumen {
  nombre_completo: string;
  correo: string;
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly apiUrl = API_URL;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  /**
   * Nombre para el saludo "Hola, ...":
   * - Administrador (rol 2): el nombre de su agencia ('' si no se pudo traer -> solo "Hola").
   * - Superadministrador (rol 1): "Superadministrador".
   * - Otros: el nombre del usuario, como antes.
   */
  getUserName(): Observable<{ userName: string }> {
    const { rolId } = this.authService.getSesion();
    if (rolId === 2) {
      return this.authService.getNombreAgencia().pipe(map((nombre) => ({ userName: nombre })));
    }
    if (rolId === 1) {
      return of({ userName: 'Superadministrador' });
    }
    return this.authService.getCurrentUser().pipe(map((user) => ({ userName: user.name })));
  }

  // BACKEND (pendiente): estos totales se calculan contando las listas completas de
  // /usuario/, /paquete/, /bus/ y /hospedaje/. Para que sean correctos:
  //  1. Cada endpoint debe filtrar por la agencia del admin autenticado (sacada del token
  //     en el backend, nunca de un parámetro que mande Angular).
  //  2. Si algún endpoint usa paginación DRF (respuesta { count, results }), `lista()` lo
  //     toma como vacío y mostraría 0. Lo ideal es un endpoint de resumen (ej. /dashboard/resumen/)
  //     que devuelva los conteos con Count() ya filtrados por agencia.
  getStats(): Observable<StatCard[]> {
    return forkJoin({
      usuarios: this.lista<UsuarioResumen>('/usuario/'),
      paquetes: this.lista<PaqueteResumen>('/paquete/'),
      buses: this.lista('/bus/'),
      hospedajes: this.lista('/hospedaje/'),
    }).pipe(
      map(({ usuarios, paquetes, buses, hospedajes }) => [
        { label: 'Usuarios', value: String(usuarios.length) },
        { label: 'Paquetes', value: String(paquetes.length) },
        { label: 'Buses', value: String(buses.length) },
        { label: 'Hospedajes', value: String(hospedajes.length) },
      ]),
    );
  }

  // /pago/ ya filtra por la agencia autenticada, como en TiquetesService.
  // Un fallo HTTP se propaga: no se representa una conexión fallida como ventas de $0.
  getWeeklySales(): Observable<WeeklySale[]> {
    return this.listaCompleta<Pago>(`${this.apiUrl}/pago/`).pipe(
      map((pagos) => agruparPagosRecientes(pagos)),
    );
  }

  // BACKEND (pendiente): toma los últimos registros invirtiendo la lista completa; depende de
  // que /paquete/ y /pago/ ya vengan filtrados por agencia y ordenados por fecha desde el backend.
  getRecentActivity(): Observable<ActivityItem[]> {
    return forkJoin({
      paquetes: this.lista<PaqueteResumen>('/paquete/'),
      pagos: this.lista<Pago>('/pago/'),
    }).pipe(
      map(({ paquetes, pagos }) => {
        const paquetesReales = [...paquetes]
          .reverse()
          .slice(0, 3)
          .map((paquete) => ({
            title: paquete.nombre,
            subtitle: paquete.estado,
          }));
        const pagosReales = [...pagos]
          .reverse()
          .slice(0, 3)
          .map((pago) => ({
            title: pago.referencia,
            subtitle: [pago.estado, pago.precio != null ? formatearPrecio(pago.precio) : '']
              .filter((parte) => parte !== '')
              .join(' · '),
          }));

        return [...paquetesReales, ...pagosReales];
      }),
    );
  }

  /** Consume todas las páginas para que una serie nunca refleje solo la primera página. */
  private listaCompleta<T>(url: string, visitadas = new Set<string>()): Observable<T[]> {
    const actual = new URL(url, `${this.apiUrl}/`).href;
    if (!actual.startsWith(`${this.apiUrl}/`) || visitadas.has(actual)) {
      throw new Error('Paginación de pagos inválida.');
    }
    visitadas.add(actual);
    return this.http.get<T[] | { results: T[]; next?: string | null }>(actual).pipe(
      switchMap((respuesta) => {
        if (Array.isArray(respuesta)) return of(respuesta);
        if (!respuesta || !Array.isArray(respuesta.results)) {
          throw new Error('Respuesta de pagos inválida.');
        }
        return respuesta.next
          ? this.listaCompleta<T>(new URL(respuesta.next, actual).href, visitadas).pipe(
              map((siguiente) => [...respuesta.results, ...siguiente]),
            )
          : of(respuesta.results);
      }),
    );
  }

  // OJO: si la petición falla (error 500, 401, sin red) se devuelve [] y el dashboard muestra 0,
  // confundiendo un error con un valor real. Cuando el backend esté listo, conviene dejar pasar
  // el error para que inicio.ts muestre el mensaje de "no se pudo cargar".
  private lista<T>(ruta: string): Observable<T[]> {
    return this.http.get<T[]>(`${this.apiUrl}${ruta}`).pipe(
      map((respuesta) => (Array.isArray(respuesta) ? respuesta : [])),
      catchError(() => of([])),
    );
  }
}

/** Días calendario en Colombia, en orden cronológico, incluyendo los días sin pagos. */
export function agruparPagosRecientes(pagos: readonly Pago[], hoy = new Date()): WeeklySale[] {
  const fechaColombia = (fecha: Date) =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(fecha);
  const fechaHoy = fechaColombia(hoy);
  const ultimo = new Date(`${fechaHoy}T12:00:00Z`);
  const totales: WeeklySale[] = Array.from({ length: 7 }, (_, index) => {
    const fecha = new Date(ultimo);
    fecha.setUTCDate(fecha.getUTCDate() - (6 - index));
    return {
      date: fechaColombia(fecha),
      day: new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        day: 'numeric',
        month: 'short',
      }).format(fecha),
      value: 0,
    };
  });
  for (const pago of pagos) {
    if (String(pago.estado).trim().toLowerCase() !== 'aprobado') continue;
    const texto = String(pago.fecha_pago || '');
    let fecha: string;
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
      fecha = texto;
    } else {
      // Los timestamps con zona se convierten a Colombia; los de fecha local conservan su día.
      if (!/^\d{4}-\d{2}-\d{2}T/.test(texto)) continue;
      const timestamp = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto) ? texto : `${texto}-05:00`);
      if (!Number.isFinite(timestamp.getTime())) continue;
      fecha = fechaColombia(timestamp);
    }
    const dia = totales.find((item) => item.date === fecha);
    const precio = Number(pago.precio);
    if (dia && Number.isFinite(precio) && precio > 0) dia.value += precio;
  }
  return totales;
}
