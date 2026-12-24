import { Component, ChangeDetectorRef, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../../api';
import { Destino, ImagenDestino, Paquete, PaqueteDestino, urlImagen, urlMedia } from '../paquetes.modelos';

/** Ventana para asignar destinos a un paquete. */
@Component({
  selector: 'app-paquete-rutas',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './paquete-rutas.html',
  styleUrl: './paquete-rutas.css'
})
export class PaqueteRutas implements OnInit {
  @Input({ required: true }) paquete!: Paquete;
  @Input() destinos: Destino[] = [];
  @Input() relaciones: PaqueteDestino[] = [];
  @Input() imagenes: ImagenDestino[] = [];
  /** Se emite cuando algo cambió en el backend: el padre vuelve a cargar los datos. */
  @Output() cambiado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  destinosSeleccionados: number[] = [];
  busqueda = '';
  soloSeleccionados = false;
  private expandidos = new Set<number>();
  guardando = false;
  error = '';

  private readonly api = API_URL;

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.destinosSeleccionados = this.relaciones
      .filter((rel) => Number(rel.paquete_id) === this.paquete.id)
      .map((rel) => Number(rel.destino_id));
  }

  /** Destinos ordenados por nombre y filtrados por la búsqueda (sin tildes ni mayúsculas). */
  get destinosFiltrados(): Destino[] {
    const texto = this.normalizar(this.busqueda);
    return [...this.destinos]
      .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
      .filter((destino) => !this.soloSeleccionados || this.destinoMarcado(destino.id))
      .filter((destino) => !texto || this.normalizar(`${destino.nombre} ${destino.departamento}`).includes(texto));
  }

  private normalizar(valor: string): string {
    return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  descripcionLarga(destino: Destino): boolean {
    return String(destino.descripcion || '').length > 110;
  }

  estaExpandido(destinoId: number): boolean {
    return this.expandidos.has(destinoId);
  }

  alternarExpandido(destinoId: number, evento: Event): void {
    // El botón vive dentro de un <label>: se evita que también marque o desmarque el destino.
    evento.preventDefault();
    evento.stopPropagation();
    if (this.expandidos.has(destinoId)) {
      this.expandidos.delete(destinoId);
    } else {
      this.expandidos.add(destinoId);
    }
  }

  seleccionarVisibles(): void {
    const ids = new Set(this.destinosSeleccionados);
    this.destinosFiltrados.forEach((destino) => ids.add(destino.id));
    this.destinosSeleccionados = Array.from(ids);
  }

  limpiarSeleccion(): void {
    this.destinosSeleccionados = [];
    this.soloSeleccionados = false;
  }

  imagenDestino(destino: Destino): string {
    const foto = this.imagenes.find((imagen) => Number(imagen.destino_id) === destino.id);
    return urlMedia(foto?.url_img) || urlImagen(destino);
  }

  cerrarModalRutas(): void {
    this.cerrar.emit();
  }

  alternarDestino(destinoId: number, marcado: boolean): void {
    if (marcado) {
      this.destinosSeleccionados = [...this.destinosSeleccionados, destinoId];
      return;
    }
    this.destinosSeleccionados = this.destinosSeleccionados.filter((id) => id !== destinoId);
  }

  destinoMarcado(destinoId: number): boolean {
    return this.destinosSeleccionados.includes(destinoId);
  }

  guardarDestinos(): void {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.error = '';

    const actuales = this.relaciones.filter((rel) => Number(rel.paquete_id) === this.paquete.id);
    const seleccion = new Set(this.destinosSeleccionados);
    const eliminar = actuales.filter((rel) => rel.id > 0 && !seleccion.has(Number(rel.destino_id)));
    const existentes = new Set(actuales.map((rel) => Number(rel.destino_id)));
    const crear = this.destinosSeleccionados.filter((id) => !existentes.has(id));
    const peticiones = [
      ...crear.map((destinoId) =>
        this.http.post(`${this.api}/paquetedestino/`, { paquete_id: this.paquete.id, destino_id: destinoId })
      ),
      ...eliminar.map((rel) => this.http.delete(`${this.api}/paquetedestino/${rel.id}/`))
    ];

    if (!peticiones.length) {
      this.guardando = false;
      this.cerrar.emit();
      return;
    }

    forkJoin(peticiones).subscribe({
      next: () => {
        this.guardando = false;
        this.cambiado.emit();
        this.cerrar.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.error = 'No se pudieron guardar los destinos del paquete.';
        this.cdr.detectChanges();
      }
    });
  }
}