import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { API_URL } from '../../api';

interface Bus {
  id: number;
  placa: string;
  agencia_id: number;
  marca: string;
  modelo: string;
  estado: string;
}

/** Viaje EN_CURSO tal como lo devuelve /viaje/ (solo lo que usamos). */
interface ViajeEnCurso {
  id: number;
  bus_id: number;
  paquete: string;
  conductor_id: number | null;
}

/** Fila de /bus-conductor/: qué conductor está asignado a qué bus. */
interface Asignacion {
  bus_id: number;
  conductor_id: number;
}

/** Conductor de /usuario/?rol_id=3 (el backend ya filtra por agencia). */
interface Conductor {
  id: number;
  nombre_completo: string;
  telefono: string;
}

interface PuntoGps {
  lat: number;
  lng: number;
  viajeId?: number;
  velocidad: number;
  fecha: Date | null;
}

/** Un bus de la lista con su viaje en curso y su última posición, si los tiene. */
interface BusEnMapa {
  bus: Bus;
  color: string;
  viaje?: ViajeEnCurso;
  punto?: PuntoGps;
  conductor?: Conductor;
}

// Un color fijo por agencia (si hay más de 12 agencias, se repiten)
const PALETA_AGENCIAS = [
  // Empieza en azul: el rojo como primer color hacía que el único bus de una agencia pareciera una alerta.
  '#4363d8', '#f58231', '#911eb4', '#008080', '#3cb44b', '#f032e6',
  '#9a6324', '#000075', '#808000', '#e6a700', '#800000', '#e6194b'
];

@Component({
  selector: 'app-tiempo-real-mapa',
  imports: [CommonModule],
  templateUrl: './tiempo-real.html',
  styleUrl: './tiempo-real.css'
})
export class TiempoRealMapa implements OnInit, OnDestroy {
  private readonly apiUrl = API_URL;
  private mapa: any = null;
  private capaMarcadores: any = null;
  private marcadores = new Map<number, any>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private primerEncuadre = true;

