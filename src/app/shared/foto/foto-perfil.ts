import { ChangeDetectorRef, Component, Input, inject } from '@angular/core';
import { CurrentUser } from '../../layout/admin-layout/auth.service';
import { FOTO_TIPOS, FotosService, errorFoto } from './foto';

/**
 * Avatar del usuario en el menú lateral (Admin y Súper Admin). Al tocarlo se elige una foto nueva y se sube
 * a su propio perfil (Cloudinary). Sin foto muestra la inicial, como antes.
 */
@Component({
  selector: 'app-foto-perfil',
  standalone: true,
  template: `
    <label class="foto-perfil" [title]="aviso || 'Cambiar mi foto'">
      @if (url) {
        <img [src]="url" [alt]="usuario.name" />
      } @else {
        {{ usuario.name.charAt(0) }}
      }
      <input type="file" hidden [attr.accept]="tipos" (change)="cambiar($event)" [disabled]="subiendo" />
    </label>
  `,
  styles: [`
    :host { display: contents; }
    .foto-perfil { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; overflow: hidden; cursor: pointer; }
    .foto-perfil img { width: 100%; height: 100%; object-fit: cover; display: block; }
  `]
})
export class FotoPerfil {
  private fotos = inject(FotosService);
  private cdr = inject(ChangeDetectorRef);

  @Input() usuario: CurrentUser = { name: '', role: '' };
  readonly tipos = FOTO_TIPOS.join(',');
  subiendo = false;
  aviso = '';
  private nueva: string | null = null;

  get url(): string | null {
    return this.nueva ?? this.usuario.foto ?? null;
  }

  cambiar(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo || !this.usuario.id) {
      return;
    }
    this.aviso = errorFoto(archivo);
    if (this.aviso) {
      this.cdr.markForCheck();
      return;
    }
    this.subiendo = true;
    this.fotos.subirFotoUsuario(this.usuario.id, archivo).subscribe({
      next: () => {
        this.nueva = URL.createObjectURL(archivo);
        this.subiendo = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.aviso = String(err?.error?.message || 'No se pudo cambiar la foto.');
        this.subiendo = false;
        this.cdr.markForCheck();
      }
    });
  }
}
