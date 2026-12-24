import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { Agencia, Destino, ImagenDestino, Paquete, PaqueteDestino, Pasajero, Ruta, Salida } from './paquetes.modelos';

/** Todo lo que necesita la pantalla de paquetes, ya filtrado por la agencia del administrador. */
export interface DatosPaquetes {
  paquetes: Paquete[];
  destinos: Destino[];
  agencias: Agencia[];
  relaciones: PaqueteDestino[];
  rutas: Ruta[];
  /** True si /itinerario/ falló: la pantalla avisa en lugar de mostrar un paquete sin paradas. */
  errorRutas: boolean;
  imagenes: ImagenDestino[];
}

@Injectable({ providedIn: 'root' })
export class PaquetesService {
  private readonly api = API_URL;

  constructor(private http: HttpClient, private authService: AuthService, private contexto: AgenciaContexto) {}

  // BACKEND-PENDIENTE: /destino/ no devuelve imagen; hoy la foto del destino se busca cruzando /imagen/ por destino_id | endpoint o campo sugerido: campo "imagen" (o "imagen_principal") dentro de /destino/ | módulo: Paquetes
  // BACKEND-PENDIENTE: el listado carga 6 endpoints y filtra en el navegador (sin paginación ni búsqueda en servidor) | endpoint o campo sugerido: /paquete/?search=&page= y conteo de destinos en la respuesta del paquete | módulo: Paquetes
  cargarTodo(): Observable<DatosPaquetes> {
    const params = this.contexto.params();
    return forkJoin({
      paquetes: this.http.get<Paquete[]>(`${this.api}/paquete/`, { params }),
      destinos: this.http.get<Destino[]>(`${this.api}/destino/`).pipe(catchError(() => of([] as Destino[]))),
      agencias: this.http.get<Agencia[]>(`${this.api}/agencia/`).pipe(catchError(() => of([] as Agencia[]))),
      relaciones: this.http.get<PaqueteDestino[]>(`${this.api}/paquetedestino/`, { params }).pipe(catchError(() => of([] as PaqueteDestino[]))),
      rutas: this.http.get<Ruta[]>(`${this.api}/itinerario/`, { params }).pipe(catchError(() => of(null))),
      imagenes: this.http.get<ImagenDestino[]>(`${this.api}/imagen/`).pipe(catchError(() => of([] as ImagenDestino[])))
    }).pipe(
      map((datos) => {
        const paquetes = this.filtrarPorAgencia(datos.paquetes || []);
        return {
          paquetes,
          destinos: this.mezclarDestinos(datos.destinos || [], paquetes),
          agencias: this.filtrarAgencias(datos.agencias || []),
          relaciones: this.relacionesDesdePaquetes(paquetes, datos.relaciones || []),
          rutas: datos.rutas || [],
          errorRutas: datos.rutas === null,
          imagenes: datos.imagenes || []
        };
      })
    );
  }

  // BACKEND-PENDIENTE: 'suspendido' no está en los estados que ofrece el formulario (activo, inactivo, borrador) y se guarda como texto libre | endpoint o campo sugerido: lista de estados válidos de paquete (choices) en el modelo Paquete | módulo: Paquetes
  cambiarEstado(paquete: Paquete, estado: string): Observable<unknown> {
    // No reenviar imagen/destinos: un PUT con la URL de la portada la borra.
    return this.http.put(`${this.api}/paquete/${paquete.id}/`, {
      nombre: paquete.nombre,
      agencia_id: paquete.agencia_id,
      descripcion: paquete.descripcion,
      precio: paquete.precio,
      estado,
      duracion_estimada: paquete.duracion_estimada,
      fecha_creacion: paquete.fecha_creacion
    });
  }

  eliminar(paqueteId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/paquete/${paqueteId}/`);
  }

  /** Salidas (viajes) del paquete. El backend solo devuelve las de la agencia de quien consulta. */
  salidas(paqueteId: number): Observable<Salida[]> {
    return this.http.get<Salida[]>(`${this.api}/viaje/`, { params: { paquete_id: paqueteId } });
  }

  /**
   * Pasajeros con pago aprobado de una salida (RUT-52). Las reservas canceladas o vencidas nunca vienen.
   * Si el paquete es de otra agencia el backend responde 403: el aislamiento no depende del navegador.
   */
  pasajeros(paqueteId: number, viajeId: number): Observable<Pasajero[]> {
    return this.http.get<Pasajero[]>(`${this.api}/paquete/${paqueteId}/pasajeros/`, {
      params: { viaje_id: viajeId, pago: 'aprobado' }
    });
  }

  /** Cancela la reserva: queda "cancelada", libera sus sillas y sale de la lista. Solo la agencia (403 si no). */
  cancelarReserva(reservaId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/reserva/${reservaId}/`);
  }

  /** Si el paquete trae sus destinos anidados, se suman a la lista de destinos. */
  private mezclarDestinos(lista: Destino[], paquetes: Paquete[]): Destino[] {
    const porId = new Map<number, Destino>();
    lista.forEach((destino) => porId.set(destino.id, destino));
    paquetes.forEach((paquete) => {
      (paquete.destinos || []).forEach((destino) => {
        if (destino?.id) {
          porId.set(destino.id, { ...porId.get(destino.id), ...destino });
        }
      });
    });
    return Array.from(porId.values());
  }

  /** Si /paquetedestino/ viene vacío, las relaciones se sacan de los destinos anidados (id 0 = no existe como fila). */
  private relacionesDesdePaquetes(paquetes: Paquete[], relaciones: PaqueteDestino[]): PaqueteDestino[] {
    if (relaciones.length) {
      return relaciones;
    }
    const derivadas: PaqueteDestino[] = [];
    paquetes.forEach((paquete) => {
      (paquete.destinos || []).forEach((destino) => {
        if (destino?.id) {
          derivadas.push({ id: 0, paquete_id: paquete.id, destino_id: destino.id });
        }
      });
    });
    return derivadas;
  }

  // El administrador (rol 2) solo ve los datos de su agencia; el backend sigue siendo quien valida.
  private filtrarPorAgencia(lista: Paquete[]): Paquete[] {
    const sesion = this.authService.getSesion();
    if (sesion.rolId !== 2) {
      return lista;
    }
    if (sesion.agenciaId == null) {
      return [];
    }
    return lista.filter((paquete) => Number(paquete.agencia_id) === sesion.agenciaId);
  }

  private filtrarAgencias(lista: Agencia[]): Agencia[] {
    const sesion = this.authService.getSesion();
    if (sesion.rolId !== 2 || sesion.agenciaId == null) {
      return lista;
    }
    return lista.filter((agencia) => agencia.id === sesion.agenciaId);
  }
}
