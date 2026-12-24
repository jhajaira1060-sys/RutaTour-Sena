import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClientesSuper } from './clientes-super';

describe('ClientesSuper', () => {
  it('muestra solo los clientes sin agencia', async () => {
    await TestBed.configureTestingModule({
      imports: [ClientesSuper],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ClientesSuper);
    fixture.detectChanges();
    const peticion = TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/usuario/'));
    expect(peticion.request.params.get('rol_id')).toBe('4');
    peticion.flush([
      { id: 1, nombre_completo: 'Con agencia', agencia_id: 2 },
      { id: 2, nombre_completo: 'Por su cuenta', agencia_id: null },
    ]);
    await fixture.whenStable();
    expect(fixture.componentInstance.independientes().map((c) => c.id)).toEqual([2]);
    expect(fixture.nativeElement.textContent).toContain('Por su cuenta');
    expect(fixture.nativeElement.textContent).not.toContain('Con agencia');
  });

  it('suspende y reactiva un cliente sin agencia con PUT /usuario/<id>/', async () => {
    await TestBed.configureTestingModule({
      imports: [ClientesSuper],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ClientesSuper);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne((r) => r.url.endsWith('/usuario/')).flush([
      { id: 2, nombre_completo: 'Por su cuenta', agencia_id: null, activo: true },
    ]);
    const c = fixture.componentInstance;
    c.alternarSuspension(c.independientes()[0]);
    const put = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/usuario/2/'));
    expect(put.request.body).toEqual({ activo: false });
    put.flush({ message: 'ok' });
    expect(c.estaSuspendido(c.independientes()[0])).toBe(true);

    c.alternarSuspension(c.independientes()[0]);
    http.expectOne((r) => r.method === 'PUT').flush(
      { message: 'No tienes permiso para esta operación' }, { status: 403, statusText: 'Forbidden' }
    );
    expect(c.error()).toBe('No tienes permiso para esta operación');
    expect(c.estaSuspendido(c.independientes()[0])).toBe(true); // sin cambios si el backend lo rechaza
  });
});
