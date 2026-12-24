import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DashboardSuperService,
  StatCardSuper,
  WeeklySaleSuper,
  AgenciaResumenSuper
} from './dashboard-super.service';
import { TablaAgencias } from './tabla-agencias/tabla-agencias';
import { mensajeDeError } from '../administradores-super/administradores-super.service';

@Component({
  selector: 'app-dashboard-super',
  imports: [CommonModule, TablaAgencias],
  templateUrl: './dashboard-super.html',
  styleUrl: '../inicio-super/inicio-super.css'
})
export class DashboardSuper implements OnInit {
  protected cargando = true;
  protected stats: StatCardSuper[] = [];
  protected weeklySales: WeeklySaleSuper[] = [];
  protected maxSaleValue = 0;
  protected agencias: AgenciaResumenSuper[] = [];
  protected cargandoAgencias = true;
  protected errorAgencias = '';

  constructor(
    private dashboardSuperService: DashboardSuperService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.dashboardSuperService.getDashboardStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.stats = [];
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });

    this.dashboardSuperService.getWeeklySales().subscribe({
      next: (data) => {
        this.weeklySales = data;
        this.maxSaleValue = Math.max(...data.map((item) => item.value), 0);
        this.cdr.detectChanges();
      },
      error: () => {
        this.weeklySales = [];
        this.maxSaleValue = 0;
        this.cdr.detectChanges();
      }
    });

    this.dashboardSuperService.getAgenciasResumen().subscribe({
      next: (data) => {
        this.agencias = data;
        this.cargandoAgencias = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorAgencias = mensajeDeError(err, 'No fue posible cargar el resumen de las agencias.');
        this.cargandoAgencias = false;
        this.cdr.detectChanges();
      }
    });
  }

  protected icono(etiqueta: string): string {
    const iconos: Record<string, string> = {
      Usuarios: 'group',
      Conductores: 'badge',
      Viajeros: 'hiking',
      Pagos: 'payments'
    };
    return iconos[etiqueta] ?? 'bar_chart';
  }

  protected alturaBarra(valor: number): number {
    if (this.maxSaleValue <= 0 || valor <= 0) {
      return 4;
    }
    return Math.max(8, (valor / this.maxSaleValue) * 100);
  }
}
