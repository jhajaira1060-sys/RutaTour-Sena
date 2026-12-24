import { VerificarCorreo, correoPorVerificar } from '../../../shared/verificar-correo/verificar-correo';
import { CampoFoto } from '../../../shared/foto/foto';
import { Component, ChangeDetectorRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CampoCelular, MENSAJE_CELULAR, esCelular } from '../../../shared/campo-celular/campo-celular';
import { AgenciaContexto } from '../../agencias-super/agencia-contexto.service';
import { timeout } from 'rxjs/operators';
import { AuthService } from '../../../layout/admin-layout/auth.service';
import { API_URL } from '../../../api';
import { Conductor, LICENCIA_PDF_MAX_BYTES, ROL_CONDUCTOR_ID } from '../conductores.modelos';

/** Ventana para crear o editar un conductor (misma lógica que tenía conductores.ts). */
@Component({
  selector: 'app-conductor-form',
  standalone: true,
  imports: [VerificarCorreo, CampoFoto, FormsModule, CampoCelular],
  templateUrl: './conductor-form.html'
})
export class ConductorForm implements OnInit {
  readonly mensajeCelular = MENSAJE_CELULAR;
  /** A4: token del backend que prueba que el correo nuevo es de esa persona. */
  tokenCorreo: string | null = null;

  /** Al crear siempre; al editar solo si cambió el correo. */
  get debeVerificarCorreo(): boolean {
    return correoPorVerificar(String(this.formConductor.correo || ''), this.conductor?.correo);
  }

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private contexto = inject(AgenciaContexto);

  /** Conductor a editar; null = conductor nuevo. */
  @Input() conductor: Conductor | null = null;
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formConductor: Partial<Conductor> = {};
  guardando = false;
  error = '';

  /** PDF elegido en el navegador; null = no se envía (al editar se conserva el que ya existe). */
  licenciaPdf: File | null = null;
  /** Foto de perfil (opcional); va en el mismo multipart que la licencia. */
  foto: File | null = null;
  errorPdf = '';
  /** El administrador solo crea conductores de su agencia: no hace falta mostrarle el campo. */
  agenciaFija = false;

  private apiUrl = `${API_URL}/usuario/`;

  ngOnInit(): void {
    const sesionActual = this.authService.getSesion();
    this.agenciaFija = sesionActual.rolId === 2 && sesionActual.agenciaId != null;
    if (this.conductor) {
      // 'activa' era un valor de relleno, no un número de licencia: se muestra vacío.
      const licencia = this.conductor.licencia === 'activa' ? '' : this.conductor.licencia || '';
      this.formConductor = { ...this.conductor, contrasena: '', licencia };
      return;
    }
    const sesion = this.authService.getSesion();
    this.formConductor = {
      nombre_completo: '',
      agencia_id: (sesion.rolId === 2 ? sesion.agenciaId : this.contexto.id()) ?? undefined,
      rol_id: ROL_CONDUCTOR_ID,
      tipo_documento: 'CC',
      numero_documento: '',
      correo: '',
      telefono: '',
      licencia: '',
      contrasena: ''
    };
  }

