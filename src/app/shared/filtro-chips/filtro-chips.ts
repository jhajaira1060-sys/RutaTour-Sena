import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface OpcionFiltro {
  valor: string;
  etiqueta: string;
  total: number;
}

/** Fila de botones para filtrar una lista por categoría (ej. Todos / Pendientes / Aprobados). */
@Component({
  selector: 'app-filtro-chips',
  standalone: true,
  templateUrl: './filtro-chips.html',
  styleUrl: './filtro-chips.css'
})
export class FiltroChips {
  @Input() opciones: OpcionFiltro[] = [];
  @Input() valor = '';
  @Output() cambiar = new EventEmitter<string>();
}
