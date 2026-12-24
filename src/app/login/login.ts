import { Component, ChangeDetectorRef, DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { API_URL } from '../api';
import { CLAVE_MOTIVO_CIERRE, CLAVE_ULTIMA_ACTIVIDAD, MINUTOS_INACTIVIDAD } from '../layout/admin-layout/inactividad.service';
import { BiometriaService } from './biometria.service';

/** Pasado este tiempo sin respuesta se avisa que el servidor se está despertando (Render lo duerme sin uso). */
export const MS_AVISO_SERVIDOR_LENTO = 5000;
/** Límite de espera del login: el arranque en frío del servidor puede tardar cerca de un minuto. */
export const MS_LIMITE_LOGIN = 90000;

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  imports: [FormsModule, CommonModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly api = API_URL;

  mostrarContrasena = false;
  ingresando = false;
  biometriaDisponible = false;
  etiquetaBiometria = '';
  servidorLento = false;
  private avisoLento: ReturnType<typeof setTimeout> | undefined;
  private destroyRef = inject(DestroyRef);
  mostrarNuevaContrasena = false;
  /** Error junto a cada campo del login (el backend dice en "campo" cuál falló). */
  errorCorreo = '';
  errorContrasena = '';
  errorMensaje = '';
  exitoMensaje = '';
  vista: 'login' | 'recuperar' | 'confirmar' = 'login';
  metodoRecuperacion: 'correo' | 'telefono' = 'correo';
  recuperarCorreo = '';
  recuperarTelefono = '';
  enviandoRecuperacion = false;
  codigoRecuperacion = '';
  nuevaContrasena = '';
  confirmarContrasena = '';
  guardandoClave = false;

  usuario = {
    correo: '',
    contrasena: ''
  };

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private biometria: BiometriaService
  ) {
    this.destroyRef.onDestroy(() => clearTimeout(this.avisoLento));
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }
    void this.biometria.haySensor().then((hay) => {
      this.biometriaDisponible = hay;
      this.etiquetaBiometria = this.biometria.etiqueta();
      this.cdr.detectChanges();
    });
    // Si la sesión se cerró por inactividad, se explica aquí (una sola vez).
    if (sessionStorage.getItem(CLAVE_MOTIVO_CIERRE) === 'inactividad') {
      sessionStorage.removeItem(CLAVE_MOTIVO_CIERRE);
      this.errorMensaje = `Tu sesión se cerró tras ${MINUTOS_INACTIVIDAD} minutos sin actividad. Vuelve a iniciar sesión.`;
    }
  }

  irARecuperar(): void {
    this.vista = 'recuperar';
    this.errorMensaje = '';
    this.exitoMensaje = '';
    this.recuperarCorreo = this.usuario.correo;
  }

  volverLogin(): void {
    this.vista = 'login';
    this.errorCorreo = '';
    this.errorContrasena = '';
    this.errorMensaje = '';
    this.exitoMensaje = '';
    this.enviandoRecuperacion = false;
    this.limpiarNuevaClave();
  }

  cambiarMetodo(metodo: 'correo' | 'telefono'): void {
    this.metodoRecuperacion = metodo;
    this.errorMensaje = '';
    this.exitoMensaje = '';
  }

  recuperar(): void {
    this.errorMensaje = '';
    this.exitoMensaje = '';

    if (this.metodoRecuperacion === 'correo') {
      const correo = this.recuperarCorreo.trim();
      if (!correo) {
        this.errorMensaje = 'Ingresa tu correo electrónico.';
        return;
      }
      this.enviarEnlace(correo);
      return;
    }

    const telefono = this.recuperarTelefono.trim();
    if (!telefono) {
      this.errorMensaje = 'Ingresa tu número de teléfono.';
      return;
    }

    // El backend busca el teléfono; la lista de usuarios ya no es pública.
    this.enviandoRecuperacion = true;
    this.http.post<any>(`${this.api}/password/reset/`, { telefono }).subscribe({
      next: () => {
        this.enviandoRecuperacion = false;
        this.irAConfirmar('', 'Si el dato existe, te enviamos un código al correo de la cuenta.');
        this.cdr.detectChanges();
      },
      error: () => {
        this.enviandoRecuperacion = false;
        this.errorMensaje = 'No se pudo conectar con el servidor.';
        this.cdr.detectChanges();
      }
    });
  }

  login() {
  if (this.ingresando) {
    return;
  }
  this.errorMensaje = '';
  this.exitoMensaje = '';
  this.errorCorreo = '';
  this.errorContrasena = '';

  if (!this.usuario.correo.trim()) {
    this.errorCorreo = 'Ingresa tu correo electrónico.';
  } else if (!CORREO_VALIDO.test(this.usuario.correo.trim())) {
    this.errorCorreo = 'Escribe un correo válido, por ejemplo nombre@agencia.com.';
  }
  if (!this.usuario.contrasena) {
    this.errorContrasena = 'Ingresa tu contraseña.';
  }
  if (this.errorCorreo || this.errorContrasena) {
    return;
  }

  this.ingresando = true;
  this.servidorLento = false;
  this.avisoLento = setTimeout(() => {
    this.servidorLento = true;
    this.cdr.detectChanges();
  }, MS_AVISO_SERVIDOR_LENTO);

  this.http.post(`${this.api}/login/`, {
    correo: this.usuario.correo.trim(),
    contrasena: this.usuario.contrasena
  })
    .pipe(
      timeout(MS_LIMITE_LOGIN),
      finalize(() => {
        clearTimeout(this.avisoLento);
        this.ingresando = false;
        this.servidorLento = false;
      })
    )
    .subscribe({
      next: (respuesta: any) => {
        // JWT: access (también llega como "token") y refresh para renovarlo.
        const access = respuesta?.access ?? respuesta?.token;
        if (access) {
          localStorage.setItem('token', access);
          if (respuesta?.refresh) {
            localStorage.setItem('refresh', respuesta.refresh);
          }
        }

        if (access) {
          localStorage.setItem('usuarioCorreo', this.usuario.correo);
          this.verificarRolYEntrar(respuesta);
          return;
        }

        this.errorMensaje = 'No se pudo iniciar sesión. Intenta de nuevo.';
        this.cdr.detectChanges();
      },
      error: (err) => {
        const mensaje = String(err?.error?.message || '');
        const campo = err?.error?.campo;

        if (err instanceof TimeoutError) {
          this.errorMensaje = 'El servidor tardó demasiado en responder. Intenta de nuevo en un momento.';
        } else if ((err.status === 401 || err.status === 400) && campo === 'correo') {
          this.errorCorreo = mensaje || 'Correo no registrado.';
        } else if ((err.status === 401 || err.status === 400) && campo === 'contrasena') {
          this.errorContrasena = mensaje || 'La contraseña es incorrecta.';
        } else if (err.status === 401 || err.status === 400) {
          this.errorMensaje = 'Correo o contraseña incorrectos.';
        } else if (err.status === 403) {
          // Usuario suspendido o agencia desactivada: el backend explica el motivo.
          this.errorMensaje = mensaje || 'Tu cuenta no tiene acceso. Comunícate con el administrador.';
        } else if (err.status === 0) {
          this.errorMensaje = 'No se pudo conectar con el servidor.';
        } else if (err.status === 429) {
          this.errorMensaje = 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
        } else {
          this.errorMensaje = 'Ocurrió un error. Intenta de nuevo más tarde.';
        }
        // finalize corre después de este bloque: se libera el botón aquí para pintarlo junto con el error.
        this.ingresando = false;
        this.servidorLento = false;
        this.cdr.detectChanges();
      }
    });
}

  /** Entra con la credencial de este equipo. La contraseña sigue disponible en login(). */
  entrarConBiometria(): void {
    if (this.ingresando) {
      return;
    }
    this.errorMensaje = '';
    this.exitoMensaje = '';
    this.errorCorreo = '';
    this.errorContrasena = '';
    this.ingresando = true;
    this.servidorLento = false;
    this.avisoLento = setTimeout(() => {
      this.servidorLento = true;
      this.cdr.detectChanges();
    }, MS_AVISO_SERVIDOR_LENTO);

    this.biometria.entrar()
      .pipe(
        finalize(() => {
          clearTimeout(this.avisoLento);
          this.ingresando = false;
          this.servidorLento = false;
        })
      )
      .subscribe({
        next: (respuesta) => {
          const access = respuesta?.access ?? respuesta?.token;
          if (!access) {
            this.errorMensaje = 'No se pudo iniciar sesión. Intenta de nuevo.';
            this.cdr.detectChanges();
            return;
          }
          localStorage.setItem('token', access);
          if (respuesta.refresh) {
            localStorage.setItem('refresh', respuesta.refresh);
          }
          localStorage.setItem('usuarioCorreo', respuesta.correo || this.usuario.correo);
          this.verificarRolYEntrar(respuesta);
        },
        error: (err) => {
          if (err?.name === 'NotAllowedError') {
            this.errorMensaje = 'Se canceló la verificación o este equipo no tiene el acceso activado.';
          } else if (err instanceof TimeoutError) {
            this.errorMensaje = 'El servidor tardó demasiado en responder. Intenta de nuevo en un momento.';
          } else if (err.status === 0) {
            this.errorMensaje = 'No se pudo conectar con el servidor.';
          } else if (err.status === 403) {
            this.errorMensaje = err?.error?.message || 'Tu cuenta no tiene acceso. Comunícate con el administrador.';
          } else {
            this.errorMensaje = err?.error?.message || 'No se pudo usar la biometría. Entra con tu contraseña.';
          }
          this.ingresando = false;
          this.servidorLento = false;
          this.cdr.detectChanges();
        }
      });
  }

  /** Al escribir de nuevo en un campo se quita su error. */
  limpiarErrorCampo(campo: 'correo' | 'contrasena'): void {
    if (campo === 'correo') {
      this.errorCorreo = '';
    } else {
      this.errorContrasena = '';
    }
  }

  /** El rol y la agencia vienen en la respuesta del login; ya no se descarga la lista de usuarios. */
  private verificarRolYEntrar(respuesta: any): void {
    const rolId = Number(respuesta?.rol_id ?? respuesta?.usuario?.rol_id);
    const agenciaId = respuesta?.agencia_id ?? respuesta?.usuario?.agencia_id;

    if (rolId !== 1 && rolId !== 2) {
      localStorage.removeItem('token');
      localStorage.removeItem('refresh');
      localStorage.removeItem('usuarioCorreo');
      this.errorMensaje = 'Solo administradores pueden ingresar.';
      this.ingresando = false;
      this.cdr.detectChanges();
      return;
    }

    localStorage.setItem('usuarioRolId', String(rolId));
    // La inactividad se cuenta desde este login (no desde una sesión vieja).
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now()));
    if (agenciaId != null) {
      localStorage.setItem('usuarioAgenciaId', String(agenciaId));
    } else {
      localStorage.removeItem('usuarioAgenciaId');
    }

    const elegido = this.planElegidoEnLogin();
    if (rolId === 2 && elegido) {
      this.router.navigate(['/admin/membresia'], {
        queryParams: elegido.periodo ? { plan: elegido.plan, periodo: elegido.periodo } : { plan: elegido.plan },
      });
      return;
    }
    this.router.navigate([rolId === 1 ? '/super/inicio-super' : '/admin/inicio']);
  }

  /** Plan y periodo que eligió en la landing, para abrirlos en Mi plan tras entrar como administrador. */
  private planElegidoEnLogin(): { plan: number; periodo: string | null } | null {
    const params = this.router.routerState.snapshot.root.queryParamMap;
    const plan = Number(params.get('plan'));
    if (!plan) return null;
    const periodo = params.get('periodo');
    const periodoOk = periodo === 'mensual' || periodo === 'trimestral' || periodo === 'anual';
    return { plan, periodo: periodoOk ? periodo : null };
  }

  /** Guarda la contraseña nueva con el código que llegó al correo. */
  confirmarClave(): void {
    this.errorMensaje = '';
    this.exitoMensaje = '';
    const correo = this.recuperarCorreo.trim();
    const codigo = this.codigoRecuperacion.trim();

    if (!correo) {
      this.errorMensaje = 'Ingresa tu correo electrónico.';
      return;
    }
    if (!/^\d{6}$/.test(codigo)) {
      this.errorMensaje = 'El código debe tener 6 dígitos.';
      return;
    }
    if (this.nuevaContrasena.length < 8) {
      this.errorMensaje = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }
    if (this.nuevaContrasena !== this.confirmarContrasena) {
      this.errorMensaje = 'Las contraseñas no coinciden.';
      return;
    }

    this.guardandoClave = true;
    this.http.post<any>(`${this.api}/password/reset/confirmar/`, {
      correo,
      codigo,
      contrasena: this.nuevaContrasena,
      confirmar: this.confirmarContrasena
    }).subscribe({
      next: (respuesta) => {
        this.guardandoClave = false;
        this.limpiarNuevaClave();
        this.usuario = { correo, contrasena: '' };
        this.vista = 'login';
        this.exitoMensaje = String(respuesta?.message || 'Contraseña actualizada. Ya puedes iniciar sesión.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoClave = false;
        this.errorMensaje = err.status === 0
          ? 'No se pudo conectar con el servidor.'
          : String(err?.error?.message || 'No se pudo cambiar la contraseña. Intenta de nuevo.');
        this.cdr.detectChanges();
      }
    });
  }

  private irAConfirmar(correo: string, mensaje: string): void {
    this.limpiarNuevaClave();
    this.recuperarCorreo = correo;
    this.errorMensaje = '';
    this.exitoMensaje = mensaje;
    this.vista = 'confirmar';
  }

  private limpiarNuevaClave(): void {
    this.mostrarNuevaContrasena = false;
    this.codigoRecuperacion = '';
    this.nuevaContrasena = '';
    this.confirmarContrasena = '';
  }

  private enviarEnlace(correo: string): void {
    this.enviandoRecuperacion = true;
    this.http.post<any>(`${this.api}/password/reset/`, { correo }).subscribe({
      next: (respuesta) => {
        this.enviandoRecuperacion = false;
        this.irAConfirmar(correo, String(respuesta?.message || 'Si el dato existe, te enviamos un código.'));
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoRecuperacion = false;
        if (err.status === 0) {
          this.errorMensaje = 'No se pudo conectar con el servidor.';
        } else {
          this.errorMensaje = String(err?.error?.message || 'No se pudo enviar el enlace. Intenta de nuevo.');
        }
        this.cdr.detectChanges();
      }
    });
  }
}
