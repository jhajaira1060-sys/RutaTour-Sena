import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Cantidad de tarjetas por página en las cuadrículas. */
export const TAMANO_PAGINA = 12;

export function totalDePaginas(total: number, tamano: number = TAMANO_PAGINA): number {
  return Math.max(1, Math.ceil(total / tamano));
}

/** Devuelve solo los elementos de la página pedida (la página se corrige si se sale del rango). */
export function paginar<T>(items: T[], pagina: number, tamano: number = TAMANO_PAGINA): T[] {
  const actual = Math.min(Math.max(1, pagina), totalDePaginas(items.length, tamano));
  return items.slice((actual - 1) * tamano, actual * tamano);
}

/** Números a mostrar en el paginador: 1 … 4 5 6 … 20 */
export function numerosDePagina(actual: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const visibles = [...new Set([1, total, actual - 1, actual, actual + 1])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const resultado: Array<number | '...'> = [];
  visibles.forEach((n, i) => {
    if (i > 0 && n - visibles[i - 1] > 1) {
      resultado.push('...');
    }
    resultado.push(n);
  });
  return resultado;
}

@Component({
  selector: 'app-paginador',
  standalone: true,
  templateUrl: './paginador.html'
})
export class Paginador {
  /** Cantidad total de registros (ya filtrados por la búsqueda). */
  @Input() total = 0;
  @Input() pagina = 1;
  @Input() tamano = TAMANO_PAGINA;
  @Output() cambiar = new EventEmitter<number>();

  get totalPaginas(): number {
    return totalDePaginas(this.total, this.tamano);
  }

  get paginaActual(): number {
    return Math.min(Math.max(1, this.pagina), this.totalPaginas);
  }

  get numeros(): Array<number | '...'> {
    return numerosDePagina(this.paginaActual, this.totalPaginas);
  }

  ir(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas && pagina !== this.paginaActual) {
      this.cambiar.emit(pagina);
    }
  }
}
