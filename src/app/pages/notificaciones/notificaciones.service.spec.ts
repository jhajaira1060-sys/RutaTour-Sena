import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL } from '../../api';
import { INTERVALO_SONDEO_MS, NotificacionesService } from './notificaciones.service';
import { combinarNotificaciones, desdeServidor, parsearAlerta } from './notificaciones.modelos';

/** WebSocket de mentira: cada prueba dispara onopen/onmessage/onclose a mano. */
class SocketFalso {
  static instancias: SocketFalso[] = [];
  onopen?: () => void;
  onmessage?: (e: { data: unknown }) => void;
  onclose?: () => void;
  cerrado = false;
  constructor(public url: string) {
    SocketFalso.instancias.push(this);
  }
  close() {
    this.cerrado = true;
  }
}

const aviso = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  tipo: 'NOVEDAD_INCIDENTE',
  titulo: 'Novedad: falla',
  mensaje: 'Llanta',
  fecha_creacion: '2026-11-21T15:00:00Z',
  leida: false,
  referencia_id: 9,
  referencia_tipo: 'novedad',
  ...extra
});

describe('modelos de notificaciones', () => {
  it('parsearAlerta lee el payload del WebSocket y el antiguo (titulo, mensaje, fecha)', () => {
    expect(parsearAlerta(JSON.stringify({ ...aviso(), fecha: '2026-11-21T15:00:00Z' }))?.referencia_id).toBe(9);
    expect(parsearAlerta('{"titulo":"a","mensaje":"b","fecha":"2026-01-01"}')).toMatchObject({ id: null, fecha: '2026-01-01' });
  });

  it('parsearAlerta devuelve null con JSON roto o incompleto, sin lanzar', () => {
    expect(parsearAlerta('{no es json')).toBeNull();
    expect(parsearAlerta('{"titulo":"a"}')).toBeNull();
    expect(parsearAlerta('null')).toBeNull();
    expect(parsearAlerta(new ArrayBuffer(2))).toBeNull();
  });

  it('combinarNotificaciones no repite por id y deja la más reciente primero', () => {
    const a = desdeServidor(aviso({ id: 1, fecha_creacion: '2026-11-20T10:00:00Z' }));
    const b = desdeServidor(aviso({ id: 2, fecha_creacion: '2026-11-21T10:00:00Z' }));
    const lista = combinarNotificaciones([a], [b, { ...a, leida: true }]);
    expect(lista.map((n) => n.id)).toEqual([2, 1]);
    expect(lista[1].leida).toBe(true);
  });
});

describe('NotificacionesService (panel del administrador)', () => {
  let servicio: NotificacionesService;
  let http: HttpTestingController;

  const historial = () => http.match((r) => r.url === `${API_URL}/notificaciones/`);

  beforeEach(() => {
    SocketFalso.instancias = [];
    vi.stubGlobal('WebSocket', SocketFalso);
    vi.useFakeTimers();
    localStorage.setItem('token', 'jwt-de-prueba');
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(NotificacionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    servicio.detener();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('al iniciar carga el historial del servidor, el más reciente primero, y cuenta las no leídas', () => {
    servicio.iniciar();
    const [req] = historial();
    req.flush({ count: 2, results: [aviso({ id: 1, fecha_creacion: '2026-11-20T10:00:00Z' }), aviso({ id: 2, leida: true })] });
    expect(servicio.notificaciones().map((n) => n.id)).toEqual([2, 1]);
    expect(servicio.noLeidas()).toBe(1);
  });

  it('sin WebSocket el sondeo mantiene el panel al día', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [] });
    vi.advanceTimersByTime(INTERVALO_SONDEO_MS);
    const [req] = historial();
    expect(req).toBeTruthy();
    req.flush({ results: [aviso({ id: 7 })] });
    expect(servicio.notificaciones().map((n) => n.id)).toEqual([7]);
  });

  it('un fallo del sondeo no borra la lista ni muestra error', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [aviso()] });
    vi.advanceTimersByTime(INTERVALO_SONDEO_MS);
    historial()[0].flush({}, { status: 500, statusText: 'Error' });
    expect(servicio.notificaciones().length).toBe(1);
    expect(servicio.errorCarga()).toBe('');
  });

  it('un fallo en la primera carga se informa para ofrecer Reintentar', () => {
    servicio.iniciar();
    historial()[0].flush({}, { status: 500, statusText: 'Error' });
    expect(servicio.errorCarga()).not.toBe('');
  });

  it('el WebSocket va con el token y suma los avisos en vivo sin repetir', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [aviso({ id: 5 })] });
    const socket = SocketFalso.instancias[0];
    expect(socket.url).toContain('/ws/alertas/?token=jwt-de-prueba');
    socket.onmessage?.({ data: JSON.stringify(aviso({ id: 5 })) });
    socket.onmessage?.({ data: JSON.stringify(aviso({ id: 6 })) });
    socket.onmessage?.({ data: '<<<basura' }); // se ignora sin romper
    expect(servicio.notificaciones().map((n) => n.id).sort()).toEqual([5, 6]);
  });

  it('si el servidor no ofrece WebSocket, deja de reintentar tras 3 intentos y sigue el sondeo', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [] });
    for (let i = 0; i < 3; i++) {
      SocketFalso.instancias[i].onclose?.();
      vi.advanceTimersByTime(30_000 - 1);
      if (i < 2) vi.advanceTimersByTime(1);
    }
    const intentos = SocketFalso.instancias.length;
    vi.advanceTimersByTime(120_000 - 0);
    expect(SocketFalso.instancias.length).toBe(intentos);
    expect(intentos).toBe(3);
  });

  it('si el WebSocket llegó a abrir y se cae, reconecta con espera creciente', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [] });
    SocketFalso.instancias[0].onopen?.();
    historial().forEach((r) => r.flush({ results: [] })); // recupera lo perdido
    SocketFalso.instancias[0].onclose?.();
    vi.advanceTimersByTime(1000);
    expect(SocketFalso.instancias.length).toBe(2);
    SocketFalso.instancias[1].onclose?.();
    vi.advanceTimersByTime(1999);
    expect(SocketFalso.instancias.length).toBe(2);
    vi.advanceTimersByTime(1);
    expect(SocketFalso.instancias.length).toBe(3);
  });

  it('marcar leída se refleja al instante y se revierte si el servidor falla', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [aviso({ id: 3 })] });
    servicio.marcarLeida(servicio.notificaciones()[0]);
    expect(servicio.noLeidas()).toBe(0);
    const req = http.expectOne(`${API_URL}/notificaciones/3/leida/`);
    expect(req.request.method).toBe('PATCH');
    req.flush({}, { status: 500, statusText: 'Error' });
    expect(servicio.noLeidas()).toBe(1);
  });

  it('detener cierra el WebSocket y no reconecta', () => {
    servicio.iniciar();
    historial()[0].flush({ results: [] });
    const socket = SocketFalso.instancias[0];
    servicio.detener();
    expect(socket.cerrado).toBe(true);
    socket.onclose?.();
    vi.advanceTimersByTime(60_000);
    expect(SocketFalso.instancias.length).toBe(1);
    expect(historial().length).toBe(0); // sin sondeo
  });
});
