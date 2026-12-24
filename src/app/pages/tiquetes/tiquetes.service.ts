import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { Pago, ReservaBasica } from './tiquetes.modelos';

export interface DatosTiquetes {
  pagos: Pago[];
  reservas: ReservaBasica[];
}

@Injectable({ providedIn: 'root' })
export class TiquetesService {
  private http = inject(HttpClient);
  private contexto = inject(AgenciaContexto);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: sin paginación, búsqueda ni filtro por estado en el servidor (se filtra en el navegador) | endpoint o campo sugerido: /pago/?estado=&search=&page= | módulo: Tiquetes
  // La agencia ya la filtra el backend: el administrador solo recibe los pagos de su agencia.
  cargarTodo(): Observable<DatosTiquetes> {
    const params = this.contexto.params();
    return forkJoin({
      pagos: this.http.get<Pago[]>(`${this.api}/pago/`, { params }),
      reservas: this.http.get<ReservaBasica[]>(`${this.api}/reserva/`, { params }).pipe(catchError(() => of([] as ReservaBasica[])))
    });
  }

  /** Aprueba o rechaza un pago (solo la agencia puede; el backend lo valida). */
  cambiarEstado(id: number, estado: string, motivo: string): Observable<unknown> {
    return this.http.put(`${this.api}/pago/${id}/`, { estado, motivo_rechazo: motivo });
  }
}
