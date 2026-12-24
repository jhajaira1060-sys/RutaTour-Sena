import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VerificarCorreo, correoPorVerificar } from './verificar-correo';

describe('VerificarCorreo (A4)', () => {
  it('se verifica al crear o si el correo cambió', () => {
    expect(correoPorVerificar('nuevo@rt.co')).toBe(true);
    expect(correoPorVerificar('Ana@rt.co', 'ana@rt.co')).toBe(false);
    expect(correoPorVerificar('otra@rt.co', 'ana@rt.co')).toBe(true);
    expect(correoPorVerificar('')).toBe(false);
  });

  it('envía el código, lo confirma y emite el token; si cambia el correo lo anula', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(VerificarCorreo);
    const c = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const emitidos: (string | null)[] = [];
    c.verificado.subscribe((t) => emitidos.push(t));
    c.correo = 'ana@rt.co';
    c.enviar();
    const envio = http.expectOne((r) => r.url.endsWith('/verificar-correo/'));
    expect(envio.request.body).toEqual({ correo: 'ana@rt.co' });
    envio.flush({ message: 'Te enviamos un código' });
    c.codigo = '123456';
    c.confirmar();
    http.expectOne((r) => r.url.endsWith('/verificar-correo/confirmar/')).flush({ token_correo: 'tok' });
    expect(emitidos).toEqual(['tok']);
    c.correo = 'otra@rt.co';
    c.ngOnChanges();
    expect(c.token).toBeNull();
    expect(emitidos).toEqual(['tok', null]);
  });

  it('muestra el motivo del servidor si el código no coincide', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const c = TestBed.createComponent(VerificarCorreo).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    c.correo = 'ana@rt.co';
    c.codigo = '000000';
    c.confirmar();
    http.expectOne((r) => r.url.endsWith('/confirmar/'))
      .flush({ message: 'El código no coincide. Te quedan 4 intentos' }, { status: 400, statusText: 'Bad Request' });
    expect(c.error).toContain('4 intentos');
    expect(c.token).toBeNull();
  });
});
