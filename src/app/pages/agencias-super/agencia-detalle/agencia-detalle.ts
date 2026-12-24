import { Component, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { mensajeDeError } from '../../administradores-super/administradores-super.service';
import { AgenciaContexto } from '../agencia-contexto.service';
import { AgenciasSuperService } from '../agencias-super.service';

/** Detalle de una agencia: /super/agencias-super/:agenciaId. Cada pestaña es una ruta hija. */
@Component({
  selector: 'app-agencia-detalle',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, EstadoVacio],
  templateUrl: './agencia-detalle.html',
  styleUrls: ['../../buses/bus-detalle/bus-detalle.css', './agencia-detalle.css']
})
export class AgenciaDetalle implements OnDestroy {
  private route = inject(ActivatedRoute);
  private servicio = inject(AgenciasSuperService);
  contexto = inject(AgenciaContexto);

  cargando = signal(true);
  errorCarga = signal('');

  pestanas = [
    { ruta: 'datos', texto: 'Datos' },
    { ruta: 'administradores', texto: 'Administradores' },
    { ruta: 'conductores', texto: 'Conductores' },
    { ruta: 'buses', texto: 'Buses' },
    { ruta: 'paquetes', texto: 'Paquetes' },
    { ruta: 'destinos', texto: 'Destinos' },
    { ruta: 'hoteles', texto: 'Hoteles' },
    { ruta: 'viajes', texto: 'Viajes y reservas' },
    { ruta: 'tiquetes', texto: 'Tiquetes' }
  ];

  constructor() {
    // Se fija en el constructor: las pestañas (rutas hijas) se crean después y ya lo encuentran.
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.contexto.id.set(Number(params.get('agenciaId')));
      this.cargar();
    });
  }

  ngOnDestroy(): void {
    this.contexto.limpiar();
  }

  cargar(): void {
    const id = this.contexto.id();
    if (id == null) {
      return;
    }
    this.cargando.set(true);
    this.errorCarga.set('');
    this.servicio.obtener(id).subscribe({
      next: (agencia) => {
        this.contexto.agencia.set(agencia);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(mensajeDeError(err, 'No fue posible cargar la agencia.'));
        this.cargando.set(false);
      }
    });
  }
}
