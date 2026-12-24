import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_HOST, API_URL } from '../../api';
import { Notificacion, combinarNotificaciones, desdeServidor, parsearAlerta } from './notificaciones.modelos';

/** Cada cuánto se consulta el historial mientras no haya WebSocket (el aviso llega con este retraso como máximo). */
export const INTERVALO_SONDEO_MS = 30_000;
const ESPERA_MIN_MS = 1_000;
const ESPERA_MAX_MS = 30_000;
/** Si el WebSocket nunca llegó a abrir tras estos intentos, el servidor no lo ofrece: se queda el sondeo. */
const FALLOS_PARA_RENDIRSE = 3;

/**
 * Notificaciones del administrador. La fuente de verdad es el historial del servidor (GET /notificaciones/);
 * el WebSocket (ws/alertas/) solo adelanta los avisos nuevos. Sin WebSocket, el sondeo cada 30 s deja el panel
 * al día, así que la pantalla funciona igual con o sin él.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private http = inject(HttpClient);
  private esNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  readonly notificaciones = signal<Notificacion[]>([]);
  readonly noLeidas = computed(() => this.notificaciones().filter((n) => !n.leida).length);
  readonly cargando = signal(false);
  readonly errorCarga = signal('');

  private socket?: WebSocket;
  private activo = false;
  private abrioAlgunaVez = false;
  private fallos = 0;
  private temporizadorWs?: ReturnType<typeof setTimeout>;
  private temporizadorSondeo?: ReturnType<typeof setInterval>;

  /** Arranca el historial, el sondeo y el WebSocket. Es seguro llamarlo más de una vez. */
  iniciar(): void {
    if (!this.esNavegador || this.activo) {
      return;
    }
    this.activo = true;
    this.cargarHistorial();
    this.temporizadorSondeo = setInterval(() => this.cargarHistorial(true), INTERVALO_SONDEO_MS);
    this.conectarWs();
  }

  detener(): void {
    this.activo = false;
    clearInterval(this.temporizadorSondeo);
    clearTimeout(this.temporizadorWs);
    const socket = this.socket;
    this.socket = undefined;
    socket?.close();
    this.notificaciones.set([]);
    this.errorCarga.set('');
    this.abrioAlgunaVez = false;
    this.fallos = 0;
  }

  /** `silencioso`: el sondeo no muestra "Cargando" ni borra la lista si falla una vez. */
  cargarHistorial(silencioso = false): void {
    if (!silencioso) {
      this.cargando.set(true);
    }
    this.http
      .get<{ results?: Record<string, unknown>[] } | Record<string, unknown>[]>(`${API_URL}/notificaciones/`, {
        params: { page: 1, page_size: 50 }
      })
      .subscribe({
        next: (r) => {
          const lista = Array.isArray(r) ? r : (r.results ?? []);
          this.notificaciones.update((actual) => combinarNotificaciones(actual, lista.map(desdeServidor)));
          this.errorCarga.set('');
          this.cargando.set(false);
        },
        error: () => {
          if (!silencioso) {
            this.errorCarga.set('No se pudieron cargar las notificaciones.');
          }
          this.cargando.set(false);
        }
      });
  }

  marcarLeida(n: Notificacion): void {
    if (n.leida || n.id === null) {
      return;
    }
    // Se refleja al instante; si el servidor falla, vuelve a no leída para no mentirle al administrador.
    this.cambiarLeida(n.id, true);
    this.http.patch(`${API_URL}/notificaciones/${n.id}/leida/`, {}).subscribe({
      error: () => this.cambiarLeida(n.id as number, false)
    });
  }

  private cambiarLeida(id: number, leida: boolean): void {
    this.notificaciones.update((lista) => lista.map((x) => (x.id === id ? { ...x, leida } : x)));
  }

  private conectarWs(): void {
    if (!this.activo || typeof WebSocket === 'undefined') {
      return;
    }
    const token = localStorage.getItem('token') ?? '';
    if (!token) {
      return;
    }
    // El navegador no permite cabeceras en un WebSocket: el access va en la URL y el servidor lo valida.
    const url = `${API_HOST.replace(/^http/, 'ws')}/ws/alertas/?token=${encodeURIComponent(token)}`;
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      this.abrioAlgunaVez = true;
      this.fallos = 0;
      this.cargarHistorial(true); // lo que llegó mientras estuvo caído
    };
    socket.onmessage = (evento) => {
      const n = parsearAlerta(evento.data);
      if (n) {
        this.notificaciones.update((actual) => combinarNotificaciones(actual, [n]));
      }
    };
    socket.onclose = () => {
      if (this.socket !== socket || !this.activo) {
        return;
      }
      this.socket = undefined;
      this.fallos++;
      if (!this.abrioAlgunaVez && this.fallos >= FALLOS_PARA_RENDIRSE) {
        return;
      }
      const espera = Math.min(ESPERA_MIN_MS * 2 ** (this.fallos - 1), ESPERA_MAX_MS);
      this.temporizadorWs = setTimeout(() => this.conectarWs(), espera);
    };
  }
}
