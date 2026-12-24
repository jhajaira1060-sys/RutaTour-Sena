import { Component, Input, OnChanges, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { cancelarReserva, cargarSalidas, elegirSalida } from '../../../store/pasajeros/pasajeros.actions';
import * as sel from '../../../store/pasajeros/pasajeros.selectors';
import { ETIQUETA_ABORDAJE, ETIQUETA_SALIDA, Pasajero, Salida } from '../paquetes.modelos';

/**
 * Lista de pasajeros con pago aprobado de una salida del paquete (RUT-52, HU-W-29).
 * Va dentro del detalle del paquete; la agencia también cancela reservas desde aquí.
 */
@Component({
  selector: 'app-paquete-pasajeros',
  imports: [EstadoVacio, ConfirmarDialogo],
  templateUrl: './paquete-pasajeros.html',
  styleUrl: './paquete-pasajeros.css'
})
export class PaquetePasajeros implements OnChanges {
  @Input({ required: true }) paqueteId!: number;

  private store = inject(Store);

  salidas = this.store.selectSignal(sel.selectSalidas);
  salida = this.store.selectSignal(sel.selectSalidaElegida);
  pasajeros = this.store.selectSignal(sel.selectPasajeros);
  cargandoSalidas = this.store.selectSignal(sel.selectCargandoSalidas);
  cargandoPasajeros = this.store.selectSignal(sel.selectCargandoPasajeros);
  cancelandoId = this.store.selectSignal(sel.selectCancelandoId);
  error = this.store.selectSignal(sel.selectErrorPasajeros);
  aviso = this.store.selectSignal(sel.selectAvisoPasajeros);

  /** Pasajero cuya reserva se va a cancelar (abre el diálogo de confirmación). */
  aCancelar: Pasajero | null = null;

  ngOnChanges(): void {
    if (this.paqueteId) {
      this.store.dispatch(cargarSalidas({ paqueteId: this.paqueteId }));
    }
  }

  elegir(valor: string): void {
    this.store.dispatch(elegirSalida({ paqueteId: this.paqueteId, viajeId: Number(valor) }));
  }

  recargar(): void {
    const salida = this.salida();
    if (salida) {
      this.elegir(String(salida.id));
    } else {
      this.store.dispatch(cargarSalidas({ paqueteId: this.paqueteId }));
    }
  }

  cancelar(): void {
    const pasajero = this.aCancelar;
    const salida = this.salida();
    this.aCancelar = null;
    if (pasajero && salida) {
      this.store.dispatch(cancelarReserva({ paqueteId: this.paqueteId, viajeId: salida.id, reservaId: pasajero.id }));
    }
  }

  /** En una salida ya terminada no tiene sentido cancelar. */
  puedeCancelar(salida: Salida | null): boolean {
    return !!salida && salida.estado !== 'COMPLETADO';
  }

  etiquetaSalida(salida: Salida): string {
    return `${salida.fecha} · ${salida.hora} · ${salida.placa} (${ETIQUETA_SALIDA[salida.estado] ?? salida.estado})`;
  }

  abordaje(pasajero: Pasajero): string {
    return ETIQUETA_ABORDAJE[pasajero.estado] ?? pasajero.estado;
  }
}
