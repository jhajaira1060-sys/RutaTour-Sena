import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { PanelEntrance } from './panel-entrance.directive';
import { PanelMotionService } from './panel-motion.service';

@Component({
  imports: [PanelEntrance],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<main appPanelEntrance>
    <router-outlet></router-outlet>
    <section class="users-page">
      <header>Listado</header>
      <div class="cards-grid">
        @for (item of items(); track item) {
          <article>{{ item }}</article>
        }
      </div>
      <div data-panel-motion="custom"><article>Gráfica con animación propia</article></div>
    </section>
  </main>`,
})
class Host {
  readonly items = signal(['Uno', 'Dos']);
}

describe('entrada compartida de admin y superadmin', () => {
  let fixture: ComponentFixture<Host>;
  let frames: Map<number, FrameRequestCallback>;
  let events: Subject<NavigationEnd>;
  let enabled: ReturnType<typeof signal<boolean>>;
  let calls: { node: HTMLElement; animation: Animation; options: KeyframeAnimationOptions }[];
  let originalAnimate: PropertyDescriptor | undefined;

  function pintar(): void {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(0));
    fixture.detectChanges();
  }

  beforeEach(() => {
    frames = new Map();
    events = new Subject();
    enabled = signal(true);
    calls = [];
    let id = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++id, callback);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (frame: number) => frames.delete(frame));
    originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      value: function (
        this: HTMLElement,
        _keyframes: Keyframe[],
        options: KeyframeAnimationOptions,
      ) {
        const animation = {
          cancel: vi.fn(),
          onfinish: null,
          oncancel: null,
        } as unknown as Animation;
        calls.push({ node: this, animation, options });
        return animation;
      },
    });
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [
        { provide: Router, useValue: { events } },
        { provide: PanelMotionService, useValue: { enabled } },
      ],
    });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    if (originalAnimate) Object.defineProperty(HTMLElement.prototype, 'animate', originalAnimate);
    else Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    vi.unstubAllGlobals();
  });

  it('despliega los bloques al entrar y vuelve a hacerlo en ambos paneles y rutas anidadas', () => {
    pintar();
    pintar();
    const initial = calls.length;
    expect(initial).toBeGreaterThan(0);
    expect(calls.some(({ node }) => node.closest('[data-panel-motion="custom"]'))).toBe(false);
    ['/admin/buses', '/super/planes', '/super/agencias-super/4/buses/2'].forEach((url, index) => {
      calls = [];
      events.next(new NavigationEnd(index + 1, url, url));
      fixture.detectChanges();
      pintar();
      pintar();
      expect(calls.length).toBe(initial);
    });
  });

  it('anima datos que llegan después sin reiniciar los elementos ya visibles', async () => {
    pintar();
    pintar();
    calls = [];
    fixture.componentInstance.items.update((items) => [...items, 'Tres']);
    fixture.detectChanges();
    await Promise.resolve();
    pintar();
    pintar();
    expect(calls).toHaveLength(1);
    expect(calls[0].node.textContent).toBe('Tres');
    expect(calls[0].options.fill).toBe('backwards');
  });

  it('cancela el movimiento al desmarcar el control y lo mantiene apagado al navegar', () => {
    pintar();
    pintar();
    const running = [...calls];
    enabled.set(false);
    fixture.detectChanges();
    expect(
      running.every(({ animation }) => vi.mocked(animation.cancel).mock.calls.length === 1),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('main').classList.contains('rt-motion-off')).toBe(
      true,
    );
    calls = [];
    events.next(new NavigationEnd(1, '/super/planes', '/super/planes'));
    fixture.detectChanges();
    pintar();
    pintar();
    expect(calls).toHaveLength(0);
    enabled.set(true);
    fixture.detectChanges();
    pintar();
    pintar();
    expect(calls.length).toBeGreaterThan(0);
  });

  it('cancela los fotogramas pendientes al salir del panel', () => {
    expect(frames.size).toBe(1);
    fixture.destroy();
    expect(frames.size).toBe(0);
  });
});
