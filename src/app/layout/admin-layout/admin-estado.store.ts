import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class AdminEstadoStore {
  private readonly suspendKey = 'rutatour.usuariosSuspendidos';
  private readonly asignKey = 'rutatour.conductorPaquetes';
  private readonly busKey = 'rutatour.conductorBuses';

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  estaSuspendido(id: number): boolean {
    return this.leerIds(this.suspendKey).includes(id);
  }

  alternarSuspension(id: number): boolean {
    const ids = new Set(this.leerIds(this.suspendKey));
    if (ids.has(id)) {
      ids.delete(id);
    } else {
      ids.add(id);
    }
    this.escribirIds(this.suspendKey, [...ids]);
    return ids.has(id);
  }

  paquetesDeConductor(conductorId: number): number[] {
    return this.leerAsignaciones()[conductorId] || [];
  }

  guardarPaquetesConductor(conductorId: number, paqueteIds: number[]): void {
    const mapa = this.leerAsignaciones();
    mapa[conductorId] = [...paqueteIds];
    this.escribirJson(this.asignKey, mapa);
  }

  busDeConductor(conductorId: number): number | null {
    const mapa = this.leerMapaNumeros(this.busKey);
    const busId = mapa[conductorId];
    return busId != null ? Number(busId) : null;
  }

  guardarBusConductor(conductorId: number, busId: number | null): void {
    const mapa = this.leerMapaNumeros(this.busKey);
    if (busId == null) {
      delete mapa[conductorId];
    } else {
      mapa[conductorId] = busId;
    }
    this.escribirJson(this.busKey, mapa);
  }

  private leerIds(clave: string): number[] {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }
    try {
      const parsed = JSON.parse(localStorage.getItem(clave) || '[]');
      return Array.isArray(parsed)
        ? parsed.map((id) => Number(id)).filter((id) => !Number.isNaN(id))
        : [];
    } catch {
      return [];
    }
  }

  private escribirIds(clave: string, ids: number[]): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    localStorage.setItem(clave, JSON.stringify(ids));
  }

  private leerAsignaciones(): Record<number, number[]> {
    if (!isPlatformBrowser(this.platformId)) {
      return {};
    }
    try {
      const parsed = JSON.parse(localStorage.getItem(this.asignKey) || '{}');
      const mapa: Record<number, number[]> = {};
      Object.keys(parsed || {}).forEach((clave) => {
        const ids = Array.isArray(parsed[clave]) ? parsed[clave].map((id: unknown) => Number(id)) : [];
        mapa[Number(clave)] = ids.filter((id: number) => !Number.isNaN(id));
      });
      return mapa;
    } catch {
      return {};
    }
  }

  private leerMapaNumeros(clave: string): Record<number, number> {
    if (!isPlatformBrowser(this.platformId)) {
      return {};
    }
    try {
      const parsed = JSON.parse(localStorage.getItem(clave) || '{}');
      const mapa: Record<number, number> = {};
      Object.keys(parsed || {}).forEach((key) => {
        const valor = Number(parsed[key]);
        if (!Number.isNaN(valor)) {
          mapa[Number(key)] = valor;
        }
      });
      return mapa;
    } catch {
      return {};
    }
  }

  private escribirJson(clave: string, valor: unknown): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    localStorage.setItem(clave, JSON.stringify(valor));
  }
}
