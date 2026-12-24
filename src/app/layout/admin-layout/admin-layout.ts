import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService, CurrentUser } from './auth.service';
import { InactividadService } from './inactividad.service';
import { NotificacionesService } from '../../pages/notificaciones/notificaciones.service';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { Topbar } from '../../shared/topbar/topbar';
import { PanelEntrance } from '../../shared/panel-motion/panel-entrance.directive';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Sidebar, Topbar, PanelEntrance],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayout implements OnInit, OnDestroy {
  private inactividad = inject(InactividadService);
  private notificaciones = inject(NotificacionesService);
  protected currentUser: CurrentUser = { name: '', role: '' };
  /** Menú lateral abierto (solo se usa en pantallas pequeñas). */
  protected menuAbierto = false;

  constructor(
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.inactividad.iniciar();
    this.notificaciones.iniciar();
    this.authService.getCurrentUser().subscribe({
      // Igual que en SuperLayout: sin detectChanges el nombre y el avatar del menú quedaban vacíos.
      next: (user) => {
        this.currentUser = user;
        this.cdr.detectChanges();
      },
      error: () => {
        this.currentUser = { name: '', role: '' };
        this.cdr.detectChanges();
      },
    });
  }

  ngOnDestroy(): void {
    this.inactividad.detener();
    this.notificaciones.detener();
  }

  protected abrirMenu(): void {
    this.menuAbierto = true;
  }

  @HostListener('document:keydown.escape')
  protected cerrarMenu(): void {
    this.menuAbierto = false;
  }
}
