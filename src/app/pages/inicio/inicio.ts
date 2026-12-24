import {
  afterNextRender,
  Component,
  computed,
  ChangeDetectorRef,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { formatearPrecio } from '../../shared/formato';
import { DashboardService, StatCard, WeeklySale, ActivityItem } from './dashboard.service';
import { DashboardLineChart } from './dashboard-line-chart';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PanelMotionService } from '../../shared/panel-motion/panel-motion.service';

@Component({
  selector: 'app-inicio',
  imports: [DashboardLineChart],
  templateUrl: './inicio-view.html',
  styleUrl: './inicio.css',
  host: { 'data-panel-motion': 'custom' },
})
export class Inicio implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly motion = inject(PanelMotionService);
  private readonly pintado = signal(false);
  protected readonly entradaActiva = computed(() => this.motion.enabled() && this.pintado());
  protected readonly movimientoSolicitado = this.motion.enabled;
  private frameEntrada = 0;
  protected userName = '';
  protected cargando = true;

  protected readonly today = new Date().toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
  });

  protected stats: StatCard[] = [];
  protected weeklySales: WeeklySale[] = [];
  protected totalSales = 0;
  protected ventasCargando = true;
  protected ventasError = false;
  protected recentActivity: ActivityItem[] = [];

  constructor(
    private dashboardService: DashboardService,
    private cdr: ChangeDetectorRef,
  ) {
    // Iniciar después del primer pintado evita consumir la animación durante SSR/hidratación.
    afterNextRender(() => {
      this.frameEntrada = requestAnimationFrame(() => {
        this.frameEntrada = requestAnimationFrame(() => this.pintado.set(true));
      });
    });
    this.destroyRef.onDestroy(() => {
      if (this.frameEntrada) cancelAnimationFrame(this.frameEntrada);
    });
  }

  ngOnInit(): void {
    this.dashboardService.getUserName().subscribe({
      next: (res) => {
        this.userName = res.userName;
        this.cdr.detectChanges();
      },
      error: () => {
        this.userName = '';
        this.cdr.detectChanges();
      },
    });

    this.dashboardService.getStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.stats = [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
    });

    this.cargarVentas();

    this.dashboardService.getRecentActivity().subscribe({
      next: (data) => {
        this.recentActivity = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.recentActivity = [];
        this.cdr.detectChanges();
      },
    });
  }

  protected cargarVentas(): void {
    this.ventasCargando = true;
    this.ventasError = false;
    this.dashboardService
      .getWeeklySales()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.weeklySales = data;
          this.totalSales = data.reduce((total, item) => total + item.value, 0);
          this.ventasCargando = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.weeklySales = [];
          this.totalSales = 0;
          this.ventasError = true;
          this.ventasCargando = false;
          this.cdr.detectChanges();
        },
      });
  }

  protected icono(etiqueta: string): string {
    const iconos: Record<string, string> = {
      Usuarios: 'group',
      Paquetes: 'luggage',
      Buses: 'directions_bus',
      Hospedajes: 'hotel',
    };
    return iconos[etiqueta] ?? 'bar_chart';
  }

  protected moneda(valor: number): string {
    return formatearPrecio(valor);
  }
}
