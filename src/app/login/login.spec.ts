import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('despues de pedir el codigo muestra la pantalla de contrasena nueva', () => {
    const http = TestBed.inject(HttpTestingController);
    component.recuperarCorreo = 'admin@rt.co';
    component.recuperar();
    http.expectOne((r) => r.url.endsWith('/password/reset/')).flush({ message: 'Revisa tu correo' });
    expect(component.vista).toBe('confirmar');
    expect(component.recuperarCorreo).toBe('admin@rt.co');
  });

  it('no envia datos invalidos', () => {
    const http = TestBed.inject(HttpTestingController);
    component.recuperarCorreo = 'admin@rt.co';
    component.codigoRecuperacion = '12';
    component.confirmarClave();
    expect(component.errorMensaje).toContain('6 dígitos');
    component.codigoRecuperacion = '123456';
    component.nuevaContrasena = 'clave-segura';
    component.confirmarContrasena = 'otra-clave';
    component.confirmarClave();
    expect(component.errorMensaje).toContain('no coinciden');
    http.expectNone((r) => r.url.endsWith('/confirmar/'));
  });

  it('guarda la contrasena y vuelve al login', () => {
    const http = TestBed.inject(HttpTestingController);
    component.recuperarCorreo = 'admin@rt.co';
    component.codigoRecuperacion = '123456';
    component.nuevaContrasena = 'clave-segura';
    component.confirmarContrasena = 'clave-segura';
    component.confirmarClave();
    const peticion = http.expectOne((r) => r.url.endsWith('/password/reset/confirmar/'));
    expect(peticion.request.body).toEqual({
      correo: 'admin@rt.co', codigo: '123456', contrasena: 'clave-segura', confirmar: 'clave-segura',
    });
    peticion.flush({ message: 'Listo' });
    expect(component.vista).toBe('login');
    expect(component.usuario.correo).toBe('admin@rt.co');
    expect(component.nuevaContrasena).toBe('');
  });

  it('muestra junto al correo que no esta registrado', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: 'nadie@rt.co', contrasena: 'clave-segura' };
    component.login();
    http.expectOne((r) => r.url.endsWith('/login/'))
      .flush({ campo: 'correo', message: 'Correo no registrado' }, { status: 401, statusText: 'Unauthorized' });
    expect(component.errorCorreo).toBe('Correo no registrado');
    expect(component.errorContrasena).toBe('');
    expect(component.errorMensaje).toBe('');
  });

  it('muestra junto a la contrasena que es incorrecta y se limpia al escribir', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: 'admin@rt.co', contrasena: 'mala' };
    component.login();
    http.expectOne((r) => r.url.endsWith('/login/'))
      .flush({ campo: 'contrasena', message: 'La contraseña es incorrecta' }, { status: 401, statusText: 'Unauthorized' });
    expect(component.errorContrasena).toBe('La contraseña es incorrecta');
    expect(component.errorCorreo).toBe('');
    component.limpiarErrorCampo('contrasena');
    expect(component.errorContrasena).toBe('');
  });

  it('muestra el motivo del 403 (usuario suspendido)', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: 'admin@rt.co', contrasena: 'clave-segura' };
    component.login();
    http.expectOne((r) => r.url.endsWith('/login/'))
      .flush({ message: 'Usuario suspendido. Comunícate con tu agencia' }, { status: 403, statusText: 'Forbidden' });
    expect(component.errorMensaje).toBe('Usuario suspendido. Comunícate con tu agencia');
  });

  it('no envia el login con campos vacios y marca cada uno', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: '', contrasena: '' };
    component.login();
    expect(component.errorCorreo).toContain('correo');
    expect(component.errorContrasena).toContain('contraseña');
    http.expectNone((r) => r.url.endsWith('/login/'));
  });

  it('bloquea el boton mientras espera y no envia dos veces', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: 'nadie@rt.co', contrasena: 'clave-segura' };
    component.login();
    component.login();
    expect(component.ingresando).toBe(true);
    http.expectOne((r) => r.url.endsWith('/login/'))
      .flush({ campo: 'correo', message: 'Correo no registrado' }, { status: 401, statusText: 'Unauthorized' });
    expect(component.ingresando).toBe(false);
    expect(component.errorCorreo).toBe('Correo no registrado');
  });

  it('avisa que el servidor esta despertando si tarda', () => {
    vi.useFakeTimers();
    try {
      const http = TestBed.inject(HttpTestingController);
      component.usuario = { correo: 'nadie@rt.co', contrasena: 'clave-segura' };
      component.login();
      expect(component.servidorLento).toBe(false);
      vi.advanceTimersByTime(5000);
      expect(component.servidorLento).toBe(true);
      http.expectOne((r) => r.url.endsWith('/login/'))
        .flush({ campo: 'correo', message: 'Correo no registrado' }, { status: 401, statusText: 'Unauthorized' });
      expect(component.servidorLento).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('si el servidor no responde a tiempo lo dice y deja intentar de nuevo', () => {
    vi.useFakeTimers();
    try {
      const http = TestBed.inject(HttpTestingController);
      component.usuario = { correo: 'admin@rt.co', contrasena: 'clave-segura' };
      component.login();
      const peticion = http.expectOne((r) => r.url.endsWith('/login/'));
      vi.advanceTimersByTime(90000);
      expect(peticion.cancelled).toBe(true);
      expect(component.ingresando).toBe(false);
      expect(component.errorMensaje).toContain('tardó demasiado');
    } finally {
      vi.useRealTimers();
    }
  });

  it('marca un correo mal escrito sin llamar al servidor', () => {
    const http = TestBed.inject(HttpTestingController);
    component.usuario = { correo: 'correo-sin-arroba', contrasena: 'clave-segura' };
    component.login();
    expect(component.errorCorreo).toContain('correo válido');
    http.expectNone((r) => r.url.endsWith('/login/'));
  });

  it('muestra el error del servidor si el codigo no sirve', () => {
    const http = TestBed.inject(HttpTestingController);
    component.vista = 'confirmar';
    component.recuperarCorreo = 'admin@rt.co';
    component.codigoRecuperacion = '123456';
    component.nuevaContrasena = 'clave-segura';
    component.confirmarContrasena = 'clave-segura';
    component.confirmarClave();
    http.expectOne((r) => r.url.endsWith('/confirmar/'))
      .flush({ message: 'Código vencido' }, { status: 400, statusText: 'Bad Request' });
    expect(component.vista).toBe('confirmar');
    expect(component.errorMensaje).toBe('Código vencido');
  });
});
