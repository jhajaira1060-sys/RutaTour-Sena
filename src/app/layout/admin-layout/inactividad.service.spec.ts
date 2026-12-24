import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import {
  CLAVE_MOTIVO_CIERRE,
  CLAVE_ULTIMA_ACTIVIDAD,
  InactividadService,
  MINUTOS_INACTIVIDAD
} from './inactividad.service';

describe('InactividadService', () => {
  const minutos = (n: number) => n * 60_000;
  let auth: { cerrarSesion: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let servicio: InactividadService;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    auth = { cerrarSesion: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router }
      ]
    });
    servicio = TestBed.inject(InactividadService);
  });

  afterEach(() => {
    servicio.detener();
    vi.useRealTimers();
  });

  it('cierra la sesión tras los minutos sin actividad y avisa al login', () => {
    servicio.iniciar();
    vi.advanceTimersByTime(minutos(MINUTOS_INACTIVIDAD) + 31_000);
    expect(auth.cerrarSesion).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(sessionStorage.getItem(CLAVE_MOTIVO_CIERRE)).toBe('inactividad');
  });

  it('la actividad (en esta u otra pestaña) mantiene la sesión abierta', () => {
    servicio.iniciar();
    for (let i = 0; i < 4; i++) {
      vi.advanceTimersByTime(minutos(20));
      document.dispatchEvent(new Event('click'));
    }
    expect(auth.cerrarSesion).not.toHaveBeenCalled();
    // Otra pestaña escribe la misma clave: también cuenta como actividad.
    vi.advanceTimersByTime(minutos(20));
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now()));
    vi.advanceTimersByTime(minutos(20));
    expect(auth.cerrarSesion).not.toHaveBeenCalled();
  });

  it('si el navegador estuvo cerrado más del límite, al abrir el panel cierra de una vez', () => {
    localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now() - minutos(MINUTOS_INACTIVIDAD + 5)));
    servicio.iniciar();
    expect(auth.cerrarSesion).toHaveBeenCalledTimes(1);
  });

  it('sin registro previo cuenta desde ahora (no cierra de inmediato)', () => {
    servicio.iniciar();
    expect(auth.cerrarSesion).not.toHaveBeenCalled();
    expect(Number(localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD))).toBe(Date.now());
  });
});
