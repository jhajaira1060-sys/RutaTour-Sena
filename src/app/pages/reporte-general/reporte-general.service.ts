import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../api';
import { ReporteGeneral } from './reporte-general.modelos';

@Injectable({ providedIn: 'root' })
export class ReporteGeneralService {
  private http = inject(HttpClient);

  /**
   * Reporte del rango (ambos días incluidos). El backend decide las agencias: el superadmin recibe todas
   * y el administrador solo la suya, aunque se envíe otra. Los totales los suma el servidor.
   */
  cargar(desde: string, hasta: string): Observable<ReporteGeneral> {
    return this.http.get<ReporteGeneral>(`${API_URL}/dashboard/reporte/`, { params: { desde, hasta } });
  }
}
