import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { mediaUrl } from '../../../api';
import { formatearFecha, formatearPrecio } from '../../../shared/formato';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { cambiarEstadoPago } from '../../../store/tiquetes/tiquetes.actions';
import { selectErrorAccionTiquetes, selectGuardandoTiquete } from '../../../store/tiquetes/tiquetes.selectors';
import { Tiquete } from '../tiquetes.modelos';

/** Ventana con el detalle de un pago: comprobante y botones para aprobar o rechazar. */
@Component({
  selector: 'app-tiquete-detalle',
  standalone: true,
  imports: [FormsModule, ConfirmarDialogo],
  templateUrl: './tiquete-detalle.html',
  styleUrl: './tiquete-detalle.css'
})
export class TiqueteDetalle {
  private store = inject(Store);

  @Input({ required: true }) tiquete!: Tiquete;
  @Output() cerrar = new EventEmitter<void>();

  guardando = this.store.selectSignal(selectGuardandoTiquete);
  /** Mensaje del backend al aprobar o rechazar (ej. 409): va aquí porque la ventana tapa la página. */
  error = this.store.selectSignal(selectErrorAccionTiquetes);

  confirmarAprobar = false;
  rechazando = false;
  motivo = '';
  comprobanteRoto = false;

  formatearFecha = formatearFecha;
  formatearPrecio = formatearPrecio;

  /** Fecha y hora local (Colombia) de un valor del backend, ej. "28 oct 2026, 10:15 a. m.". */
  formatearFechaHora(valor: string | null | undefined): string {
    if (!valor) {
      return '';
    }
    const fecha = new Date(valor);
    return isNaN(fecha.getTime())
      ? String(valor)
      : fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' });
  }

  get comprobante(): string {
    return mediaUrl(this.tiquete.pago.comprobante);
  }

  aprobar(): void {
    this.confirmarAprobar = false;
    this.store.dispatch(cambiarEstadoPago({ id: this.tiquete.pago.id, estado: 'aprobado', motivo: '' }));
  }

  rechazar(): void {
    const motivo = this.motivo.trim();
    if (!motivo) {
      return;
    }
    this.store.dispatch(cambiarEstadoPago({ id: this.tiquete.pago.id, estado: 'rechazado', motivo }));
    this.rechazando = false;
    this.motivo = '';
  }
}
