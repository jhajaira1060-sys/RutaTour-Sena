import { afterNextRender, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Lo que el administrador ve al pagar el plan. Lo escribe el super. */
export interface CuentaEmpresa {
  banco: string;
  tipo: string;
  numero: string;
  titular: string;
}

const VACIA: CuentaEmpresa = { banco: '', tipo: '', numero: '', titular: '' };
const CLAVE = 'rutatour.cuenta-empresa';

@Injectable({ providedIn: 'root' })
export class CuentaEmpresaStore {
  private esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly cuenta = signal<CuentaEmpresa>(this.leer());

  constructor() {
    afterNextRender(() => {
      this.cuenta.set(this.leer());
      window.addEventListener('storage', (evento) => {
        if (evento.key === CLAVE) this.cuenta.set(this.leer());
      });
    });
  }

  guardar(cuenta: CuentaEmpresa): void {
    const limpia: CuentaEmpresa = {
      banco: cuenta.banco.trim(),
      tipo: cuenta.tipo.trim(),
      numero: cuenta.numero.trim(),
      titular: cuenta.titular.trim(),
    };
    this.cuenta.set(limpia);
    if (this.esNavegador) localStorage.setItem(CLAVE, JSON.stringify(limpia));
  }

  private leer(): CuentaEmpresa {
    if (!this.esNavegador) return { ...VACIA };
    try {
      const guardada = JSON.parse(localStorage.getItem(CLAVE) || '') as Partial<CuentaEmpresa>;
      return {
        banco: String(guardada.banco || ''),
        tipo: String(guardada.tipo || ''),
        numero: String(guardada.numero || ''),
        titular: String(guardada.titular || ''),
      };
    } catch {
      return { ...VACIA };
    }
  }
}
