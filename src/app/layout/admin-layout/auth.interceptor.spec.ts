import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API_URL } from '../../api';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const router = { navigate: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  it('con 401 renueva, guarda el access y el refresh nuevo (rotación) y repite la petición', () => {
    localStorage.setItem('token', 'access-viejo');
    localStorage.setItem('refresh', 'refresh-viejo');
    let respuesta: unknown;
    http.get(`${API_URL}/paquete/`).subscribe((r) => (respuesta = r));

    backend.expectOne(`${API_URL}/paquete/`).flush({}, { status: 401, statusText: 'Unauthorized' });
    const renovar = backend.expectOne(`${API_URL}/token/refresh/`);
    expect(renovar.request.body).toEqual({ refresh: 'refresh-viejo' });
    renovar.flush({ access: 'access-nuevo', refresh: 'refresh-nuevo' });

    const repetida = backend.expectOne(`${API_URL}/paquete/`);
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer access-nuevo');
    repetida.flush([1]);
    expect(respuesta).toEqual([1]);
    expect(localStorage.getItem('token')).toBe('access-nuevo');
    expect(localStorage.getItem('refresh')).toBe('refresh-nuevo');
  });

  it('si el servidor no manda refresh nuevo conserva el anterior', () => {
    localStorage.setItem('token', 'a');
    localStorage.setItem('refresh', 'r');
    http.get(`${API_URL}/paquete/`).subscribe();
    backend.expectOne(`${API_URL}/paquete/`).flush({}, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${API_URL}/token/refresh/`).flush({ access: 'a2' });
    backend.expectOne(`${API_URL}/paquete/`).flush({});
    expect(localStorage.getItem('refresh')).toBe('r');
  });

  it('si el refresh venció, limpia la sesión y vuelve al login', () => {
    localStorage.setItem('token', 'a');
    localStorage.setItem('refresh', 'r');
    http.get(`${API_URL}/paquete/`).subscribe({ error: () => undefined });
    backend.expectOne(`${API_URL}/paquete/`).flush({}, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${API_URL}/token/refresh/`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(localStorage.getItem('token')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
