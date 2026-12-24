import { ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { API_URL } from '../../../api';
import { Destino } from '../destinos.modelos';

/** Ventana para crear o editar un destino, con subida de imagen (misma lógica que tenía destinos.ts). */
@Component({
  selector: 'app-destino-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './destino-form.html',
  styleUrl: './destino-form.css'
})
export class DestinoForm implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  /** Destino a editar; null = destino nuevo. */
  @Input() destino: Destino | null = null;
  /** Foto actual del destino (para la vista previa al editar). */
  @Input() fotoActual = '';
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formDestino: Partial<Destino> = {};
  archivoDestino: File | null = null;
  previewDestino = '';
  departamentos: string[] = [];
  guardando = false;
  error = '';

  private readonly api = API_URL;

  ngOnInit(): void {
    this.formDestino = this.destino ? { ...this.destino } : { nombre: '', departamento: '', descripcion: '' };
    this.previewDestino = this.destino ? this.fotoActual : '';
    this.cargarDepartamentos();
  }

  /** Lista de departamentos válidos: el backend rechaza cualquier otro. */
  private cargarDepartamentos(): void {
    this.http.get<{ nombre: string }[]>(`${this.api}/departamento/`).subscribe({
      next: (lista) => {
        const nombres = lista.map((departamento) => departamento.nombre);
        const actual = String(this.formDestino.departamento || '');
        if (actual && !nombres.includes(actual)) {
          nombres.push(actual);
        }
        this.departamentos = nombres.sort((a, b) => a.localeCompare(b, 'es'));
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los departamentos.';
        this.cdr.markForCheck();
      }
    });
  }

  ngOnDestroy(): void {
    this.revocarPreview();
  }

  onImagenDestino(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.revocarPreview();
    this.archivoDestino = archivo;
    this.previewDestino = archivo ? URL.createObjectURL(archivo) : this.fotoActual;
  }

  guardarDestino(): void {
    if (this.guardando) {
      return;
    }
    const json = {
      nombre: String(this.formDestino.nombre || '').trim(),
      departamento: String(this.formDestino.departamento || 'General').trim() || 'General',
      descripcion: String(this.formDestino.descripcion || '').trim() || 'Sin descripción'
    };
    const url = this.destino ? `${this.api}/destino/${this.destino.id}/` : `${this.api}/destino/`;
    const peticion = this.destino ? this.http.put<any>(url, json) : this.http.post<any>(url, json);

    this.guardando = true;
    this.error = '';
    peticion.pipe(
      switchMap((respuesta) => this.subirImagenSiHay(this.destino?.id || Number(respuesta?.id), json))
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        this.error = err?.error?.message || (this.destino ? 'No se pudo actualizar el destino.' : 'No se pudo crear el destino.');
      }
    });
  }

  private subirImagenSiHay(destinoId: number, json: { nombre: string; departamento: string; descripcion: string }) {
    if (!this.archivoDestino) {
      return of(null);
    }
    let id = destinoId;
    const seguir = id
      ? of(id)
      : this.http.get<Destino[]>(`${this.api}/destino/`).pipe(
          switchMap((lista) => {
            const hallado = (lista || []).find((d) =>
              String(d.nombre || '').trim().toLowerCase() === json.nombre.toLowerCase()
            );
            id = hallado?.id || 0;
            return of(id);
          })
        );

    return seguir.pipe(
      switchMap((destino) => {
        if (!destino || !this.archivoDestino) {
          return of(null);
        }
        const datos = new FormData();
        datos.append('nombre', json.nombre);
        datos.append('departamento', json.departamento);
        datos.append('descripcion', json.descripcion);
        datos.append('imagen', this.archivoDestino, this.archivoDestino.name);
        return this.http.patch(`${this.api}/destino/${destino}/`, datos).pipe(
          catchError(() => this.http.put(`${this.api}/destino/${destino}/`, datos)),
          catchError(() => {
            const extra = new FormData();
            extra.append('destino_id', String(destino));
            extra.append('descripcion', json.descripcion);
            extra.append('url_img', this.archivoDestino!, this.archivoDestino!.name);
            extra.append('imagen', this.archivoDestino!, this.archivoDestino!.name);
            return this.http.post(`${this.api}/imagen/`, extra);
          })
        );
      })
    );
  }

  private revocarPreview(): void {
    if (this.previewDestino.startsWith('blob:')) {
      URL.revokeObjectURL(this.previewDestino);
    }
  }
}
