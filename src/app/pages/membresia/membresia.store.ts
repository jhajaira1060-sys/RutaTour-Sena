import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../api';
import { isPlatformBrowser } from '@angular/common';
import { Periodo } from '../landing/planes.datos';

export type EstadoSolicitud = 'validando' | 'aprobado' | 'rechazado';

/** Comprobante de membresía y resultado de su revisión. */
export interface SolicitudPlan {
  id: string;
  agenciaId: string;
  agencia: string;
  planId: number;
  planNombre: string;
  planDescripcion: string;
  periodo: Periodo;
  precio: number;
  comprobante: string;
  archivo: string;
  estado: EstadoSolicitud;
  motivo: string;
  creadaEn: string;
  iniciaEl: string | null;
  venceEl: string | null;
}

const CLAVE = 'rutatour.solicitudes-plan';

@Injectable({ providedIn: 'root' })
export class MembresiaStore {
  private esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private http = inject(HttpClient);
  private locales = signal<SolicitudPlan[]>(this.leer());
  private remotas = signal<SolicitudPlan[]>([]);
  private carga = 0;
  readonly solicitudes = computed(() => [...this.remotas(), ...this.locales()]);

  async cargarRemotas(): Promise<SolicitudPlan[]> {
    const carga = ++this.carga;
    const lista = await firstValueFrom(this.http.get<SolicitudPlan[]>(`${API_URL}/solicitudes-plan/`));
    if (carga === this.carga) this.remotas.set(lista);
    return lista;
  }

  limpiarRemotas(): void {
    ++this.carga;
    this.remotas.set([]);
  }

  async enviarRemota(agenciaId: string, planId: number, periodo: Periodo, archivo: File): Promise<void> {
    const datos = new FormData();
    datos.append('agencia_id', agenciaId);
    datos.append('plan_id', String(planId));
    datos.append('periodo', periodo);
    datos.append('comprobante', archivo);
    this.actualizarRemota(await firstValueFrom(this.http.post<SolicitudPlan>(`${API_URL}/solicitudes-plan/`, datos)));
  }

  async decidirRemota(id: string, estado: 'aprobado' | 'rechazado', motivo: string): Promise<void> {
    const accion = estado === 'aprobado' ? 'aprobar' : 'rechazar';
    const cuerpo = accion === 'rechazar' ? { motivo } : {};
    this.actualizarRemota(await firstValueFrom(
      this.http.post<SolicitudPlan>(`${API_URL}/solicitudes-plan/${id}/${accion}/`, cuerpo),
    ));
  }

  private actualizarRemota(solicitud: SolicitudPlan): void {
    ++this.carga;
    const id = String(solicitud.id);
    this.remotas.update((lista) => [solicitud, ...lista.filter((actual) => String(actual.id) !== id)]
      .sort((a, b) => Number(b.id) - Number(a.id)));
  }

  constructor() {
    if (!this.esNavegador) return;
    window.addEventListener('storage', (evento) => {
      if (evento.key === CLAVE) this.locales.set(this.leer());
    });
  }

  ultima(agenciaId: string): SolicitudPlan | null {
    return this.solicitudes().find((solicitud) => solicitud.agenciaId === agenciaId) ?? null;
  }

  enviar(datos: Omit<SolicitudPlan, 'id' | 'estado' | 'motivo' | 'creadaEn' | 'iniciaEl' | 'venceEl'>): SolicitudPlan {
    const solicitud: SolicitudPlan = {
      ...datos,
      id: crypto.randomUUID(),
      estado: 'validando',
      motivo: '',
      creadaEn: new Date().toISOString(),
      iniciaEl: null,
      venceEl: null,
    };
    this.guardar([solicitud, ...this.locales()]);
    return solicitud;
  }

  aprobar(id: string): void {
    const hoy = new Date();
    this.guardar(this.locales().map((solicitud) => {
      if (solicitud.id !== id || solicitud.estado !== 'validando') return solicitud;
      return { ...solicitud, estado: 'aprobado', motivo: '', iniciaEl: fechaIso(hoy), venceEl: fechaIso(sumarPeriodo(hoy, solicitud.periodo)) };
    }));
  }

  rechazar(id: string, motivo: string): void {
    this.guardar(this.locales().map((solicitud) => (
      solicitud.id === id && solicitud.estado === 'validando'
        ? { ...solicitud, estado: 'rechazado', motivo: motivo.trim() }
        : solicitud
    )));
  }

  private leer(): SolicitudPlan[] {
    if (!this.esNavegador) return [];
    try {
      const guardadas = JSON.parse(localStorage.getItem(CLAVE) || '[]') as SolicitudPlan[];
      return Array.isArray(guardadas) ? guardadas : [];
    } catch {
      return [];
    }
  }

  private guardar(lista: SolicitudPlan[]): void {
    if (this.esNavegador) localStorage.setItem(CLAVE, JSON.stringify(lista));
    this.locales.set(lista);
  }
}

export function fechaIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function sumarPeriodo(inicio: Date, periodo: Periodo): Date {
  const fin = new Date(inicio);
  if (periodo === 'mensual') fin.setMonth(fin.getMonth() + 1);
  else if (periodo === 'trimestral') fin.setMonth(fin.getMonth() + 3);
  else fin.setFullYear(fin.getFullYear() + 1);
  return fin;
}

/**
 * Planes aprobados que vencen mañana. Una agencia cuenta por su membresía más reciente.
 * Si se pasa agenciaId, solo devuelve la de ese administrador.
 */
export function avisosPorVencer(solicitudes: SolicitudPlan[], agenciaId?: string, hoy = new Date()): SolicitudPlan[] {
  const manana = fechaIso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1));
  const vistas = new Set<string>();
  const avisos: SolicitudPlan[] = [];
  for (const solicitud of solicitudes) {
    if (agenciaId != null && solicitud.agenciaId !== agenciaId) continue;
    if (vistas.has(solicitud.agenciaId) || solicitud.estado !== 'aprobado') continue;
    vistas.add(solicitud.agenciaId);
    if (solicitud.venceEl === manana) avisos.push(solicitud);
  }
  return avisos;
}

/** 22 de noviembre de 2026, a partir de una fecha YYYY-MM-DD. */
export function fechaLarga(iso: string | null): string {
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}
