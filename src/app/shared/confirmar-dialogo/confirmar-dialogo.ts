import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

/** Reemplaza a confirm(): ventana propia para confirmar acciones como eliminar. */
@Component({
  selector: 'app-confirmar-dialogo',
  standalone: true,
  templateUrl: './confirmar-dialogo.html'
})
export class ConfirmarDialogo implements OnChanges {
  @Input() abierto = false;
  @Input() titulo = '¿Estás seguro?';
  @Input() mensaje = '';
  @Input() textoConfirmar = 'Confirmar';
  @Input() textoCancelar = 'Cancelar';
  /** true = el botón de confirmar se muestra en rojo (acciones destructivas). */
  @Input() peligro = true;

  @Output() confirmar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();

  constructor(private host: ElementRef<HTMLElement>) {}

  ngOnChanges(cambios: SimpleChanges): void {
    // Al abrir, el foco empieza en "Cancelar" para evitar confirmar por accidente.
    if (cambios['abierto']?.currentValue) {
      setTimeout(() => this.host.nativeElement.querySelector<HTMLButtonElement>('button')?.focus());
    }
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.abierto) {
      this.cancelar.emit();
    }
  }
}
