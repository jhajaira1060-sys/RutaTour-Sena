import { Component, OnInit, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs/operators';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { mediaUrl } from '../../../api';
import { alternarSuspensionConductor, cargarConductores, eliminarConductor } from '../../../store/conductores/conductores.actions';
import * as sel from '../../../store/conductores/conductores.selectors';
import { Conductor, Viaje, estaSuspendido, iniciales } from '../conductores.modelos';
import { ConductorForm } from '../conductor-form/conductor-form';
import { ConductorBus } from '../conductor-bus/conductor-bus';
import { etiquetaEstadoViaje, formatearDia } from '../../../shared/formato';

/** Página de detalle de un conductor: /admin/conductores/:id */
@Component({
  selector: 'app-conductor-detalle',
  imports: [RouterLink, EstadoVacio, ConfirmarDialogo, ConductorForm, ConductorBus],
  templateUrl: './conductor-detalle.html',
  styleUrl: './conductor-detalle.css'
})
export class ConductorDetalle implements OnInit {
  formatearDia = formatearDia;
  etiquetaEstadoViaje = etiquetaEstadoViaje;

  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private id$ = this.route.paramMap.pipe(map((params) => Number(params.get('id'))));

  conductor = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectConductorPorId(id)))), { initialValue: null });

  todos = this.store.selectSignal(sel.selectConductores);
  cargando = this.store.selectSignal(sel.selectCargandoConductores);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaConductores);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionConductores);
  busDe = this.store.selectSignal(sel.selectBusPorConductor);
  pendientes = this.store.selectSignal(sel.selectViajesPendientesPorConductor);
  buses = this.store.selectSignal(sel.selectBusesConductores);
  asignaciones = this.store.selectSignal(sel.selectAsignaciones);

  formAbierto = false;
  busAbierto = false;
  confirmarEliminar = false;
  private eliminando = false;

  constructor() {
    // Cuando el conductor eliminado desaparece de la lista, volvemos a la cuadrícula.
    effect(() => {
      if (this.errorAccion()) {
        this.eliminando = false;
      }
      if (this.eliminando && !this.cargando() && !this.conductor()) {
        this.router.navigate(['..'], { relativeTo: this.route });
      }
    });
  }

  ngOnInit(): void {
    // Si se entra directo por la URL, el store todavía está vacío: se cargan los datos.
    if (!this.todos().length) {
      this.store.dispatch(cargarConductores());
    }
  }

  reintentar(): void {
    this.store.dispatch(cargarConductores());
  }

  iniciales(c: Conductor): string {
    return iniciales(c.nombre_completo);
  }

  suspendido(c: Conductor): boolean {
    return estaSuspendido(c);
  }

  /** URL del PDF de la licencia ('' si no tiene). Cloudinary la entrega absoluta; mediaUrl la deja igual. */
  urlLicencia(c: Conductor): string {
    return mediaUrl(c.licencia_pdf_url || '');
  }

  viajesDe(c: Conductor): Viaje[] {
    return this.pendientes()[c.id] ?? [];
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.busAbierto = false;
    this.store.dispatch(cargarConductores());
  }

  alternarSuspension(c: Conductor): void {
    this.store.dispatch(alternarSuspensionConductor({ conductor: c }));
  }

  eliminar(c: Conductor): void {
    this.confirmarEliminar = false;
    this.eliminando = true;
    this.store.dispatch(eliminarConductor({ conductor: c }));
  }
}
