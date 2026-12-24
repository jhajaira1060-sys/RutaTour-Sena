import { FotoPerfil } from '../foto/foto-perfil';
import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, HostBinding, Input, Output, PLATFORM_ID, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, CurrentUser } from '../../layout/admin-layout/auth.service';
import { BiometriaService } from '../../login/biometria.service';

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
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FotoPerfil],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class Sidebar {
  @Input() currentUser: CurrentUser = { name: '', role: '' };
  /** En pantallas pequeñas el menú se muestra encima del contenido cuando está abierto. */
  @Input() abierto = false;
  @Output() cerrar = new EventEmitter<void>();

  @HostBinding('class.is-open') get menuAbierto(): boolean {
    return this.abierto;
  }

  biometriaDisponible = false;
  etiquetaBiometria = '';
  activandoBiometria = false;
  mensajeBiometria = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private biometria: BiometriaService,
    private cdr: ChangeDetectorRef
  ) {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }
    void this.biometria.haySensor().then((hay) => {
      this.biometriaDisponible = hay;
      this.etiquetaBiometria = this.biometria.etiqueta();
      this.cdr.detectChanges();
    });
  }

  cerrarSesion(): void {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

  /** Guarda la llave de este equipo. La próxima vez el login puede entrar sin contraseña. */
  activarEquipo(): void {
    if (this.activandoBiometria) {
      return;
    }
    this.activandoBiometria = true;
    this.mensajeBiometria = '';
    this.biometria.activar().subscribe({
      next: () => {
        this.activandoBiometria = false;
        this.mensajeBiometria = 'Listo. La próxima vez puedes entrar con ' + this.etiquetaBiometria + '.';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.activandoBiometria = false;
        this.mensajeBiometria = err?.name === 'InvalidStateError'
          ? 'Este equipo ya está activado.'
          : (err?.error?.message || 'No se pudo activar este equipo.');
        this.cdr.detectChanges();
      }
    });
  }

  secciones: NavSeccion[] = [
    {
      titulo: 'General',
      items: [
        { label: 'Inicio', icon: 'home', path: '/admin/inicio' },
        { label: 'Tiempo real', icon: 'schedule', path: '/admin/tiempo-real' }
      ]
    },
    {
      titulo: 'Operación',
      items: [
        { label: 'Paquetes', icon: 'route', path: '/admin/paquetes' },
        { label: 'Buses', icon: 'directions_bus', path: '/admin/buses' },
        { label: 'Conductores', icon: 'badge', path: '/admin/conductores' },
        { label: 'Hoteles', icon: 'hotel', path: '/admin/hoteles' },
        { label: 'Destinos', icon: 'map', path: '/admin/destinos' }
      ]
    },
    {
      titulo: 'Gestión',
      items: [
        { label: 'Tiquetes', icon: 'confirmation_number', path: '/admin/tiquetes' },
        { label: 'Mi plan', icon: 'payments', path: '/admin/membresia' },
        { label: 'Reportes', icon: 'report', path: '/admin/reportes' },
        { label: 'Reporte de la agencia', icon: 'analytics', path: '/admin/reporte-general' }
      ]
    },
    {
      titulo: 'Usuarios',
      items: [{ label: 'Usuarios', icon: 'group', path: '/admin/usuarios' }]
    }
  ];
}
