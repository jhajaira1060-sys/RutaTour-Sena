import { Component, OnInit, inject, signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { contar, formatearDia, formatearPrecio } from '../../shared/formato';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { generarReporte } from '../../store/reporte-general/reporte-general.actions';
import * as sel from '../../store/reporte-general/reporte-general.selectors';
import { ReporteGeneral, fechaIso, rangoDelMes } from './reporte-general.modelos';
import { ReporteGeneralService } from './reporte-general.service';
import { forkJoin } from 'rxjs';
import * as XLSX from 'xlsx';

interface ComparativoMensual {
  etiqueta: string;
  etiquetaCorta: string;
  desde: string;
  hasta: string;
  reporte: ReporteGeneral;
}

/**
 * Reporte de operación, ventas y ocupación por rango de fechas (RUT-85, HU-W-13).
 * Súper Admin (/super/reportes-generales): todas las agencias y los totales de la plataforma.
 * Administrador (/admin/reporte-general): solo su agencia. Ambos usan el mismo cálculo del backend,
 * por eso los totales del general coinciden con la suma de los reportes de cada agencia.
 */
@Component({
  selector: 'app-reporte-general',
  imports: [PageHeader, EstadoVacio],
  templateUrl: './reporte-general.html',
  styleUrl: './reporte-general.css'
})
export class ReporteGeneralPagina implements OnInit {
  private store = inject(Store);
  private auth = inject(AuthService);
  private reporteService = inject(ReporteGeneralService);

  readonly esSuper = this.auth.getSesion().rolId === 1;

  reporte = this.store.selectSignal(sel.selectReporte);
  filas = this.store.selectSignal(sel.selectFilasReporte);
  cargando = this.store.selectSignal(sel.selectCargandoReporte);
  error = this.store.selectSignal(sel.selectErrorReporte);
  private desdeGuardado = this.store.selectSignal(sel.selectDesde);
  private hastaGuardado = this.store.selectSignal(sel.selectHasta);

  /** Rango del formulario (todavía no generado). */
  desde = '';
  hasta = '';
  errorRango = '';
  comparativoMensual = signal<ComparativoMensual[]>([]);
  cargandoComparativo = signal(false);
  errorComparativo = signal('');

  dinero = formatearPrecio;
  dia = formatearDia;
  contar = contar;

  graficoTorta(valores: number[], colores: string[]): string {
    const cantidades = valores.map((valor) => Number.isFinite(Number(valor)) ? Math.max(0, Number(valor)) : 0);
    const total = cantidades.reduce((suma, valor) => suma + valor, 0);
    if (!total) {
      return 'conic-gradient(#e5e7eb 0% 100%)';
    }

    let inicio = 0;
    const segmentos = cantidades.map((valor, indice) => {
      const fin = inicio + (valor / total) * 100;
      const segmento = `${colores[indice] || '#e5e7eb'} ${inicio}% ${fin}%`;
      inicio = fin;
      return segmento;
    });
    return `conic-gradient(${segmentos.join(', ')})`;
  }

  porcentajeParte(valor: number, total: number): number {
    return total > 0 ? Math.round((valor / total) * 100) : 0;
  }

  cantidadPendiente(total: number, completado: number): number {
    return Math.max(0, total - completado);
  }

  variacion(actual: number | string, anterior: number | string): number | null {
    const valorActual = this.numero(actual);
    const valorAnterior = this.numero(anterior);
    if (valorAnterior === 0) {
      return valorActual === 0 ? 0 : null;
    }
    return Math.round(((valorActual - valorAnterior) / Math.abs(valorAnterior)) * 100);
  }

  claseVariacion(actual: number | string, anterior: number | string): string {
    const cambio = this.variacion(actual, anterior);
    return cambio == null || cambio === 0 ? 'is-neutral' : cambio > 0 ? 'is-up' : 'is-down';
  }

  textoVariacion(actual: number | string, anterior: number | string): string {
    const cambio = this.variacion(actual, anterior);
    if (cambio == null) {
      return 'Nuevo';
    }
    return `${cambio > 0 ? '+' : ''}${cambio}%`;
  }

  maximoGrafico(metrica: 'ventas' | 'pagos' | 'salidas' | 'novedades'): number {
    const valores = this.comparativoMensual().map(({ reporte }) => {
      const totales = reporte.totales;
      switch (metrica) {
        case 'ventas': return this.numero(totales.ventas.total);
        case 'pagos': return totales.ventas.pagos_aprobados;
        case 'salidas': return totales.ocupacion.viajes;
        case 'novedades': return totales.operacion.novedades;
      }
    });
    return Math.max(0, ...valores);
  }

  anchoBarra(valor: number | string, metrica: 'ventas' | 'pagos' | 'salidas' | 'novedades'): number {
    const cantidad = this.numero(valor);
    const maximo = this.maximoGrafico(metrica);
    return cantidad > 0 && maximo > 0 ? Math.max(2, (cantidad / maximo) * 100) : 0;
  }

  anchoOcupacion(porcentaje: number): number {
    return Math.max(0, Math.min(100, this.numero(porcentaje)));
  }

  anchoAtencion(atendidas: number, total: number): number {
    return total > 0 ? Math.max(0, Math.min(100, (atendidas / total) * 100)) : 0;
  }

  private cargarComparativoMensual(): void {
    const periodos = this.periodosComparativos(new Date());
    this.cargandoComparativo.set(true);
    this.errorComparativo.set('');
    forkJoin(periodos.map((periodo) =>
      this.reporteService.cargar(periodo.desde, periodo.hasta)
    )).subscribe({
      next: (reportes) => {
        this.comparativoMensual.set(periodos.map((periodo, indice) => ({
          ...periodo,
          reporte: reportes[indice]
        })));
        this.cargandoComparativo.set(false);
      },
      error: (error) => {
        console.error('No se pudo cargar el comparativo mensual del reporte.', error);
        this.cargandoComparativo.set(false);
        this.errorComparativo.set('No se pudo cargar la comparación de los últimos 3 meses.');
      }
    });
  }

  private periodosComparativos(hoy: Date): Omit<ComparativoMensual, 'reporte'>[] {
    const diaCorte = hoy.getDate();
    return [2, 1, 0].map((mesesAtras) => {
      const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - mesesAtras, 1);
      const ultimoDia = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
      const hasta = new Date(inicio.getFullYear(), inicio.getMonth(), Math.min(diaCorte, ultimoDia));
      const etiqueta = inicio.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
      const etiquetaCorta = inicio.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });
      return {
        etiqueta: etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1),
        etiquetaCorta,
        desde: fechaIso(inicio),
        hasta: fechaIso(hasta)
      };
    });
  }

  private numero(valor: number | string): number {
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : 0;
  }

  ngOnInit(): void {
    // Al volver a la página se conserva el último rango generado; la primera vez, el mes actual.
    const actual = { desde: this.desdeGuardado(), hasta: this.hastaGuardado() };
    const rango = actual.desde && actual.hasta ? actual : rangoDelMes(new Date());
    this.desde = rango.desde;
    this.hasta = rango.hasta;
    this.generar();
    if (!this.esSuper) {
      this.cargarComparativoMensual();
    }
  }

  get titulo(): string {
    return this.esSuper ? 'Reportes generales' : 'Reporte de la agencia';
  }

  get descripcion(): string {
    return this.esSuper
      ? 'Operación, ventas y ocupación de todas las agencias en el rango que elijas.'
      : 'Operación, ventas y ocupación de tu agencia en el rango que elijas.';
  }

  generar(): void {
    if (!this.desde || !this.hasta) {
      this.errorRango = 'Elige la fecha inicial y la final.';
      return;
    }
    if (this.desde > this.hasta) {
      this.errorRango = 'La fecha inicial no puede ser posterior a la final.';
      return;
    }
    this.errorRango = '';
    this.store.dispatch(generarReporte({ desde: this.desde, hasta: this.hasta }));
  }

  descargarExcel(): void {
    const reporte = this.reporte();
    if (!reporte) return;

    const libro = XLSX.utils.book_new();
    const resumen = [
      ['RUTATOUR - REPORTE GENERAL'],
      ['Periodo', reporte.desde, reporte.hasta],
      ['Agencias', reporte.totales.agencias],
      [],
      ['VENTAS'],
      ['Ventas aprobadas', Number(reporte.totales.ventas.total)],
      ['Pagos aprobados', reporte.totales.ventas.pagos_aprobados],
      [],
      ['OCUPACION'],
      ['Porcentaje', reporte.totales.ocupacion.porcentaje],
      ['Sillas reservadas', reporte.totales.ocupacion.sillas_reservadas],
      ['Sillas ofrecidas', reporte.totales.ocupacion.sillas_ofrecidas],
      ['Salidas', reporte.totales.ocupacion.viajes],
      [],
      ['OPERACION'],
      ['Viajes programados', reporte.totales.operacion.viajes_programados],
      ['Viajes en curso', reporte.totales.operacion.viajes_en_curso],
      ['Viajes completados', reporte.totales.operacion.viajes_completados],
      ['Novedades', reporte.totales.operacion.novedades],
      ['Novedades atendidas', reporte.totales.operacion.novedades_atendidas],
      ['Incidentes graves', reporte.totales.operacion.incidentes_graves],
      ['Buses activos', reporte.totales.operacion.buses_activos],
      ['Conductores', reporte.totales.operacion.conductores],
    ];

    const hojaResumen = XLSX.utils.aoa_to_sheet(resumen);
    hojaResumen['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 18 }];
    hojaResumen['A1'].s = { font: { bold: true } };
    XLSX.utils.book_append_sheet(libro, hojaResumen, 'Resumen');

    const filas = [
      [
        'Agencia',
        'Estado',
        'Ventas',
        'Pagos aprobados',
        'Salidas',
        'Sillas reservadas',
        'Sillas ofrecidas',
        'Ocupacion (%)',
        'Viajes programados',
        'Viajes en curso',
        'Viajes completados',
        'Novedades',
        'Novedades atendidas',
        'Incidentes graves',
        'Buses activos',
        'Conductores',
      ],
      ...this.filas().map((fila) => [
        fila.agencia,
        fila.activo ? 'Activa' : 'Desactivada',
        Number(fila.ventas.total),
        fila.ventas.pagos_aprobados,
        fila.ocupacion.viajes,
        fila.ocupacion.sillas_reservadas,
        fila.ocupacion.sillas_ofrecidas,
        fila.ocupacion.porcentaje,
        fila.operacion.viajes_programados,
        fila.operacion.viajes_en_curso,
        fila.operacion.viajes_completados,
        fila.operacion.novedades,
        fila.operacion.novedades_atendidas,
        fila.operacion.incidentes_graves,
        fila.operacion.buses_activos,
        fila.operacion.conductores,
      ]),
    ];

    const hojaDetalle = XLSX.utils.aoa_to_sheet(filas);
    hojaDetalle['!cols'] = [
      { wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 16 },
      { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 14 },
      { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 14 },
      { wch: 20 }, { wch: 18 }, { wch: 14 }, { wch: 14 },
    ];
    hojaDetalle['!freeze'] = { xSplit: 1, ySplit: 1 };
    XLSX.utils.book_append_sheet(libro, hojaDetalle, 'Detalle por agencia');

    const fecha = new Date().toISOString().slice(0, 10);
    const nombre = `reporte-general_${reporte.desde}_${reporte.hasta}_${fecha}.xlsx`;
    const contenido = XLSX.write(libro, { bookType: 'xlsx', type: 'array' });
    const url = URL.createObjectURL(new Blob([contenido], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }
}
