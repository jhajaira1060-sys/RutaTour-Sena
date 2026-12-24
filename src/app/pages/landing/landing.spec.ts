import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../../api';
import { Landing, crearAsientos } from './landing';

const planes = [
  {
    id: 1, nombre: 'Básico', descripcion: 'Para la agencia pequeña',
    precio_mensual: '149000.00', precio_trimestral: '424000.00', precio_anual: '1490000.00',
    maximo_agencias: 1, maximo_paquetes: 10, maximo_buses: 5, maximo_administradores: 1,
  },
  {
    id: 2, nombre: 'Profesional', descripcion: 'Para la agencia mediana',
    precio_mensual: '349000.00', precio_trimestral: '995000.00', precio_anual: '3490000.00',
    maximo_agencias: 1, maximo_paquetes: 30, maximo_buses: 20, maximo_administradores: 5,
  },
  {
    id: 3, nombre: 'Empresarial', descripcion: 'Para la red de agencias',
    precio_mensual: '790000.00', precio_trimestral: '2250000.00', precio_anual: '7900000.00',
    maximo_agencias: 5, maximo_paquetes: null, maximo_buses: null, maximo_administradores: null,
  },
];

describe('Landing', () => {
  let component: Landing;
  let fixture: ComponentFixture<Landing>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Landing);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${API_URL}/planes/`).flush(planes);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra los tres paquetes con el precio mensual', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('$149.000');
    expect(texto).toContain('$349.000');
    expect(texto).toContain('$790.000');
  });

  it('al elegir anual cambia los precios y avisa de los 2 meses gratis', async () => {
    component.elegirPeriodo('anual');
    fixture.detectChanges();
    await fixture.whenStable();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('$3.490.000');
    expect(texto).toContain('2 meses gratis');
    expect(texto).not.toContain('$349.000');
  });

  it('el bus de ejemplo tiene 40 asientos y 5 libres', () => {
    const asientos = crearAsientos();
    expect(asientos.length).toBe(40);
    expect(asientos.filter((a) => a.estado === 'libre').length).toBe(5);
  });

  it('reserva un asiento libre y sube el conteo', () => {
    const libre = component.asientos().find((a) => a.estado === 'libre')!;
    const antes = component.ocupados();
    component.tocarAsiento(libre);
    expect(component.ocupados()).toBe(antes + 1);
    expect(component.avisoAsiento()).toContain('reservado');
  });

  it('no deja tomar un asiento vendido', () => {
    const vendido = component.asientos().find((a) => a.estado === 'vendido')!;
    const antes = component.ocupados();
    component.tocarAsiento(vendido);
    expect(component.ocupados()).toBe(antes);
    expect(component.avisoAsiento()).toContain('ya está vendido');
  });

  it('el botón de iniciar sesión lleva a /login', () => {
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a.entrar');
    expect(enlace?.getAttribute('href')).toBe('/login');
  });
});
