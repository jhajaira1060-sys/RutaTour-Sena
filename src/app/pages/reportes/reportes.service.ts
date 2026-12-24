import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../api';
import { Novedad } from './reportes.modelos';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private http = inject(HttpClient);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: sin filtro por tipo ni por fecha en el servidor (se filtra en el navegador) | endpoint o campo sugerido: /novedad/?tipo=&desde=&hasta= | módulo: Reportes
  /**
   * La agencia la decide el backend: el administrador recibe solo las de su agencia y el superadmin
   * las de todas (RUT-86). Cada novedad ya trae paquete, placa, conductor y agencia.
   */
  cargarTodo(): Observable<Novedad[]> {
    return this.http.get<Novedad[]>(`${this.api}/novedad/`);
  }

  /** Marca la novedad como atendida (true) o la reabre (false). 403 si es de otra agencia. */
  marcarResuelta(id: number, resuelta: boolean): Observable<Novedad> {
    return this.http.put<Novedad>(`${this.api}/novedad/${id}/`, { resuelta });
  }
}
