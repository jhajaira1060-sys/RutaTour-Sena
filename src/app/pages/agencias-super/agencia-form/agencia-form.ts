import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoCelular, MENSAJE_CELULAR } from '../../../shared/campo-celular/campo-celular';
import { mensajeDeError } from '../../administradores-super/administradores-super.service';
import { AgenciaSuper, AgenciasSuperService } from '../agencias-super.service';

/** Ventana para crear o editar una agencia (misma lógica que tenía agencias-super.ts). */
@Component({
  selector: 'app-agencia-form',
  standalone: true,
  imports: [FormsModule, CampoCelular],
  templateUrl: './agencia-form.html'
})
export class AgenciaForm implements OnInit {
  readonly mensajeCelular = MENSAJE_CELULAR;

  private servicio = inject(AgenciasSuperService);
  private cdr = inject(ChangeDetectorRef);

  /** Agencia a editar; null = agencia nueva. */
  @Input() agencia: AgenciaSuper | null = null;
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formAgencia: Partial<AgenciaSuper> = {};
  guardando = false;
  errorModal = '';

  ngOnInit(): void {
    this.formAgencia = this.agencia
      ? { ...this.agencia }
      : { nombre: '', nit: '', direccion: '', telefono: '', correo: '', banco: '', tipo_cuenta: '', numero_cuenta: '', titular: '' };
  }

  guardarAgencia(): void {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.errorModal = '';

    const peticion = this.agencia
      ? this.servicio.actualizar(this.agencia.id, this.formAgencia)
      : this.servicio.crear(this.formAgencia);

    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        this.errorModal = mensajeDeError(
          err,
          this.agencia ? 'No se pudo actualizar la agencia.' : 'No se pudo crear la agencia.'
        );
      }
    });
  }
}
