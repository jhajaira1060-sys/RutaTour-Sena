import { Component, OnInit, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs/operators';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { cargarHoteles, eliminarHotel } from '../../../store/hoteles/hoteles.actions';
import * as sel from '../../../store/hoteles/hoteles.selectors';
import { mediaUrl } from '../../../api';
import { Hotel } from '../hoteles.modelos';
import { HotelForm } from '../hotel-form/hotel-form';

/** Página de detalle de un hotel: /admin/hoteles/:id */
@Component({
  selector: 'app-hotel-detalle',
  imports: [RouterLink, EstadoVacio, ConfirmarDialogo, HotelForm],
  templateUrl: './hotel-detalle.html',
  styleUrl: './hotel-detalle.css'
})
export class HotelDetalle implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private id$ = this.route.paramMap.pipe(map((params) => Number(params.get('id'))));

  hotel = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectHotelPorId(id)))), { initialValue: null });

  todos = this.store.selectSignal(sel.selectHoteles);
  cargando = this.store.selectSignal(sel.selectCargandoHoteles);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaHoteles);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionHoteles);
  nombresDestino = this.store.selectSignal(sel.selectNombresDestino);
  destinos = this.store.selectSignal(sel.selectDestinosHoteles);

  formAbierto = false;
  confirmarEliminar = false;
  /** true si la foto no cargó: se muestra el icono por defecto. */
  fotoFallida = false;
  private eliminando = false;

  constructor() {
    // Cuando el hotel eliminado desaparece de la lista, volvemos a la cuadrícula.
    effect(() => {
      if (this.errorAccion()) {
        this.eliminando = false;
      }
      if (this.eliminando && !this.cargando() && !this.hotel()) {
        this.router.navigate(['..'], { relativeTo: this.route });
      }
    });
  }

  ngOnInit(): void {
    // Si se entra directo por la URL, el store todavía está vacío: se cargan los datos.
    if (!this.todos().length) {
      this.store.dispatch(cargarHoteles());
    }
  }

  /** Foto del hotel (URL absoluta de Cloudinary o /media/ en local). '' = icono por defecto. */
  foto(hotel: Hotel): string {
    return mediaUrl(hotel.imagen);
  }

  reintentar(): void {
    this.store.dispatch(cargarHoteles());
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.store.dispatch(cargarHoteles());
  }

  eliminar(hotel: Hotel): void {
    this.confirmarEliminar = false;
    this.eliminando = true;
    this.store.dispatch(eliminarHotel({ hotel }));
  }
}
