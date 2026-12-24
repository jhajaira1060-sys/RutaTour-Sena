import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { API_URL } from '../../api';
import { Notificaciones } from './notificaciones';
import { NotificacionesService } from './notificaciones.service';

const aviso = (id: number, tipo: string, extra: Record<string, unknown> = {}) => ({
  id,
  tipo,
  titulo: `T${id}`,
  mensaje: `M${id}`,
  fecha_creacion: '2026-11-21T15:00:00Z',
  leida: false,
  referencia_id: 40 + id,
  referencia_tipo: 'novedad',
  ...extra
});

describe('Notificaciones (página del administrador)', () => {
  let http: HttpTestingController;
  let router: Router;

  function crear() {
    const fixture = TestBed.createComponent(Notificaciones);
    fixture.detectChanges();
    return fixture;
  }
  const historial = () => http.match((r) => r.url === `${API_URL}/notificaciones/`);

  beforeEach(() => {
    vi.stubGlobal('WebSocket', class { constructor(public url: string) {} close() {} });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    TestBed.inject(NotificacionesService).detener();
    vi.unstubAllGlobals();
  });

  it('muestra "No hay notificaciones" cuando el historial viene vacío', async () => {
    const fixture = crear();
    historial().forEach((r) => r.flush({ results: [] }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay notificaciones');
  });

  it('lista las notificaciones con el contador de no leídas', async () => {
    const fixture = crear();
    historial().forEach((r) => r.flush({ results: [aviso(1, 'NOVEDAD_INCIDENTE'), aviso(2, 'OTRO', { leida: true })] }));
    await fixture.whenStable();
    fixture.detectChanges();
    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('T1');
    expect(texto).toContain('T2');
    expect(texto).toContain('1 sin leer');
  });

  it('al abrir una novedad la marca leída y navega a su vista', async () => {
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = crear();
    historial().forEach((r) => r.flush({ results: [aviso(1, 'NOVEDAD_INCIDENTE')] }));
    await fixture.whenStable();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.notif-item').click();
    http.expectOne(`${API_URL}/notificaciones/1/leida/`).flush({});
    expect(navegar).toHaveBeenCalledWith(['/admin/novedades', 41]);
  });

  it('un tipo sin vista propia solo se marca leído', async () => {
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = crear();
    historial().forEach((r) => r.flush({ results: [aviso(2, 'OTRO_TIPO')] }));
    await fixture.whenStable();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.notif-item').click();
    http.expectOne(`${API_URL}/notificaciones/2/leida/`).flush({});
    expect(navegar).not.toHaveBeenCalled();
  });
});
