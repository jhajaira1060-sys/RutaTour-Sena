import { Injectable, signal } from '@angular/core';
import { AgenciaSuper } from './agencias-super.service';

/**
 * Agencia que el superadministrador tiene abierta en /super/agencias-super/:agenciaId.
 * Las páginas de buses, conductores, paquetes, etc. se reutilizan tal cual: sus servicios
 * agregan estos params y el backend filtra. Fuera de esa pantalla está vacío, así que el
 * administrador no envía nada (y si lo enviara, el backend lo ignora).
 */
@Injectable({ providedIn: 'root' })
export class AgenciaContexto {
  readonly id = signal<number | null>(null);
  readonly agencia = signal<AgenciaSuper | null>(null);

  params(): Record<string, string> {
    const id = this.id();
    return id == null ? {} : { agencia_id: String(id) };
  }

  limpiar(): void {
    this.id.set(null);
    this.agencia.set(null);
  }
}
