import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardLineChart } from './dashboard-line-chart';

describe('animación de la gráfica de ingresos', () => {
  let fixture: ComponentFixture<DashboardLineChart>;
  let frames: Map<number, FrameRequestCallback>;
  let nextFrame: number;
  const series = [
    { day: 'Lun', value: 100 },
    { day: 'Mar', value: 250 },
  ];

  function pintar(): void {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(0));
    fixture.detectChanges();
  }

  beforeEach(() => {
    frames = new Map();
    nextFrame = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    TestBed.configureTestingModule({ imports: [DashboardLineChart] });
    fixture = TestBed.createComponent(DashboardLineChart);
    fixture.componentRef.setInput('chartId', 'prueba-ingresos');
    fixture.componentRef.setInput('animate', true);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('espera a los datos y al pintado antes de revelar la línea y el área', () => {
    expect(frames.size).toBe(0);
    fixture.componentRef.setInput('series', series);
    fixture.detectChanges();
    const chart = fixture.nativeElement.querySelector('.chart');
    expect(chart.classList.contains('is-pending')).toBe(true);
    expect(chart.classList.contains('is-animated')).toBe(false);
    pintar();
    pintar();
    expect(chart.classList.contains('is-animated')).toBe(true);
    expect(chart.classList.contains('is-pending')).toBe(false);
    const group = fixture.nativeElement.querySelector('g[clip-path]');
    expect(group.querySelector('.chart-line')).not.toBeNull();
    expect(group.querySelector('.chart-area')).not.toBeNull();
  });

  it('reinicia la animación cuando cambian los datos y al repetirla', () => {
    fixture.componentRef.setInput('series', series);
    fixture.detectChanges();
    pintar();
    pintar();
    const chart = fixture.nativeElement.querySelector('.chart');
    fixture.componentRef.setInput('series', [
      { day: 'Lun', value: 200 },
      { day: 'Mar', value: 300 },
    ]);
    fixture.detectChanges();
    expect(chart.classList.contains('is-animated')).toBe(false);
    pintar();
    pintar();
    expect(chart.classList.contains('is-animated')).toBe(true);
    fixture.componentRef.setInput('animate', false);
    fixture.detectChanges();
    expect(chart.classList.contains('is-animated')).toBe(false);
    expect(chart.classList.contains('is-pending')).toBe(false);
    fixture.componentRef.setInput('animate', true);
    fixture.detectChanges();
    pintar();
    pintar();
    expect(chart.classList.contains('is-animated')).toBe(true);
  });

  it('cancela la animación pendiente al salir de la página', () => {
    fixture.componentRef.setInput('series', series);
    fixture.detectChanges();
    expect(frames.size).toBe(1);
    fixture.destroy();
    expect(frames.size).toBe(0);
  });
});
