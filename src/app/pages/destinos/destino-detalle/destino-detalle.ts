import { Component, OnInit, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs/operators';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { ConfirmarDialogo } from '../../../shared/confirmar-dialogo/confirmar-dialogo';
import { cargarDestinos, eliminarDestino } from '../../../store/destinos/destinos.actions';
import * as sel from '../../../store/destinos/destinos.selectors';
import { Destino, Hospedaje, fotoDestino } from '../destinos.modelos';
import { DestinoForm } from '../destino-form/destino-form';
import { DestinoHoteles } from '../destino-hoteles/destino-hoteles';

/** Página de detalle de un destino: /admin/destinos/:id */
@Component({
  selector: 'app-destino-detalle',
  imports: [RouterLink, EstadoVacio, ConfirmarDialogo, DestinoForm, DestinoHoteles],
  templateUrl: './destino-detalle.html',
  styleUrl: './destino-detalle.css'
})
export class DestinoDetalle implements OnInit {
  private store = inject(Store);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private id$ = this.route.paramMap.pipe(map((params) => Number(params.get('id'))));

  destino = toSignal(this.id$.pipe(switchMap((id) => this.store.select(sel.selectDestinoPorId(id)))), { initialValue: null });

  todos = this.store.selectSignal(sel.selectDestinosLista);
  cargando = this.store.selectSignal(sel.selectCargandoDestinos);
  errorCarga = this.store.selectSignal(sel.selectErrorCargaDestinos);
  errorAccion = this.store.selectSignal(sel.selectErrorAccionDestinos);
  hoteles = this.store.selectSignal(sel.selectHotelesDestinos);
  imagenes = this.store.selectSignal(sel.selectImagenesDestinos);

  formAbierto = false;
  hotelesAbierto = false;
  confirmarEliminar = false;
  imagenFallida = false;
  private eliminando = false;

  constructor() {
    // Cuando el destino eliminado desaparece de la lista, volvemos a la cuadrícula.
    effect(() => {
      if (this.errorAccion()) {
        this.eliminando = false;
      }
      if (this.eliminando && !this.cargando() && !this.destino()) {
        this.router.navigate(['..'], { relativeTo: this.route });
      }
    });
  }

  ngOnInit(): void {
    // Si se entra directo por la URL, el store todavía está vacío: se cargan los datos.
    if (!this.todos().length) {
      this.store.dispatch(cargarDestinos());
    }
  }

  reintentar(): void {
    this.store.dispatch(cargarDestinos());
  }

  foto(d: Destino): string {
    return fotoDestino(d, this.imagenes());
  }

  hotelesDe(d: Destino): Hospedaje[] {
    return this.hoteles().filter((h) => Number(h.destino_id) === d.id);
  }

  alGuardar(): void {
    this.formAbierto = false;
    this.hotelesAbierto = false;
    this.imagenFallida = false;
    this.store.dispatch(cargarDestinos());
  }

  eliminar(d: Destino): void {
    this.confirmarEliminar = false;
    this.eliminando = true;
    this.store.dispatch(eliminarDestino({ destino: d }));
  }
}
