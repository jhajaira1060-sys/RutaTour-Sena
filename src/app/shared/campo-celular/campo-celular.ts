import { Directive, ElementRef, HostListener, inject } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

/** Celular de Colombia: 10 dígitos y empieza por 3. Es la misma regla que valida el backend. */
export const MENSAJE_CELULAR = 'El celular debe tener 10 dígitos y empezar por 3.';

export function esCelular(valor: unknown): boolean {
  return /^3\d{9}$/.test(String(valor ?? '').trim());
}

/**
 * Campo de celular reutilizable: `<input appCelular name="telefono" [(ngModel)]="..." />`.
 * Solo deja escribir dígitos (máximo 10), abre el teclado numérico y marca el error
 * `celular` en el ngModel si no cumple la regla (vacío lo decide `required`).
 */
@Directive({
  selector: 'input[appCelular]',
  standalone: true,
  host: {
    type: 'tel',
    inputmode: 'numeric',
    maxlength: '10',
    autocomplete: 'tel-national',
    placeholder: '3001234567'
  },
  providers: [{ provide: NG_VALIDATORS, useExisting: CampoCelular, multi: true }]
})
export class CampoCelular implements Validator {
  private elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);

  @HostListener('input')
  limpiar(): void {
    const campo = this.elemento.nativeElement;
    const limpio = campo.value.replace(/\D/g, '').slice(0, 10);
    if (limpio !== campo.value) {
      campo.value = limpio;
      // ngModel vuelve a leer el valor ya limpio.
      campo.dispatchEvent(new Event('input'));
    }
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '').trim();
    return !valor || esCelular(valor) ? null : { celular: true };
  }
}

/** Teléfono fijo de Colombia: 10 dígitos que empiezan por 60 + indicativo (6012345678). Es opcional. */
export const MENSAJE_FIJO = 'El teléfono fijo debe tener 10 dígitos y empezar por 60 (por ejemplo 6012345678).';

export function esFijo(valor: unknown): boolean {
  return /^60\d{8}$/.test(String(valor ?? '').trim());
}

/** Campo de teléfono fijo opcional: `<input appFijo name="telefono_fijo" [(ngModel)]="..." />`. */
@Directive({
  selector: 'input[appFijo]',
  standalone: true,
  host: {
    type: 'tel',
    inputmode: 'numeric',
    maxlength: '10',
    autocomplete: 'tel-national',
    placeholder: '6012345678 (opcional)'
  },
  providers: [{ provide: NG_VALIDATORS, useExisting: CampoFijo, multi: true }]
})
export class CampoFijo implements Validator {
  private elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);

  @HostListener('input')
  limpiar(): void {
    const campo = this.elemento.nativeElement;
    const limpio = campo.value.replace(/\D/g, '').slice(0, 10);
    if (limpio !== campo.value) {
      campo.value = limpio;
      campo.dispatchEvent(new Event('input'));
    }
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '').trim();
    return !valor || esFijo(valor) ? null : { fijo: true };
  }
}
