import { FotoPerfil } from '../foto/foto-perfil';
import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, CurrentUser } from '../../layout/admin-layout/auth.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

interface NavSeccion {
  titulo: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar-super',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FotoPerfil],
  templateUrl: './sidebar-super.html',
  styleUrl: '../sidebar/sidebar.css'
})
export class SidebarSuper {
  @Input() currentUser: CurrentUser = { name: '', role: '' };
  /** En pantallas pequeñas el menú se muestra encima del contenido cuando está abierto. */
  @Input() abierto = false;
  @Output() cerrar = new EventEmitter<void>();

  @HostBinding('class.is-open') get menuAbierto(): boolean {
    return this.abierto;
  }

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  cerrarSesion(): void {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

  // Tiquetes sigue siendo exclusivo del Administrador. Novedades (RUT-86) reutiliza la página de Reportes
  // y muestra las de todas las agencias.
  secciones: NavSeccion[] = [
    {
      titulo: 'General',
      items: [
        { label: 'Inicio', icon: 'home', path: '/super/inicio-super' },
        { label: 'Dashboard', icon: 'dashboard', path: '/super/dashboard-super' },
        { label: 'Tiempo real', icon: 'location_on', path: '/super/tiempo-real' },
        { label: 'Novedades', icon: 'report', path: '/super/novedades' },
        { label: 'Reportes generales', icon: 'analytics', path: '/super/reportes-generales' }
      ]
    },
    {
      titulo: 'Plataforma',
      items: [
        { label: 'Planes', icon: 'sell', path: '/super/planes' },
        { label: 'Comprobantes', icon: 'receipt_long', path: '/super/comprobantes' },
        { label: 'Cuenta de pago', icon: 'account_balance', path: '/super/cuenta' },
        { label: 'Agencias', icon: 'apartment', path: '/super/agencias-super' },
        { label: 'Admins Agencias', icon: 'badge', path: '/super/administradores-super' },
        { label: 'Clientes', icon: 'group', path: '/super/clientes' }
      ]
    }
  ];
}
