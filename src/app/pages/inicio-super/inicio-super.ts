import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import {
  DashboardSuperService,
  StatCardSuper,
  AgenciaResumenSuper
} from '../dashboard-super/dashboard-super.service';
import { TablaAgencias } from '../dashboard-super/tabla-agencias/tabla-agencias';
import { mensajeDeError } from '../administradores-super/administradores-super.service';

@Component({
  selector: 'app-inicio-super',
  imports: [TablaAgencias],
  templateUrl: './inicio-super.html',
  styleUrl: './inicio-super.css'
})
export class InicioSuper implements OnInit {
  protected userName = '';
  protected cargando = true;
  protected readonly today = new Date().toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long'
  });

  protected stats: StatCardSuper[] = [];
  protected agencias: AgenciaResumenSuper[] = [];
  protected cargandoAgencias = true;
  protected errorAgencias = '';

  constructor(
    private dashboardSuperService: DashboardSuperService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.dashboardSuperService.getUserName().subscribe({
      next: (res) => {
        this.userName = res.userName;
        this.cdr.detectChanges();
      },
      error: () => {
        this.userName = '';
        this.cdr.detectChanges();
      }
    });

    this.dashboardSuperService.getInicioStats().subscribe({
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
}
