import { afterNextRender, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PanelMotionService {
  private readonly state = signal(true);
  readonly enabled = this.state.asReadonly();
  private readonly storageKey = 'rutatour.panel.animations';

  constructor() {
    afterNextRender(() => {
      try {
        this.state.set(localStorage.getItem(this.storageKey) !== 'off');
      } catch {
        /* La preferencia sigue funcionando si el almacenamiento está bloqueado. */
      }
    });
  }

  toggle(): void {
    this.state.update((enabled) => !enabled);
    try {
      localStorage.setItem(this.storageKey, this.state() ? 'on' : 'off');
    } catch {
      /* Conservar la preferencia en memoria. */
    }
  }
}