  /** Valida en el navegador: solo PDF y máximo 5 MB (el backend vuelve a validar). */
  elegirPdf(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files && input.files.length ? input.files[0] : null;
    this.errorPdf = '';
    this.licenciaPdf = null;
    if (!archivo) {
      return;
    }
    const esPdf = archivo.type === 'application/pdf' || archivo.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      this.errorPdf = 'El archivo debe ser un PDF (.pdf).';
      input.value = '';
      return;
    }
    if (archivo.size > LICENCIA_PDF_MAX_BYTES) {
      this.errorPdf = `El PDF pesa ${(archivo.size / (1024 * 1024)).toFixed(1)} MB; el máximo es 5 MB.`;
      input.value = '';
      return;
    }
    this.licenciaPdf = archivo;
  }

  guardarConductor(): void {
    if (this.guardando) {
      return;
    }

    this.formConductor.rol_id = ROL_CONDUCTOR_ID;
    const sesion = this.authService.getSesion();
    if (sesion.rolId === 2 && sesion.agenciaId != null) {
      this.formConductor.agencia_id = sesion.agenciaId;
    }

    const nombre = String(this.formConductor.nombre_completo || '').trim();
    const documento = String(this.formConductor.numero_documento || '').trim();
    const correo = String(this.formConductor.correo || '').trim();
    const telefono = String(this.formConductor.telefono || '').trim();
    const licencia = String(this.formConductor.licencia || '').trim();
    const agenciaId = Number(this.formConductor.agencia_id);
    const contrasena = String(this.formConductor.contrasena || '');

    if (!nombre || !agenciaId || !documento || !correo || !telefono) {
      this.error = 'Completa nombre, agencia, documento, correo y teléfono.';
      this.cdr.detectChanges();
      return;
    }
    if (!esCelular(telefono)) {
      this.error = MENSAJE_CELULAR;
      this.cdr.detectChanges();
      return;
    }
    if (this.debeVerificarCorreo && !this.tokenCorreo) {
      this.error = 'Verifica el correo con el código que le enviamos antes de guardar.';
      this.cdr.detectChanges();
      return;
    }
    if (!this.conductor && !contrasena) {
      this.error = 'Ingresa una contraseña.';
      this.cdr.detectChanges();
      return;
    }
    if (this.errorPdf) {
      this.error = 'Corrige el archivo de la licencia antes de guardar.';
      this.cdr.detectChanges();
      return;
    }

    // multipart/form-data: el navegador pone el Content-Type (con el boundary); no se fija a mano.
    const payload = new FormData();
    payload.append('nombre_completo', nombre);
    payload.append('agencia_id', String(agenciaId));
    payload.append('rol_id', String(ROL_CONDUCTOR_ID));
    payload.append('tipo_documento', this.formConductor.tipo_documento || 'CC');
    payload.append('numero_documento', documento);
    payload.append('correo', correo);
    if (this.tokenCorreo) {
      payload.append('token_correo', this.tokenCorreo);
    }
    payload.append('telefono', telefono);
    payload.append('licencia', licencia);
    if (!this.conductor || contrasena) {
      payload.append('contrasena', contrasena);
    }
    // Al editar sin elegir PDF nuevo no se envía 'licencia_pdf' y el backend conserva el actual.
    if (this.licenciaPdf) {
      payload.append('licencia_pdf', this.licenciaPdf, this.licenciaPdf.name);
    }
    if (this.foto) {
      payload.append('foto', this.foto, this.foto.name);
    }

    this.guardando = true;
    this.error = '';
    this.cdr.detectChanges();

    if (this.conductor) {
      this.enviarConductor('put', payload);
      return;
    }

    this.http.get<Conductor[]>(this.apiUrl, { headers: this.authService.jwtHeaders() }).pipe(timeout(15000)).subscribe({
      next: (usuarios) => {
        const existe = (usuarios || []).some((usuario) => {
          if (this.conductor && usuario.id === this.conductor.id) {
            return false;
          }
          return String(usuario.correo || '').toLowerCase() === correo.toLowerCase()
            || String(usuario.numero_documento || '') === documento;
        });
        if (existe) {
          this.guardando = false;
          this.error = 'Ya existe un usuario con ese correo o documento.';
          this.cdr.detectChanges();
          return;
        }
        this.enviarConductor('post', payload);
      },
      error: () => this.enviarConductor('post', payload)
    });
  }

  private enviarConductor(metodo: 'post' | 'put', payload: FormData): void {
    const peticion = metodo === 'put' && this.conductor
      ? this.http.put<any>(`${this.apiUrl}${this.conductor.id}/`, payload, { headers: this.authService.jwtHeaders() })
      : this.http.post<any>(this.apiUrl, payload, { headers: this.authService.jwtHeaders() });

    // 60 s: subir el PDF a Cloudinary tarda más que un JSON.
    peticion.pipe(timeout(60000)).subscribe({
      next: (respuesta) => {
        const mensaje = String(respuesta?.message || respuesta?.mensaje || '').toLowerCase();
        if (mensaje && !mensaje.includes('exitos')) {
          this.guardando = false;
          this.error = String(respuesta?.message || respuesta?.mensaje || 'No se pudo guardar el conductor.');
          this.cdr.detectChanges();
          return;
        }
        this.guardando = false;
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.error = this.mensajeErrorGuardado(err, metodo === 'put');
        this.cdr.detectChanges();
      }
    });
  }

  private mensajeErrorGuardado(err: any, editando: boolean): string {
    const cuerpo = err?.error;
    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo;
    }
    if (cuerpo?.message || cuerpo?.mensaje || cuerpo?.detail) {
      return String(cuerpo.message || cuerpo.mensaje || cuerpo.detail);
    }
    if (cuerpo && typeof cuerpo === 'object') {
      const campos = Object.entries(cuerpo)
        .map(([campo, valor]) => `${campo}: ${Array.isArray(valor) ? valor.join(', ') : valor}`)
        .filter((parte) => !parte.includes('[object Object]'));
      if (campos.length) {
        return campos.join(' ');
      }
    }
    if (err?.name === 'TimeoutError' || err?.status === 0) {
      return 'El servidor no respondió. Revisa que el correo, documento y teléfono no estén vacíos ni repetidos, y que la agencia exista.';
    }
    return editando ? 'No se pudo actualizar el conductor.' : 'No se pudo crear el conductor.';
  }
}
