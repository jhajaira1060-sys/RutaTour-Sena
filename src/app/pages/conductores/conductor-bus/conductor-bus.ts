import { Component, ChangeDetectorRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../../../api';
import { Asignacion, BusBasico, Conductor } from '../conductores.modelos';

/** Ventana para asignar (o cambiar) el bus de un conductor. El conductor hereda los viajes del bus. */
@Component({
  selector: 'app-conductor-bus',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './conductor-bus.html'
})
export class ConductorBus implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) conductor!: Conductor;
  @Input() buses: BusBasico[] = [];
  @Input() asignaciones: Asignacion[] = [];
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  busSeleccionado: number | null = null;
  guardando = false;
  error = '';

  ngOnInit(): void {
    this.busSeleccionado = this.asignaciones.find((a) => a.conductor_id === this.conductor.id)?.bus_id ?? null;
  }

  guardarBusConductor(): void {
    if (this.busSeleccionado == null || this.guardando) {
      this.error = 'Selecciona un bus.';
      return;
    }

    this.guardando = true;
    this.http.post(`${API_URL}/bus-conductor/`, {
      bus_id: this.busSeleccionado,
      conductor_id: this.conductor.id
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.guardado.emit();
      },
      error: (err) => {
        this.guardando = false;
        // 409: tiene un viaje en curso; 400: el bus es de otra agencia.
        this.error = err?.error?.message || 'No se pudo asignar el bus.';
        this.cdr.detectChanges();
      }
    });
  }
}
