import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Inicio } from './inicio';
import { DashboardService } from './dashboard.service';
import { PanelMotionService } from '../../shared/panel-motion/panel-motion.service';
import { signal } from '@angular/core';

describe('entrada del dashboard de admin', () => {
  let fixture: ComponentFixture<Inicio>;
  let frames: Map<number, FrameRequestCallback>;
  let nextFrame: number;
  const enabled = signal(true);

  function pintar(): void {
    const pendientes = [...frames.values()];
    frames.clear();
    pendientes.forEach((callback) => callback(0));
    fixture.detectChanges();
  }

  beforeEach(() => {
    enabled.set(true);
    frames = new Map();
    nextFrame = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [
        { provide: PanelMotionService, useValue: { enabled } },
        {
          provide: DashboardService,
          useValue: {
            getUserName: () => of({ userName: 'Agencia' }),
            getStats: () => of([{ label: 'Usuarios', value: '12' }]),
            getWeeklySales: () => of([{ day: 'Lun', value: 100 }]),
            getRecentActivity: () => of([{ title: 'Pago', subtitle: 'Registrado' }]),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(Inicio);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('inicia el despliegue después del pintado, con los datos visibles', () => {
    const container = fixture.nativeElement.querySelector('.dash-container');
    expect(container.classList.contains('dash-playing')).toBe(false);
    pintar();
    expect(container.classList.contains('dash-playing')).toBe(false);
    pintar();
    expect(container.classList.contains('dash-playing')).toBe(true);
    expect(container.classList.contains('dash-force-motion')).toBe(true);
    expect(container.querySelector('.dash-value').textContent).toContain('12');
  });

  it('respeta el control compartido sin mostrar el botón de repetir', () => {
    pintar();
    pintar();
    const container = fixture.nativeElement.querySelector('.dash-container');
    expect(fixture.nativeElement.textContent).not.toContain('Repetir animación');
    enabled.set(false);
    fixture.detectChanges();
    expect(container.classList.contains('dash-playing')).toBe(false);
    enabled.set(true);
    fixture.detectChanges();
    pintar();
    pintar();
    expect(container.classList.contains('dash-playing')).toBe(true);
  });

  it('cancela el despliegue pendiente al salir de la página', () => {
    expect(frames.size).toBe(1);
    fixture.destroy();
    expect(frames.size).toBe(0);
  });

  it('muestra un error de ingresos y permite reintentar sin dibujar ceros ficticios', () => {
    const service = TestBed.inject(DashboardService);
    const request = vi
      .spyOn(service, 'getWeeklySales')
      .mockReturnValue(throwError(() => new Error('Sin conexión')));
    fixture.destroy();
    fixture = TestBed.createComponent(Inicio);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.dash-chart-card');
    expect(card.textContent).toContain('No se pudieron cargar los ingresos');
    expect(card.querySelector('app-dashboard-line-chart')).toBeNull();
    request.mockReturnValue(of([{ day: 'Lun', value: 200 }]));
    card.querySelector('button').click();
    fixture.detectChanges();
    expect(card.querySelector('app-dashboard-line-chart')).not.toBeNull();
    expect(card.querySelector('.dash-chart-total').textContent).toContain('200');
  });
});
