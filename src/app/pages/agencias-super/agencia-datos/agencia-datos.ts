import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { mensajeDeError } from '../../administradores-super/administradores-super.service';
import { AgenciaContexto } from '../agencia-contexto.service';
import { AgenciaForm } from '../agencia-form/agencia-form';
import { AgenciasSuperService } from '../agencias-super.service';

/** Pestaña "Datos": ver y editar la agencia, activarla o desactivarla y eliminarla. */
@Component({
  selector: 'app-agencia-datos',
  imports: [ConfirmarDialogo, AgenciaForm],
  templateUrl: './agencia-datos.html',
  styleUrls: ['../../buses/bus-detalle/bus-detalle.css', '../agencias-super.css']
})
export class AgenciaDatos {
  private servicio = inject(AgenciasSuperService);
  private router = inject(Router);
  contexto = inject(AgenciaContexto);

  formAbierto = signal(false);
  confirmarEstado = signal(false);
  confirmarEliminar = signal(false);
  trabajando = signal(false);
  error = signal('');

  get estaActiva(): boolean {
    return this.contexto.agencia()?.activo !== false;
  }

  alGuardar(): void {
    this.formAbierto.set(false);
    this.recargar();
  }

  cambiarEstado(): void {
    const id = this.contexto.id();
    this.confirmarEstado.set(false);
    if (id == null) {
      return;
    }
    this.trabajando.set(true);
    this.error.set('');
    this.servicio.actualizar(id, { activo: !this.estaActiva }).subscribe({
      next: () => {
        this.trabajando.set(false);
        this.recargar();
      },
      error: (err) => {
        this.trabajando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudo cambiar el estado de la agencia.'));
      }
    });
  }

  eliminar(): void {
    const id = this.contexto.id();
    this.confirmarEliminar.set(false);
    if (id == null) {
      return;
    }
    this.trabajando.set(true);
    this.error.set('');
    this.servicio.eliminar(id).subscribe({
      next: () => this.router.navigate(['/super/agencias-super']),
      error: (err) => {
        this.trabajando.set(false);
        // 409: la agencia tiene datos. El backend explica cuáles y no borra nada.
        this.error.set(mensajeDeError(err, 'No se pudo eliminar la agencia.'));
      }
    });
  }

  private recargar(): void {
    const id = this.contexto.id();
    if (id == null) {
      return;
    }
    this.servicio.obtener(id).subscribe({
      next: (agencia) => this.contexto.agencia.set(agencia),
      error: (err) => this.error.set(mensajeDeError(err, 'No se pudieron recargar los datos de la agencia.'))
    });
  }
}
