import { Component, OnInit, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs/operators';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { alternarSuspension, cargarPaquetes, eliminarPaquete } from '../../../store/paquetes/paquetes.actions';
import * as sel from '../../../store/paquetes/paquetes.selectors';
import { Paquete, estaSuspendido, urlImagen, etiquetaEstado } from '../paquetes.modelos';
import { PaqueteForm } from '../paquete-form/paquete-form';
import { PaqueteRutas } from '../paquete-rutas/paquete-rutas';
import { PaquetePasajeros } from '../paquete-pasajeros/paquete-pasajeros';
import { formatearFecha } from '../../../shared/formato';

/** Página de detalle de un paquete: /admin/paquetes/:id */
@Component({
  selector: 'app-paquete-detalle',
  imports: [RouterLink, EstadoVacio, ConfirmarDialogo, PaqueteForm, PaqueteRutas, PaquetePasajeros],
  templateUrl: './paquete-detalle.html',
  styleUrl: './paquete-detalle.css'
})
export class PaqueteDetalle implements OnInit {
  etiquetaEstado = etiquetaEstado;
  formatearFecha = formatearFecha;
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private id$ = this.route.paramMap.pipe(map((params) => Number(params.get('id'))));

  paquete = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectPaquetePorId(id)))), { initialValue: null });
  destinosDelPaquete = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectDestinosDePaquete(id)))), { initialValue: [] });

  todos = this.store.selectSignal(sel.selectPaquetes);
  cargando = this.store.selectSignal(sel.selectCargandoPaquetes);
  errorCarga = this.store.selectSignal(sel.selectErrorCarga);
  errorAccion = this.store.selectSignal(sel.selectErrorAccion);
  destinos = this.store.selectSignal(sel.selectDestinos);
  agencias = this.store.selectSignal(sel.selectAgencias);
  relaciones = this.store.selectSignal(sel.selectRelaciones);
  imagenes = this.store.selectSignal(sel.selectImagenes);

  formAbierto = false;
  rutasAbierto = false;
  confirmarEliminar = false;
  aviso = '';
  imagenFallida = false;
  private eliminando = false;

  constructor() {
    // Cuando el paquete eliminado desaparece de la lista, volvemos a la cuadrícula.
    effect(() => {
      if (this.errorAccion()) {
        this.eliminando = false;
      }
      if (this.eliminando && !this.cargando() && !this.paquete()) {
        this.router.navigate(['..'], { relativeTo: this.route });
      }
    });
    effect(() => {
      const actual = this.paquete();
      void actual?.id;
      void actual?.imagen;
      this.imagenFallida = false;
    });
  }

  ngOnInit(): void {
    // Si se entra directo por la URL, el store todavía está vacío: se cargan los datos.
    if (!this.todos().length) {
      this.store.dispatch(cargarPaquetes());
    }
  }

  reintentar(): void {
    this.store.dispatch(cargarPaquetes());
  }

  imagen(paquete: Paquete): string {
    return urlImagen(paquete);
  }

  nombreAgencia(paquete: Paquete): string {
    const agencia = this.agencias().find((item) => item.id === Number(paquete.agencia_id));
    return agencia ? agencia.nombre : 'Sin agencia';
  }

  precio(paquete: Paquete): string {
    const valor = Number(paquete.precio);
    return paquete.precio && !isNaN(valor) ? `$ ${valor.toLocaleString('es-CO')}` : 'Sin precio';
  }

  suspendido(paquete: Paquete): boolean {
    return estaSuspendido(paquete);
  }

  esActivo(paquete: Paquete): boolean {
    return String(paquete.estado).toLowerCase() === 'activo';
  }

  alGuardar(aviso: string): void {
    this.formAbierto = false;
    this.aviso = aviso;
    this.store.dispatch(cargarPaquetes());
  }

  recargar(): void {
    this.store.dispatch(cargarPaquetes());
  }

  alternarSuspension(paquete: Paquete): void {
    this.store.dispatch(alternarSuspension({ paquete }));
  }

  eliminar(paquete: Paquete): void {
    this.confirmarEliminar = false;
    this.eliminando = true;
    this.store.dispatch(eliminarPaquete({ paquete }));
  }
}