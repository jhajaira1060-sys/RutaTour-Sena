import { afterRenderEffect, Component, computed, input, signal } from '@angular/core';
import { ChartDatum, trazarSerie } from './dashboard-chart';
import { formatearPrecio } from '../../shared/formato';

@Component({
  selector: 'app-dashboard-line-chart',
  template: `
    <div
      class="chart"
      [class.is-animated]="dibujando()"
      [class.is-pending]="animate() && !dibujando()"
    >
      <div class="chart-scale" aria-hidden="true">
        <span>{{ importe(chart().max) }}</span>
        <span>{{ importe(chart().max / 2) }}</span>
        <span>{{ importe(0) }}</span>
      </div>
      <div class="chart-plot">
        <svg
          viewBox="-8 -8 616 196"
          preserveAspectRatio="none"
          role="img"
          [attr.aria-label]="description()"
        >
          <defs>
            <linearGradient [id]="chartId()" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity="0.24" />
              <stop offset="100%" stop-color="currentColor" stop-opacity="0.01" />
            </linearGradient>
            <clipPath [id]="chartId() + '-reveal'" clipPathUnits="userSpaceOnUse">
              <rect class="chart-reveal-window" x="-8" y="-8" width="616" height="196" />
            </clipPath>
          </defs>
          <path class="chart-grid" d="M 0 0 H 600 M 0 90 H 600 M 0 180 H 600" />
          <g [attr.clip-path]="'url(#' + chartId() + '-reveal)'">
            <path
              class="chart-area"
              [attr.d]="chart().area"
              [attr.fill]="'url(#' + chartId() + ')'"
            />
            <path class="chart-line" [attr.d]="chart().line" />
          </g>
          @for (point of chart().points; track $index) {
            <circle
              class="chart-hit"
              [attr.cx]="point.x"
              [attr.cy]="point.y"
              r="14"
              tabindex="0"
              [attr.aria-label]="point.day + ': ' + importe(point.value)"
              (mouseenter)="selected.set($index)"
              (mouseleave)="selected.set(null)"
              (focus)="selected.set($index)"
              (blur)="selected.set(null)"
              (click)="selected.set($index)"
            >
              <title>{{ point.day }}: {{ importe(point.value) }}</title>
            </circle>
          }
        </svg>
        @if (selectedPoint(); as point) {
          <div class="chart-tooltip" role="status">
            {{ point.day }} · {{ importe(point.value) }}
          </div>
        }
        <div class="chart-labels" aria-hidden="true">
          @for (point of series(); track $index) {
            <span>{{ point.day }}</span>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: './dashboard-line-chart.css',
})
export class DashboardLineChart {
  readonly series = input<readonly ChartDatum[]>([]);
  readonly chartId = input.required<string>();
  readonly animate = input(false);
  readonly description = input('');
  protected readonly dibujando = signal(false);
  protected readonly selected = signal<number | null>(null);
  protected readonly chart = computed(() => trazarSerie(this.series()));
  protected readonly selectedPoint = computed(() => {
    const index = this.selected();
    return index == null ? null : this.series()[index];
  });

  constructor() {
    // Reiniciar tras pintar los datos, aunque lleguen después de la entrada del dashboard.
    afterRenderEffect((onCleanup) => {
      const enabled = this.animate();
      const line = this.chart().line;
      this.dibujando.set(false);
      if (!enabled || !line) return;
      let secondFrame = 0;
      const firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => this.dibujando.set(true));
      });
      onCleanup(() => {
        cancelAnimationFrame(firstFrame);
        cancelAnimationFrame(secondFrame);
      });
    });
  }
  protected importe(value: number): string {
    return formatearPrecio(value);
  }
}
