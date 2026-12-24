import { Injectable, NgZone, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Minutos sin usar el panel (en ninguna pestaña) antes de cerrar la sesión. */
export const MINUTOS_INACTIVIDAD = 30;
/** Última vez que se usó el panel (ms). En localStorage: así cuenta la actividad de cualquier pestaña. */
export const CLAVE_ULTIMA_ACTIVIDAD = 'ultimaActividad';
/** El login lo lee para explicar por qué se cerró la sesión. */
export const CLAVE_MOTIVO_CIERRE = 'motivoCierreSesion';

const EVENTOS = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart', 'wheel'];
const REGISTRAR_CADA_MS = 15_000; // mover el mouse no escribe en localStorage a cada píxel
const REVISAR_CADA_MS = 30_000;

/**
 * Cierra la sesión del panel (Admin y Súper Admin) tras MINUTOS_INACTIVIDAD sin actividad.
 * Antes la sesión solo terminaba a los 7 días del login (vida del refresh), aunque nadie la usara.
 * Si el navegador estuvo cerrado más de ese tiempo, al volver también se cierra.
 */
@Injectable({ providedIn: 'root' })
export class InactividadService {
  private zone = inject(NgZone);
  private router = inject(Router);
  private auth = inject(AuthService);
  private esNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private intervalo: ReturnType<typeof setInterval> | null = null;
  private ultimoRegistro = 0;
  private readonly alUsar = () => this.registrar();

  /** Lo llaman los layouts del panel al abrirse. */
  iniciar(): void {
    if (!this.esNavegador || this.intervalo) {
      return;
    }
    if (this.vencida()) {
      this.cerrar();
      return;
    }
    this.registrar(true);
    // Fuera de Angular: los eventos del mouse no disparan detección de cambios.
    this.zone.runOutsideAngular(() => {
      EVENTOS.forEach((e) => document.addEventListener(e, this.alUsar, { passive: true }));
      this.intervalo = setInterval(() => {
        if (this.vencida()) {
          this.zone.run(() => this.cerrar());
        }
      }, REVISAR_CADA_MS);
    });
  }

  detener(): void {
    if (!this.esNavegador) {
      return;
    }
    EVENTOS.forEach((e) => document.removeEventListener(e, this.alUsar));
    if (this.intervalo) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
  }

  /** true si pasaron más de MINUTOS_INACTIVIDAD desde la última actividad guardada. */
  vencida(ahora = Date.now()): boolean {
    const ultima = Number(localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD));
    return ultima > 0 && ahora - ultima > MINUTOS_INACTIVIDAD * 60_000;
  }

  private registrar(forzar = false): void {
    const ahora = Date.now();
    if (forzar || ahora - this.ultimoRegistro >= REGISTRAR_CADA_MS) {
      this.ultimoRegistro = ahora;
      localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(ahora));
    }
  }

  private cerrar(): void {
    this.detener();
    this.auth.cerrarSesion(); // revoca el refresh en el servidor y borra la sesión local
    sessionStorage.setItem(CLAVE_MOTIVO_CIERRE, 'inactividad');
    this.router.navigate(['/login']);
  }
}
