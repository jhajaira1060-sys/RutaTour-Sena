import { VerificarCorreo, correoPorVerificar } from '../../../shared/verificar-correo/verificar-correo';
import { CampoFoto, FotosService } from '../../../shared/foto/foto';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoCelular, MENSAJE_CELULAR, esCelular } from '../../../shared/campo-celular/campo-celular';
import {
  AdministradorSuper,
  AdministradoresSuperService,
  AgenciaOpcionSuper,
  ROL_ADMIN_ID,
  mensajeDeError,
  respuestaInvalida
} from '../administradores-super.service';

/** Ventana para crear o editar un administrador (misma lógica que tenía administradores-super.ts). */
@Component({
  selector: 'app-admin-form',
  standalone: true,
  imports: [VerificarCorreo, CampoFoto, FormsModule, CampoCelular],
  templateUrl: './admin-form.html'
})
export class AdminForm implements OnInit {
  readonly mensajeCelular = MENSAJE_CELULAR;
  /** A4: token del backend que prueba que el correo nuevo es de esa persona. */
  tokenCorreo: string | null = null;

  /** Al crear siempre; al editar solo si cambió el correo. */
  get debeVerificarCorreo(): boolean {
    return correoPorVerificar(String(this.formAdmin.correo || ''), this.admin?.correo);
  }

  private fotos = inject(FotosService);
  /** Foto elegida (opcional); se sube con PUT /usuario/<id>/ después de guardar los datos. */
  foto: File | null = null;

  private servicio = inject(AdministradoresSuperService);
  private cdr = inject(ChangeDetectorRef);

  /** Administrador a editar; null = administrador nuevo. */
  @Input() admin: AdministradorSuper | null = null;
  @Input() agencias: AgenciaOpcionSuper[] = [];
  /** Agencia preseleccionada al crear (viene del filtro ?agencia=). */
  @Input() agenciaInicial: number | null = null;
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formAdmin: Partial<AdministradorSuper> = {};
  guardando = false;
  errorModal = '';

  ngOnInit(): void {
    this.formAdmin = this.admin
      ? { ...this.admin, rol_id: ROL_ADMIN_ID, contrasena: '' }
      : {
          nombre_completo: '',
          agencia_id: this.agenciaInicial,
          rol_id: ROL_ADMIN_ID,
          tipo_documento: '',
          numero_documento: '',
          correo: '',
          telefono: '',
          contrasena: ''
        };
  }

  guardarAdmin(): void {
    if (this.guardando) {
      return;
    }

    const nombre = String(this.formAdmin.nombre_completo || '').trim();
    const agenciaId = Number(this.formAdmin.agencia_id);
    const documento = String(this.formAdmin.numero_documento || '').trim();
    const correo = String(this.formAdmin.correo || '').trim();
    const telefono = String(this.formAdmin.telefono || '').trim();
    const contrasena = String(this.formAdmin.contrasena || '');

    if (!nombre || !agenciaId || !documento || !correo || !telefono) {
      this.errorModal = 'Completa nombre, agencia, documento, correo y teléfono.';
      return;
    }
    if (!esCelular(telefono)) {
      this.errorModal = MENSAJE_CELULAR;
      return;
    }
    if (!this.admin && contrasena.length < 8) {
      this.errorModal = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }
    if (this.debeVerificarCorreo && !this.tokenCorreo) {
      this.errorModal = 'Verifica el correo con el código que le enviamos antes de guardar.';
      return;
    }

    this.guardando = true;
    this.errorModal = '';

    const datos: Partial<AdministradorSuper> = {
      nombre_completo: nombre,
      agencia_id: agenciaId,
      rol_id: ROL_ADMIN_ID,
      tipo_documento: this.formAdmin.tipo_documento || 'CC',
      numero_documento: documento,
      correo,
      telefono
    };
    if (!this.admin || contrasena) {
      datos.contrasena = contrasena;
    }
    if (this.tokenCorreo) {
      datos.token_correo = this.tokenCorreo;
    }

    const respaldo = this.admin ? 'No se pudo actualizar el administrador.' : 'No se pudo crear el administrador.';
    const peticion = this.admin
      ? this.servicio.actualizar(this.admin.id, datos)
      : this.servicio.crear(datos);

    peticion.subscribe({
      next: (respuesta) => {
        this.guardando = false;
        this.cdr.markForCheck();
        if (respuestaInvalida(respuesta)) {
          this.errorModal = mensajeDeError(respuesta, respaldo);
          return;
        }
        const id = this.admin?.id ?? Number((respuesta as { id?: number })?.id);
        if (this.foto && id) {
          this.fotos.subirFotoUsuario(id, this.foto).subscribe({
            next: () => this.guardado.emit(),
            error: (err) => {
              this.errorModal = `Se guardaron los datos, pero no la foto: ${mensajeDeError(err, 'inténtalo de nuevo.')}`;
              this.cdr.markForCheck();
            }
          });
          return;
        }
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        this.errorModal = mensajeDeError(err, respaldo);
      }
    });
  }
}
