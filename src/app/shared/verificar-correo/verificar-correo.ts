import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../../api';

/** true si hay que verificar ese correo: al crear, o al editar si cambió. */
export function correoPorVerificar(correo: string, original?: string | null): boolean {
  const nuevo = String(correo || '').trim().toLowerCase();
  return !!nuevo && nuevo !== String(original || '').trim().toLowerCase();
}

/**
 * A4: envía un código de 6 dígitos al correo (Mailjet) y emite el token que exige el backend para crear la
 * cuenta o cambiar el correo. Si el correo cambia, hay que verificar de nuevo.
 *   <app-verificar-correo [correo]="form.correo" (verificado)="tokenCorreo = $event" />
 */
@Component({
  selector: 'app-verificar-correo',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="verificar-correo">
      @if (token) {
        <p class="verificar-ok" role="status">✓ Correo verificado</p>
      } @else {
        <span class="users-field-hint">Para crear la cuenta hay que comprobar el correo: enviamos un código a esa dirección.</span>
        <button type="button" class="users-btn-secondary" (click)="enviar()" [disabled]="enviando || !correoValido">
          {{ enviando ? 'Enviando…' : (enviado ? 'Reenviar código' : 'Enviar código al correo') }}
        </button>
        @if (enviado) {
          <label>
            Código recibido
            <input type="text" name="codigoCorreo" inputmode="numeric" maxlength="6" autocomplete="one-time-code"
                   [(ngModel)]="codigo" placeholder="6 dígitos" />
          </label>
          <button type="button" class="users-btn-primary" (click)="confirmar()" [disabled]="verificando || codigo.length !== 6">
            {{ verificando ? 'Verificando…' : 'Verificar código' }}
          </button>
        }
        @if (aviso) {
          <span class="users-field-hint" role="status">{{ aviso }}</span>
        }
        @if (error) {
          <small class="users-field-error" role="alert">{{ error }}</small>
        }
      }
    </div>
  `,
  styles: [`
    .verificar-correo { display: flex; flex-direction: column; gap: 0.5rem; }
    .verificar-ok { margin: 0; color: var(--rt-verde-700); font-weight: 600; font-size: 0.85rem; }
  `]
})
export class VerificarCorreo implements OnChanges {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  @Input() correo = '';
  /** Token del backend (o null si el correo cambió y hay que verificar otra vez). */
  @Output() verificado = new EventEmitter<string | null>();

  token: string | null = null;
  private correoVerificado = '';
  codigo = '';
  enviado = false;
  enviando = false;
  verificando = false;
  aviso = '';
  error = '';

  get correoValido(): boolean {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(this.correo || '').trim());
  }

  ngOnChanges(): void {
    const actual = String(this.correo || '').trim().toLowerCase();
    if (actual !== this.correoVerificado && (this.token || this.enviado)) {
      this.token = null;
      this.enviado = false;
      this.codigo = '';
      this.aviso = '';
      this.error = '';
      this.verificado.emit(null);
    }
  }

  enviar(): void {
    this.enviando = true;
    this.error = '';
    this.http.post<{ message?: string }>(`${API_URL}/verificar-correo/`, { correo: this.correo.trim() }).subscribe({
      next: (r) => {
        this.enviando = false;
        this.enviado = true;
        this.correoVerificado = this.correo.trim().toLowerCase();
        this.aviso = r?.message || 'Te enviamos un código.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.enviando = false;
        this.error = err?.error?.message || 'No se pudo enviar el código.';
        this.cdr.markForCheck();
      }
    });
  }

  confirmar(): void {
    this.verificando = true;
    this.error = '';
    this.http.post<{ token_correo?: string }>(`${API_URL}/verificar-correo/confirmar/`,
      { correo: this.correo.trim(), codigo: this.codigo.trim() }).subscribe({
      next: (r) => {
        this.verificando = false;
        this.token = r?.token_correo || null;
        this.verificado.emit(this.token);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.verificando = false;
        this.error = err?.error?.message || 'El código no coincide.';
        this.cdr.markForCheck();
      }
    });
  }
}