  buses: BusEnMapa[] = [];
  busSeleccionadoId: number | null = null;
  esSuper = false;
  /** False si no se pudieron consultar los conductores: no se afirma que un bus no tiene conductor. */
  contactosDisponibles = true;
  cargando = true;
  error = '';
  actualizado = '';

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.esSuper = this.authService.getSesion().rolId === 1;
    this.cargarDatos();
    this.timer = setInterval(() => this.cargarDatos(), 12000);
    setTimeout(() => this.iniciarMapa(), 0);
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
    if (this.mapa) {
      this.mapa.remove();
      this.mapa = null;
    }
  }

  /** Buses con viaje en curso (con o sin señal): un recorrido por viaje, aunque compartan paquete. */
  get recorridos(): BusEnMapa[] {
    return this.buses.filter((item) => item.viaje);
  }

  get hayPosiciones(): boolean {
    return this.buses.some((item) => item.punto);
  }

  /** Mensaje del bus elegido cuando no se puede mostrar en el mapa; '' si sí se puede. */
  get avisoBus(): string {
    const item = this.buses.find((b) => b.bus.id === this.busSeleccionadoId);
    if (!item || item.punto) {
      return '';
    }
    return item.viaje
      ? `El bus ${item.bus.placa} tiene un viaje en curso, pero aún no reporta su posición.`
      : `El bus ${item.bus.placa} no tiene un viaje en curso.`;
  }

  /** Enlace para llamar al conductor. */
  enlaceLlamada(conductor: Conductor): string {
    return `tel:${this.soloDigitos(conductor.telefono)}`;
  }

  /** Enlace de WhatsApp. El teléfono se guarda sin indicativo: un celular de 10 dígitos es de Colombia (57). */
  enlaceWhatsapp(conductor: Conductor): string {
    const digitos = this.soloDigitos(conductor.telefono);
    return `https://wa.me/${digitos.length === 10 ? '57' + digitos : digitos}`;
  }

  private soloDigitos(telefono: string): string {
    return String(telefono || '').replace(/\D/g, '');
  }

  /** Lleva el mapa a la posición actual del bus y resalta su marcador. */
  seleccionarBus(item: BusEnMapa): void {
    this.busSeleccionadoId = item.bus.id;
    this.pintarMarcadores();
    if (item.punto && this.mapa) {
      this.primerEncuadre = false;
      this.mapa.setView([item.punto.lat, item.punto.lng], 15);
      document.getElementById('mapa-tiempo-real')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  private iniciarMapa(intento = 0): void {
    const L = (window as any).L;
    const contenedor = document.getElementById('mapa-tiempo-real');

    if (!L || !contenedor) {
      if (intento < 20) {
        setTimeout(() => this.iniciarMapa(intento + 1), 150);
      } else {
        this.error = 'No se pudo cargar el mapa.';
        this.cdr.detectChanges();
      }
      return;
    }

    if (this.mapa) {
      return;
    }

    try {
      this.mapa = L.map(contenedor).setView([4.5709, -74.2973], 6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(this.mapa);
      this.capaMarcadores = L.layerGroup().addTo(this.mapa);
      setTimeout(() => this.mapa?.invalidateSize(), 80);
    } catch {
      this.error = 'No se pudo iniciar el mapa.';
      this.cdr.detectChanges();
    }
  }

  private cargarDatos(): void {
    forkJoin({
      buses: this.http.get<Bus[]>(`${this.apiUrl}/bus/`).pipe(catchError(() => of(null))),
      // Último punto de cada viaje EN_CURSO de la agencia (el backend filtra por agencia).
      gps: this.http.get<unknown[]>(`${this.apiUrl}/gps/?ultimos=1`).pipe(catchError(() => of(null))),
      viajes: this.http.get<ViajeEnCurso[]>(`${this.apiUrl}/viaje/?estado=EN_CURSO`).pipe(catchError(() => of(null))),
      asignaciones: this.http.get<Asignacion[]>(`${this.apiUrl}/bus-conductor/`).pipe(catchError(() => of(null))),
      conductores: this.http.get<Conductor[]>(`${this.apiUrl}/usuario/?rol_id=3`).pipe(catchError(() => of(null)))
    }).subscribe(({ buses, gps, viajes, asignaciones, conductores }) => {
      this.cargando = false;
      // Si algo falla se avisa y se conserva lo último que se vio: un error no es "no hay buses".
      if (buses === null || gps === null || viajes === null) {
        this.error = 'No fue posible cargar la ubicación de los buses.';
        this.cdr.detectChanges();
        return;
      }

      const busesAgencia = this.filtrarPorAgencia(buses, this.authService.getSesion());
      const puntos = this.normalizarGps(gps);
      const colores = this.asignarColores(busesAgencia.map((bus) => Number(bus.agencia_id)));
      this.contactosDisponibles = asignaciones !== null && conductores !== null;

      // El seguimiento es por VIAJE: dos viajes del mismo paquete son dos buses distintos en el mapa.
      this.buses = busesAgencia.map((bus) => {
        const viaje = viajes.find((v) => v.bus_id === bus.id);
        const punto = viaje ? puntos.find((p) => p.viajeId === viaje.id) : undefined;
        // Se contacta a quien inició el viaje; si no hay viaje, al primer conductor asignado al bus.
        const conductorId = viaje?.conductor_id ?? asignaciones?.find((a) => a.bus_id === bus.id)?.conductor_id;
        const conductor = conductores?.find((c) => c.id === conductorId);
        return { bus, color: colores.get(Number(bus.agencia_id)) ?? PALETA_AGENCIAS[0], viaje, punto, conductor };
      });

      this.pintarMarcadores();
      this.error = '';
      this.actualizado = new Date().toLocaleTimeString('es-CO');
      this.cdr.detectChanges();
      setTimeout(() => this.mapa?.invalidateSize(), 80);
    });
  }

  private pintarMarcadores(): void {
    const L = (window as any).L;
    if (!this.mapa || !this.capaMarcadores || !L) {
      return;
    }

    this.capaMarcadores.clearLayers();
    this.marcadores.clear();
    const limites: [number, number][] = [];

    for (const item of this.buses) {
      if (!item.punto) {
        continue;
      }
      const { lat, lng, velocidad, fecha } = item.punto;
      const elegido = item.bus.id === this.busSeleccionadoId;
      limites.push([lat, lng]);
      const marcador = L.marker([lat, lng], {
        icon: this.iconoColor(L, item.color, elegido),
        zIndexOffset: elegido ? 1000 : 0
      })
        .bindPopup(
          `<strong>${item.bus.placa}</strong><br>${item.viaje?.paquete ?? ''}<br>` +
          `Velocidad: ${velocidad} km/h` +
          (fecha ? `<br>Último reporte: ${fecha.toLocaleTimeString('es-CO')}` : ''),
          { autoPan: false }
        )
        .addTo(this.capaMarcadores);
      this.marcadores.set(item.bus.id, marcador);
    }

    if (this.busSeleccionadoId != null) {
      this.marcadores.get(this.busSeleccionadoId)?.openPopup();
    }

    // Solo encuadra la primera vez, para no mover el mapa del usuario cada 12 s
    if (this.primerEncuadre && limites.length) {
      if (limites.length === 1) {
        this.mapa.setView(limites[0], 12);
      } else {
        this.mapa.fitBounds(limites, { padding: [40, 40] });
      }
      this.primerEncuadre = false;
    }
  }

  private iconoColor(L: any, color: string, resaltado = false): any {
    const tamano = resaltado ? 34 : 22;
    const anillo = resaltado ? '0 0 0 4px rgba(0,0,0,.35),' : '';
    return L.divIcon({
      className: '',
      html: `<div style="background:${color};width:${tamano}px;height:${tamano}px;border-radius:50%;` +
        `border:3px solid #fff;box-shadow:${anillo}0 0 5px rgba(0,0,0,.55)"></div>`,
      iconSize: [tamano, tamano],
      iconAnchor: [tamano / 2, tamano / 2],
      popupAnchor: [0, -(tamano / 2 + 1)]
    });
  }

  // Asigna un color por agencia según su orden de id: siempre es el mismo para la misma agencia
  private asignarColores(ids: number[]): Map<number, string> {
    const unicos = [...new Set(ids.filter((id) => Number.isFinite(id)))].sort((a, b) => a - b);
    const mapa = new Map<number, string>();
    unicos.forEach((id, i) => mapa.set(id, PALETA_AGENCIAS[i % PALETA_AGENCIAS.length]));
    return mapa;
  }

  private filtrarPorAgencia<T extends { agencia_id: number }>(
    lista: T[],
    sesion: { rolId: number | null; agenciaId: number | null }
  ): T[] {
    if (sesion.rolId !== 2) {
      return lista;
    }
    if (sesion.agenciaId == null) {
      return [];
    }
    return lista.filter((item) => Number(item.agencia_id) === sesion.agenciaId);
  }

  private normalizarGps(lista: unknown[]): PuntoGps[] {
    const puntos: PuntoGps[] = [];

    for (const item of lista) {
      const raw = (item || {}) as Record<string, unknown>;
      const lat = Number(raw['lat']);
      const lng = Number(raw['lng']);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        continue;
      }

      const fecha = raw['fecha'] ? new Date(String(raw['fecha'])) : null;

      puntos.push({
        lat,
        lng,
        viajeId: raw['viaje_id'] != null ? Number(raw['viaje_id']) : undefined,
        velocidad: Number(raw['velocidad'] ?? 0) || 0,
        fecha: fecha && !isNaN(fecha.getTime()) ? fecha : null
      });
    }

    return puntos;
  }
}

@Component({
  selector: 'app-tiempo-real',
  imports: [TiempoRealMapa],
  template: `
    @defer (on immediate) {
      <app-tiempo-real-mapa />
    } @placeholder {
      <section class="users-page">
        <div class="users-card users-state">Cargando mapa...</div>
      </section>
    }
  `
})
export class TiempoReal {}