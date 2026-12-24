import { Component, ChangeDetectorRef, Input, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../../../api';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { Bus, PaqueteBasico, Viaje } from '../buses.modelos';

import { etiquetaEstadoViaje, formatearDia } from '../../../shared/formato';

/**
 * Viajes (salidas) programados de un bus. El conductor del bus los ve en la app móvil.
 * El paquete SIEMPRE se elige de los que ya existen en la agencia (aquí nunca se crea uno).
 */
@Component({
  selector: 'app-bus-viajes',
  standalone: true,
  imports: [FormsModule, ConfirmarDialogo],
  templateUrl: './bus-viajes.html',
  styleUrl: './bus-viajes.css'
})
export class BusViajes implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  formatearDia = formatearDia;
  etiquetaEstadoViaje = etiquetaEstadoViaje;

  @Input({ required: true }) bus!: Bus;
  @Input() paquetes: PaqueteBasico[] = [];

  viajes: Viaje[] = [];
  cargando = true;
  guardando = false;
  error = '';
  viajeAEliminar: Viaje | null = null;
  formViaje: { paquete_id: number | null; fecha: string; hora: string } = { paquete_id: null, fecha: '', hora: '' };
  /** Fecha mínima del calendario (hoy, en la hora local del navegador). */
  readonly hoy = this.fechaLocal(new Date());

  private viajeUrl = `${API_URL}/viaje/`;

  ngOnInit(): void {
    this.traerViajes();
  }

  /** Solo paquetes ACTIVOS de la misma agencia del bus (el backend valida la agencia). */
  get paquetesDelBus(): PaqueteBasico[] {
    return this.paquetes.filter((p) =>
      Number(p.agencia_id) === Number(this.bus.agencia_id)
      && String(p.estado || 'activo').toLowerCase() === 'activo'
    );
  }

  /** Un bus inactivo o en mantenimiento no se programa (el backend responde 400). */
  get busActivo(): boolean {
    return String(this.bus.estado || '').toLowerCase() === 'activo';
  }

  traerViajes(): void {
    this.http.get<Viaje[]>(`${this.viajeUrl}?bus_id=${this.bus.id}`).subscribe({
      next: (respuesta) => {
        this.viajes = respuesta || [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.message || 'No se pudieron cargar los viajes.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  guardarViaje(): void {
    if (this.guardando) {
      return;
    }
    if (!this.formViaje.paquete_id || !this.formViaje.fecha || !this.formViaje.hora) {
      this.error = 'Elige paquete, fecha y hora.';
      return;
    }
    this.guardando = true;
    this.error = '';
    this.http.post<Viaje>(this.viajeUrl, { ...this.formViaje, bus_id: this.bus.id }).subscribe({
      next: () => {
        this.guardando = false;
        this.formViaje = { paquete_id: null, fecha: '', hora: '' };
        this.traerViajes();
      },
      error: (err) => {
        this.guardando = false;
        this.error = this.mensajeError(err);
        this.cdr.detectChanges();
      }
    });
  }

  eliminarViaje(): void {
    const viaje = this.viajeAEliminar;
    this.viajeAEliminar = null;
    if (!viaje) {
      return;
    }
    this.http.delete(`${this.viajeUrl}${viaje.id}/`).subscribe({
      next: () => this.traerViajes(),
      error: (err) => {
        this.error = err?.error?.message || 'No se pudo eliminar el viaje.';
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * 409 (paso 1B): el bus ya tiene un viaje ese día; el backend envía ese viaje en err.error.viaje.
   * 400: bus no activo, fecha u hora inválidas, bus y paquete de agencias distintas (mensaje del backend).
   */
  private mensajeError(err: any): string {
    if (err?.status === 409) {
      const otro: Viaje | undefined = err?.error?.viaje;
      if (otro) {
        return `Este bus ya tiene un viaje el ${otro.fecha} a las ${otro.hora} (${otro.paquete}). `
          + 'Un bus solo puede hacer un viaje por día: elige otra fecha u otro bus.';
      }
      return err?.error?.message || 'Este bus ya tiene un viaje ese día. Un bus solo puede hacer un viaje por día.';
    }
    return err?.error?.message || 'No se pudo programar el viaje.';
  }

  private fechaLocal(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
