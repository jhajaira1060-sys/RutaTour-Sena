import { CampoFoto } from '../../../shared/foto/foto';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CampoCelular, CampoFijo, MENSAJE_CELULAR, MENSAJE_FIJO } from '../../../shared/campo-celular/campo-celular';
import { AuthService } from '../../../layout/admin-layout/auth.service';
import { API_URL } from '../../../api';
import { DestinoBasico, Hotel } from '../hoteles.modelos';

/** Ventana para crear o editar un hotel (misma lógica que tenía hoteles.ts). */
@Component({
  selector: 'app-hotel-form',
  standalone: true,
  imports: [CampoFoto, FormsModule, CampoCelular, CampoFijo],
  templateUrl: './hotel-form.html',
  styleUrl: './hotel-form.css'
})
export class HotelForm implements OnInit {
  readonly mensajeCelular = MENSAJE_CELULAR;
  readonly mensajeFijo = MENSAJE_FIJO;

  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);

  /** Hotel a editar; null = hotel nuevo. */
  @Input() hotel: Hotel | null = null;
  @Input() destinosDisponibles: DestinoBasico[] = [];
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formHotel: Partial<Hotel> = {};
  /** Foto nueva (opcional): si hay, se envía como multipart junto con los datos. */
  foto: File | null = null;
  guardando = false;
  errorModal = '';

  /** Texto del buscador de destinos (al elegir uno, muestra solo su nombre, sin el id). */
  textoDestino = '';
  listaAbierta = false;
  indiceActivo = 0;

  private apiUrl = `${API_URL}/hospedaje/`;

  ngOnInit(): void {
    this.formHotel = this.hotel
      ? { ...this.hotel }
      : { nombre: '', destino_id: undefined, direccion: '', telefono: '', telefono_fijo: '', descripcion: '' };

    // Al editar, el buscador arranca mostrando el nombre del destino actual.
    if (this.formHotel.destino_id) {
      const actual = this.destinosDisponibles.find((d) => d.id === Number(this.formHotel.destino_id));
      this.textoDestino = actual ? actual.nombre : 'Destino actual';
    }
  }

  /** Destinos ordenados por nombre; si ya hay uno elegido se muestran todos, si no se filtran por lo escrito. */
  get destinosFiltrados(): DestinoBasico[] {
    const base = [...this.destinosDisponibles].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
    const texto = this.normalizar(this.textoDestino);
    if (this.formHotel.destino_id || !texto) {
      return base;
    }
    return base
      .filter((d) => this.normalizar(d.nombre).includes(texto))
      // Primero los que empiezan por lo escrito.
      .sort((a, b) => Number(this.normalizar(b.nombre).startsWith(texto)) - Number(this.normalizar(a.nombre).startsWith(texto)));
  }

  private normalizar(valor: string): string {
    return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  abrirLista(): void {
    this.listaAbierta = true;
    this.indiceActivo = 0;
  }

  cerrarLista(): void {
    this.listaAbierta = false;
  }

  escribirDestino(texto: string): void {
    this.textoDestino = texto;
    // Si cambia el texto, la selección anterior ya no vale: hay que elegir de la lista.
    this.formHotel.destino_id = undefined;
    this.listaAbierta = true;
    this.indiceActivo = 0;
    this.errorModal = '';
  }

  elegirDestino(destino: DestinoBasico, evento?: Event): void {
    // mousedown + preventDefault evita que el input pierda el foco antes de registrar el clic.
    evento?.preventDefault();
    this.formHotel.destino_id = destino.id;
    this.textoDestino = destino.nombre;
    this.listaAbierta = false;
    this.errorModal = '';
  }

  teclaDestino(evento: KeyboardEvent): void {
    const lista = this.destinosFiltrados;
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      this.listaAbierta = true;
      this.indiceActivo = Math.min(this.indiceActivo + 1, Math.max(lista.length - 1, 0));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      this.indiceActivo = Math.max(this.indiceActivo - 1, 0);
    } else if (evento.key === 'Enter' && this.listaAbierta) {
      // Con la lista abierta, Enter elige el destino resaltado en lugar de enviar el formulario.
      evento.preventDefault();
      const elegido = lista[this.indiceActivo];
      if (elegido) {
        this.elegirDestino(elegido);
      }
    } else if (evento.key === 'Escape') {
      this.listaAbierta = false;
    }
  }

  guardarHotel(): void {
    if (this.guardando) {
      return;
    }

    // Se arma el cuerpo con destino_id numérico
    const datos = {
      nombre: (this.formHotel.nombre || '').trim(),
      destino_id: Number(this.formHotel.destino_id),
      direccion: (this.formHotel.direccion || '').trim(),
      telefono: (this.formHotel.telefono || '').trim(),
      telefono_fijo: (this.formHotel.telefono_fijo || '').trim(),
      descripcion: (this.formHotel.descripcion || '').trim()
    };

    if (!Number.isInteger(datos.destino_id) || datos.destino_id <= 0) {
      this.errorModal = 'Selecciona un destino.';
      return;
    }

    const sesion = this.authService.getSesion();
    if (sesion.rolId === 2 && !this.destinosDisponibles.some((d) => d.id === datos.destino_id)) {
      this.errorModal = 'Selecciona un destino de la lista.';
      return;
    }

    this.guardando = true;
    this.errorModal = '';

    // Con foto va todo en multipart (el backend la valida y la guarda en Cloudinary); sin foto, JSON como antes.
    let cuerpo: FormData | typeof datos = datos;
    if (this.foto) {
      const multipart = new FormData();
      Object.entries(datos).forEach(([campo, valor]) => multipart.append(campo, String(valor ?? '')));
      multipart.append('imagen', this.foto, this.foto.name);
      cuerpo = multipart;
    }
    const peticion = this.hotel
      ? this.http.put(`${this.apiUrl}${this.hotel.id}/`, cuerpo)
      : this.http.post(this.apiUrl, cuerpo);

    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        this.errorModal = err?.error?.message || (this.hotel ? 'No se pudo actualizar el hotel.' : 'No se pudo crear el hotel.');
      }
    });
  }
}