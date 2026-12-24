import { afterRenderEffect, Directive, ElementRef, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { PanelMotionService } from './panel-motion.service';

// Bloques compartidos por listados, dashboards, reportes, formularios y detalles.
const BLOCKS = [
  'app-page-header',
  '.dash-container > *',
  '.dash-stats-grid > *',
  '.dash-mid-grid > *',
  '.users-page > *',
  '.cards-grid > *',
  '.users-card',
  'tbody > tr',
  'section > header',
  'article',
  '.detalle-card',
  '.detalle-titulo',
  '.agencia-pestanas',
  '.rg-card',
  '.wa-form',
  'form > fieldset',
  'app-estado-vacio',
  'app-paginador',
  '.dash-bars .dash-bar',
].join(',');

@Directive({
  selector: '[appPanelEntrance]',
  host: { '[class.rt-motion-off]': '!motion.enabled()' },
})
export class PanelEntrance {
  protected readonly motion = inject(PanelMotionService);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly navigation = toSignal(
    inject(Router).events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    ),
  );

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.navigation();
      if (!this.motion.enabled()) return;

      const seen = new WeakSet<Element>();
      const running = new Set<Animation>();
      let firstFrame = 0;
      let secondFrame = 0;
      const play = () => {
        const pages = [...this.host.querySelectorAll<HTMLElement>('router-outlet + *')];
        const blocks = [...this.host.querySelectorAll<HTMLElement>(BLOCKS)];
        const eligible = (node: HTMLElement) =>
          !node.closest('[data-panel-motion="custom"]') &&
          !node.closest('[role="dialog"], [aria-modal="true"]');
        const leaves = blocks.filter(
          (node) =>
            eligible(node) && !blocks.some((other) => node !== other && node.contains(other)),
        );
        const animate = (node: HTMLElement, index: number, page = false) => {
          if (seen.has(node) || !eligible(node) || typeof node.animate !== 'function') return;
          seen.add(node);
          // El contenedor solo desvanece: no cambia el posicionamiento de mapas o diálogos fijos.
          const animation = node.animate(
            page
              ? [{ opacity: 0 }, { opacity: 1 }]
              : node.matches('.dash-bar')
                ? [
                    { transform: 'scaleY(0)', transformOrigin: 'bottom' },
                    { transform: 'scaleY(1)', transformOrigin: 'bottom' },
                  ]
                : [
                    { opacity: 0, transform: 'translateY(28px) scale(.98)' },
                    { opacity: 1, transform: 'translateY(0) scale(1)' },
                  ],
            {
              duration: page ? 450 : 850,
              delay: page ? 0 : Math.min(index, 7) * 75,
              easing: 'cubic-bezier(.2,.75,.25,1)',
              fill: 'backwards',
            },
          );
          running.add(animation);
          animation.onfinish = animation.oncancel = () => running.delete(animation);
        };
        pages.forEach((node) => animate(node, 0, true));
        leaves.forEach((node, index) => animate(node, index));
      };
      const schedule = () => {
        if (firstFrame || secondFrame) return;
        firstFrame = requestAnimationFrame(() => {
          firstFrame = 0;
          secondFrame = requestAnimationFrame(() => {
            secondFrame = 0;
            play();
          });
        });
      };
      const observer = new MutationObserver(schedule);
      observer.observe(this.host, { childList: true, subtree: true });
      schedule();
      onCleanup(() => {
        observer.disconnect();
        cancelAnimationFrame(firstFrame);
        cancelAnimationFrame(secondFrame);
        running.forEach((animation) => animation.cancel());
        running.clear();
      });
    });
  }
}
