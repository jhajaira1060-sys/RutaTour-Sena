import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { claseEstadoViaje, etiquetaEstadoViaje, formatearDia, formatearPrecio } from '../../../shared/formato';
import { Paginador, TAMANO_PAGINA, paginar } from '../../../shared/paginador/paginador';
import { mensajeDeError } from '../../administradores-super/administradores-super.service';
import { AgenciaContexto } from '../agencia-contexto.service';
import { AgenciasSuperService, ReservaAgencia, ViajeAgencia } from '../agencias-super.service';

/** Pestaña "Viajes y reservas". Un servicio con HttpClient basta: no necesita store propio. */
@Component({
  selector: 'app-agencia-viajes',
  imports: [RouterLink, ConfirmarDialogo, EstadoVacio, Paginador],
  templateUrl: './agencia-viajes.html',
  styleUrl: '../agencias-super.css'
})
export class AgenciaViajes implements OnInit {
  private servicio = inject(AgenciasSuperService);
  private contexto = inject(AgenciaContexto);

  viajes = signal<ViajeAgencia[]>([]);
  reservas = signal<ReservaAgencia[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  errorAccion = signal('');
  paginaViajes = signal(1);
  paginaReservas = signal(1);
  viajePorEliminar = signal<ViajeAgencia | null>(null);
  reservaPorCancelar = signal<ReservaAgencia | null>(null);

  viajesDePagina = computed(() => paginar(this.viajes(), this.paginaViajes()));
  reservasDePagina = computed(() => paginar(this.reservas(), this.paginaReservas()));

  tamano = TAMANO_PAGINA;
  formatearPrecio = formatearPrecio;
  formatearDia = formatearDia;
  etiquetaEstadoViaje = etiquetaEstadoViaje;
  claseEstadoViaje = claseEstadoViaje;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const id = this.contexto.id();
    if (id == null) {
      return;
    }
    this.cargando.set(true);
    this.errorCarga.set('');
    forkJoin({ viajes: this.servicio.listarViajes(id), reservas: this.servicio.listarReservas(id) }).subscribe({
      next: ({ viajes, reservas }) => {
        this.viajes.set(viajes);
        this.reservas.set(reservas);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(mensajeDeError(err, 'No fue posible cargar los viajes y las reservas.'));
        this.cargando.set(false);
      }
    });
  }

  sePuedeEliminar(viaje: ViajeAgencia): boolean {
    return viaje.estado === 'PROGRAMADO';
  }

  sePuedeCancelar(reserva: ReservaAgencia): boolean {
    return reserva.estado !== 'cancelada' && reserva.estado !== 'vencida';
  }

  eliminarViaje(): void {
    const viaje = this.viajePorEliminar();
    this.viajePorEliminar.set(null);
    if (viaje) {
      this.ejecutar(this.servicio.eliminarViaje(viaje.id), 'No se pudo eliminar el viaje.');
    }
  }

  cancelarReserva(): void {
    const reserva = this.reservaPorCancelar();
    this.reservaPorCancelar.set(null);
    if (reserva) {
      this.ejecutar(this.servicio.cancelarReserva(reserva.id), 'No se pudo cancelar la reserva.');
    }
  }

  private ejecutar(peticion: ReturnType<AgenciasSuperService['eliminarViaje']>, respaldo: string): void {
    this.errorAccion.set('');
    peticion.subscribe({
      next: () => this.cargar(),
      error: (err) => this.errorAccion.set(mensajeDeError(err, respaldo))
    });
  }
}
