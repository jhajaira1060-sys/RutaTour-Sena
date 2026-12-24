import {
  Component,
  OnDestroy,
  OnInit,
  ChangeDetectorRef,
  HostListener,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService, CurrentUser } from '../admin-layout/auth.service';
import { InactividadService } from '../admin-layout/inactividad.service';
import { SidebarSuper } from '../../shared/sidebar-super/sidebar-super';
import { Topbar } from '../../shared/topbar/topbar';
import { PanelEntrance } from '../../shared/panel-motion/panel-entrance.directive';

@Component({
  selector: 'app-super-layout',
  imports: [RouterOutlet, SidebarSuper, Topbar, PanelEntrance],
  templateUrl: './super-layout.html',
  styleUrl: '../admin-layout/admin-layout.css',
})
export class SuperLayout implements OnInit, OnDestroy {
  private inactividad = inject(InactividadService);
  protected currentUser: CurrentUser = { name: '', role: '' };
  /** Menú lateral abierto (solo se usa en pantallas pequeñas). */
  protected menuAbierto = false;

  constructor(
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.inactividad.iniciar();
    this.authService.getCurrentUser().subscribe({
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
  }

  protected abrirMenu(): void {
    this.menuAbierto = true;
  }

  @HostListener('document:keydown.escape')
  protected cerrarMenu(): void {
    this.menuAbierto = false;
  }
}
