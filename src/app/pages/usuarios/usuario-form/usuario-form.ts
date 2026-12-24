import { VerificarCorreo, correoPorVerificar } from '../../../shared/verificar-correo/verificar-correo';
import { CampoFoto, FotosService } from '../../../shared/foto/foto';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoCelular, MENSAJE_CELULAR } from '../../../shared/campo-celular/campo-celular';
import { AuthService } from '../../../layout/admin-layout/auth.service';
import { Agencia, Usuario, UsuariosService } from '../usuarios.service';

/** Ventana para crear o editar un usuario (misma lógica que tenía usuarios.ts). */
@Component({
  selector: 'app-usuario-form',
  standalone: true,
  imports: [VerificarCorreo, CampoFoto, FormsModule, CampoCelular],
  templateUrl: './usuario-form.html'
})
export class UsuarioForm implements OnInit {
  readonly mensajeCelular = MENSAJE_CELULAR;
  /** A4: token del backend que prueba que el correo nuevo es de esa persona. */
  tokenCorreo: string | null = null;

  /** Al crear siempre; al editar solo si cambió el correo. */
  get debeVerificarCorreo(): boolean {
    return correoPorVerificar(String(this.formUsuario.correo || ''), this.usuario?.correo);
  }

  private fotos = inject(FotosService);
  /** Foto elegida (opcional); se sube con PUT /usuario/<id>/ después de guardar los datos. */
  foto: File | null = null;

  private usuariosService = inject(UsuariosService);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);

  /** Usuario a editar; null = usuario nuevo. */
  @Input() usuario: Usuario | null = null;
  @Input() agencias: Agencia[] = [];
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formUsuario: Partial<Usuario> = {};
  guardando = false;
  errorModal = '';

  ngOnInit(): void {
    if (this.usuario) {
      this.formUsuario = { ...this.usuario, contrasena: '' };
      return;
    }
    const sesion = this.authService.getSesion();
    this.formUsuario = {
      nombre_completo: '',
      agencia_id: sesion.rolId === 2 ? sesion.agenciaId : null,
      rol_id: 4, // esta página solo crea clientes
      tipo_documento: '',
      numero_documento: '',
      correo: '',
      telefono: '',
      contrasena: ''
    };
  }

  guardarUsuario(): void {
    if (this.guardando) {
      return;
    }
    if (this.debeVerificarCorreo && !this.tokenCorreo) {
      this.errorModal = 'Verifica el correo con el código que le enviamos antes de guardar.';
      return;
    }
    this.guardando = true;
    this.errorModal = '';

    // El administrador (rol 2) siempre guarda en su propia agencia; el backend sigue validando.
    const sesion = this.authService.getSesion();
    if (sesion.rolId === 2 && sesion.agenciaId != null) {
      this.formUsuario.agencia_id = sesion.agenciaId;
    }

    const alTerminar = {
      next: (respuesta: unknown) => {
        const id = this.usuario?.id ?? Number((respuesta as { id?: number })?.id);
        if (this.foto && id) {
          this.subirFoto(id);
          return;
        }
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err: { error?: { message?: string } }) => {
        this.guardando = false;
        // El backend explica qué dato falló (por ejemplo, el celular o un correo repetido).
        this.errorModal = err?.error?.message
          || (this.usuario ? 'No se pudo actualizar el usuario.' : 'No se pudo crear el usuario.');
        this.cdr.markForCheck();
      }
    };

    if (this.usuario) {
      // Si estamos editando, no reenviamos una contraseña vacía: eso la borraría.
      const datos: Partial<Usuario> & { token_correo?: string } = { ...this.formUsuario };
      if (!datos.contrasena) {
        delete datos.contrasena;
      }
      if (this.tokenCorreo) {
        datos.token_correo = this.tokenCorreo;
      }
      this.usuariosService.actualizar(this.usuario.id, datos).subscribe(alTerminar);
    } else {
      this.usuariosService.crear({ ...this.formUsuario, token_correo: this.tokenCorreo ?? undefined }).subscribe(alTerminar);
    }
  }

  /** Los datos ya se guardaron; si la foto falla se avisa sin perder lo guardado. */
  private subirFoto(id: number): void {
    this.fotos.subirFotoUsuario(id, this.foto as File).subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err: { error?: { message?: string } }) => {
        this.guardando = false;
        this.errorModal = `Se guardaron los datos, pero no la foto: ${err?.error?.message || 'inténtalo de nuevo.'}`;
        this.cdr.markForCheck();
      }
    });
  }
}
