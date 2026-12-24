import { Component, EventEmitter, Injectable, Input, OnChanges, OnDestroy, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../api';

/** Misma regla que el backend: JPG, PNG o WEBP de máximo 5 MB (se guarda en Cloudinary). */
export const FOTO_MAX_BYTES = 5 * 1024 * 1024;
export const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

/** '' si la foto sirve; si no, el motivo para mostrar. */
export function errorFoto(archivo: File | null | undefined): string {
  if (!archivo) {
    return '';
  }
  if (!FOTO_TIPOS.includes(archivo.type)) {
    return 'La foto debe ser JPG, PNG o WEBP.';
  }
  if (archivo.size > FOTO_MAX_BYTES) {
    return 'La foto supera 5 MB.';
  }
  return '';
}

/** Sube la foto de perfil de un usuario (PUT /usuario/<id>/ multipart). El backend valida y borra la anterior. */
@Injectable({ providedIn: 'root' })
export class FotosService {
  private http = inject(HttpClient);

  subirFotoUsuario(id: number, foto: File): Observable<unknown> {
    const datos = new FormData();
    datos.append('foto', foto, foto.name);
    return this.http.put(`${API_URL}/usuario/${id}/`, datos);
  }
}

/**
 * Campo de foto reutilizable con vista previa (regla .rt-media): `<app-campo-foto [fotoActual]="url" (elegida)="..." />`.
 * Valida tipo y tamaño antes de enviar; el backend lo vuelve a validar.
 */
@Component({
  selector: 'app-campo-foto',
  standalone: true,
  template: `
    <label class="campo-foto">
      {{ etiqueta }}
      <div class="rt-media" [class.rt-media--avatar]="forma === 'avatar'">
        @if (vista) {
          <img [src]="vista" [alt]="etiqueta" />
        } @else {
          <p class="rt-media-vacia">Sin foto</p>
        }
      </div>
      <input type="file" [attr.accept]="tipos" (change)="alElegir($event)" />
      <span class="users-field-hint">JPG, PNG o WEBP de máximo 5 MB.</span>
      @if (error) {
        <small class="users-field-error">{{ error }}</small>
      }
    </label>
  `
})
export class CampoFoto implements OnChanges, OnDestroy {
  @Input() etiqueta = 'Foto (opcional)';
  @Input() fotoActual: string | null | undefined = null;
  @Input() forma: 'avatar' | 'recuadro' = 'avatar';
  /** La foto elegida y válida, o null si se quitó o no sirve. */
  @Output() elegida = new EventEmitter<File | null>();

  readonly tipos = FOTO_TIPOS.join(',');
  vista: string | null = null;
  error = '';
  private local: string | null = null;

  ngOnChanges(): void {
    if (!this.local) {
      this.vista = this.fotoActual || null;
    }
  }

  alElegir(evento: Event): void {
    const archivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.error = errorFoto(archivo);
    this.liberar();
    if (!archivo || this.error) {
      this.vista = this.fotoActual || null;
      this.elegida.emit(null);
      return;
    }
    this.local = URL.createObjectURL(archivo);
    this.vista = this.local;
    this.elegida.emit(archivo);
  }

  ngOnDestroy(): void {
    this.liberar();
  }

  private liberar(): void {
    if (this.local) {
      URL.revokeObjectURL(this.local);
      this.local = null;
    }
  }
}
