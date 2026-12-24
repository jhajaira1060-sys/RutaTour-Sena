import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../api';
import {
  CONDICIONES_GENERALES,
  PERIODOS,
  Periodo,
  Plan,
  PlanApi,
  formatoPesos,
  notaPeriodo,
  planDeApi,
  precioDe,
} from './planes.datos';

export type EstadoAsiento = 'libre' | 'vendido' | 'suyo';

export interface Asiento {
  numero: number;
  estado: EstadoAsiento;
  columna: number;
  fila: number;
  orden: number;
}

const FILAS_BUS = 10;
const LIBRES = [7, 18, 22, 31, 36];

export function crearAsientos(): Asiento[] {
  const asientos: Asiento[] = [];
  let vendidos = 0;
  for (let c = 0; c < FILAS_BUS; c++) {
    for (let f = 0; f < 4; f++) {
      const numero = c * 4 + f + 1;
      const libre = LIBRES.includes(numero);
      asientos.push({
        numero,
        estado: libre ? 'libre' : 'vendido',
        columna: c + 1,
      
        fila: f < 2 ? f + 1 : f + 2,

        orden: libre ? 0 : (vendidos++ * 7) % 35,
      });
    }
  }
  return asientos;
}

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css', './landing-secciones.css'],
})
export class Landing implements OnInit {
  private http = inject(HttpClient);

  readonly planes = signal<Plan[]>([]);
  readonly cargandoPlanes = signal(true);
  readonly errorPlanes = signal('');
  readonly periodos = PERIODOS;
  readonly condicionesGenerales = CONDICIONES_GENERALES;
  readonly anio = new Date().getFullYear();

  readonly periodo = signal<Periodo>('mensual');
  readonly notaDelPeriodo = computed(() => notaPeriodo(this.periodo()));
  readonly unidadDelPeriodo = computed(() => this.periodos.find((p) => p.id === this.periodo())!.unidad);

  readonly asientos = signal<Asiento[]>(crearAsientos());
  readonly totalAsientos = FILAS_BUS * 4;
  readonly ocupados = computed(() => this.asientos().filter((a) => a.estado !== 'libre').length);
  readonly avisoAsiento = signal('Toque un asiento libre para reservarlo. Luego intente con uno vendido.');

  ngOnInit(): void {
    this.http.get<PlanApi[]>(`${API_URL}/planes/`).subscribe({
      next: (lista) => {
        this.planes.set(lista.map(planDeApi));
        this.cargandoPlanes.set(false);
      },
      error: () => {
        this.errorPlanes.set('No se pudieron cargar los paquetes.');
        this.cargandoPlanes.set(false);
      },
    });
  }

  constructor() {
    inject(Title).setTitle('Ruta Tour: venda y controle sus viajes en bus');
    inject(Meta).updateTag({
      name: 'description',
      content:
        'Software para agencias de turismo en bus en Colombia: reservas por asiento, pagos verificados y ' +
        'seguimiento del bus en tiempo real. Tres paquetes y piloto gratis de 30 días.',
    });
  }

  elegirPeriodo(periodo: Periodo): void {
    this.periodo.set(periodo);
  }

  precio(plan: Plan): string {
    return formatoPesos(precioDe(plan, this.periodo()));
  }

  descripcion(plan: Plan): string {
    return plan.para.split('|')[0].trim();
  }

  tocarAsiento(asiento: Asiento): void {
    if (asiento.estado === 'vendido') {
      this.avisoAsiento.set(`El asiento ${asiento.numero} ya está vendido. El sistema no lo vende dos veces.`);
      return;
    }
    const nuevo: EstadoAsiento = asiento.estado === 'libre' ? 'suyo' : 'libre';
    this.asientos.update((lista) => lista.map((a) => (a.numero === asiento.numero ? { ...a, estado: nuevo } : a)));
    this.avisoAsiento.set(
      nuevo === 'suyo'
        ? `Asiento ${asiento.numero} reservado. Nadie más puede tomarlo.`
        : `Asiento ${asiento.numero} liberado. Vuelve a estar disponible.`,
    );
  }

  etiquetaAsiento(asiento: Asiento): string {
    const estado = asiento.estado === 'vendido' ? 'vendido' : asiento.estado === 'suyo' ? 'reservado por usted' : 'libre';
    return `Asiento ${asiento.numero}, ${estado}`;
  }
}
