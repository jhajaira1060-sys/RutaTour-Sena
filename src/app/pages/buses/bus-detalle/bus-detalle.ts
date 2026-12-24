import { Component, OnInit, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs/operators';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { cargarBuses, eliminarBus } from '../../../store/buses/buses.actions';
import * as sel from '../../../store/buses/buses.selectors';
import { Bus } from '../buses.modelos';
import { BusForm } from '../bus-form/bus-form';
import { BusViajes } from '../bus-viajes/bus-viajes';
import { formatearDia } from '../../../shared/formato';

/** Página de detalle de un bus: /admin/buses/:id */
@Component({
  selector: 'app-bus-detalle',
  imports: [RouterLink, EstadoVacio, ConfirmarDialogo, BusForm, BusViajes],
  templateUrl: './bus-detalle.html',
  styleUrl: './bus-detalle.css'
})
export class BusDetalle implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private id$ = this.route.paramMap.pipe(map((params) => Number(params.get('id'))));

  bus = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectBusPorId(id)))), { initialValue: null });

  todos = this.store.selectSignal(sel.selectBuses);
  cargando = this.store.selectSignal(sel.selectCargandoBuses);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaBuses);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionBuses);
  nombresTipo = this.store.selectSignal(sel.selectNombresTipo);
  agencias = this.store.selectSignal(sel.selectAgenciasBuses);
  tiposBus = this.store.selectSignal(sel.selectTiposBus);
  paquetes = this.store.selectSignal(sel.selectPaquetesBuses);

  formatearDia = formatearDia;

  formAbierto = false;
  confirmarEliminar = false;
  private eliminando = false;

  constructor() {
    // Cuando el bus eliminado desaparece de la lista, volvemos a la cuadrícula.
    effect(() => {
      if (this.errorAccion()) {
        this.eliminando = false;
      }
      if (this.eliminando && !this.cargando() && !this.bus()) {
        this.router.navigate(['..'], { relativeTo: this.route });
      }
    });
  }

  ngOnInit(): void {
    // Si se entra directo por la URL, el store todavía está vacío: se cargan los datos.
    if (!this.todos().length) {
      this.store.dispatch(cargarBuses());
    }
  }

  reintentar(): void {
    this.store.dispatch(cargarBuses());
  }

  nombreAgencia(bus: Bus): string {
    const agencia = this.agencias().find((item) => item.id === Number(bus.agencia_id));
    return agencia ? agencia.nombre : 'Sin agencia';
  }

  capacidadBus(bus: Bus): number | null {
    const tipo = this.tiposBus().find((item) => Number(item.id) === Number(bus.tipo_bus_id));
    return tipo?.capacidad ?? null;
  }

  esActivo(bus: Bus): boolean {
    return String(bus.estado).toLowerCase() === 'activo';
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarBuses());
  }

  eliminar(bus: Bus): void {
    this.confirmarEliminar = false;
    this.eliminando = true;
    this.store.dispatch(eliminarBus({ bus }));
  }
}
