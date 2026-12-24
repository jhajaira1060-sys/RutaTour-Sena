import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';
import { agruparPagosRecientes, DashboardService, WeeklySale } from './dashboard.service';
import { trazarSerie } from './dashboard-chart';

const pago = (fecha_pago: string, precio: number | string, estado = 'aprobado') => ({
  fecha_pago,
  precio,
  estado,
  referencia: 'Referencia de prueba',
});

describe('serie de ingresos del dashboard', () => {
  it('suma solo pagos aprobados de los últimos siete días en Colombia', () => {
    const serie = agruparPagosRecientes(
      [
        pago('2026-11-21', 50),
        pago('2026-11-27', '100'),
        pago('2026-11-27', 500, 'pendiente'),
        pago('2026-11-27', 300, 'rechazado'),
        pago('2026-11-20', 200),
        pago('2026-11-28', 400),
        pago('2026-11-28T02:00:00Z', 25),
        pago('2026-11-27T02:00:00Z', 30),
        pago('2026-11-27', 'incorrecto'),
        pago('2026-11-27', -100),
        pago('fecha inválida', 600),
      ],
      new Date('2026-11-27T17:00:00Z'),
    );
    expect(serie.map((item) => item.date)).toEqual([
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
    ]);
    expect(serie.map((item) => item.value)).toEqual([50, 0, 0, 0, 0, 30, 125]);
  });

  it('cruza cambios de mes/año sin mezclar días de otras semanas', () => {
    const serie = agruparPagosRecientes([], new Date('2027-01-02T03:00:00Z'));
    expect(serie[0].date).toBe('2026-12-26');
    expect(serie[6].date).toBe('2027-01-01');
    expect(serie.every((item) => item.value === 0)).toBe(true);
  });

  it('traza cada importe real y mantiene los ceros en la línea base', () => {
    const chart = trazarSerie([
      { day: 'Lun', value: 0 },
      { day: 'Mar', value: 100 },
      { day: 'Mié', value: 50 },
    ]);
    expect(chart.points.map(({ x, y }) => [x, y])).toEqual([
      [0, 180],
      [300, 0],
      [600, 90],
    ]);
    expect(chart.line).toContain('300 0');
    expect(chart.area).toContain('L 600 180 L 0 180 Z');
    expect(trazarSerie([{ day: 'Lun', value: 0 }]).line).not.toContain('NaN');
  });
});

describe('consumo de pagos para la gráfica', () => {
  let http: HttpTestingController;
  let service: DashboardService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: {} },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(DashboardService);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T17:00:00Z'));
  });
  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  it('consume todas las páginas antes de sumar los ingresos', () => {
    let serie: WeeklySale[] = [];
    service.getWeeklySales().subscribe((data) => (serie = data));
    http.expectOne(`${API_URL}/pago/`).flush({
      results: [pago('2026-11-27', 100)],
      next: '?page=2',
    });
    http.expectOne(`${API_URL}/pago/?page=2`).flush({
      results: [pago('2026-11-27', 75)],
      next: null,
    });
    expect(serie[6].value).toBe(175);
  });

  it('propaga errores de conexión sin inventar una serie con ceros', () => {
    const next = vi.fn();
    const error = vi.fn();
    service.getWeeklySales().subscribe({ next, error });
    http.expectOne(`${API_URL}/pago/`).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnce();
  });
});
