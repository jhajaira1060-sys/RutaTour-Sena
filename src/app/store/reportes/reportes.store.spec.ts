import { reportesReducer, estadoInicialReportes, ReportesState } from './reportes.reducer';
import * as acciones from './reportes.actions';
import * as sel from './reportes.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';
import { Novedad, categoriaDeTipo } from '../../pages/reportes/reportes.modelos';

const nov = (id: number, tipo: string, extra: Partial<Novedad> = {}): Novedad => ({
  id, paquete_id: 1, viaje_id: 1, tipo, detalle: `Detalle ${id}`, fecha: `2026-10-${String(id).padStart(2, '0')}T10:00:00Z`,
  resuelta: false, paquete: 'Eje Cafetero', placa: 'ABC123', conductor: 'Carlos Peña', agencia_id: 1, agencia: 'Andes Tours',
  ...extra
});

function estado(busqueda = '', filtro = 'todos', pagina = 1, extra: Partial<ReportesState> = {}) {
  const reportes: ReportesState = {
    ...estadoInicialReportes,
    filtroCategoria: filtro,
    novedades: [
      ...Array.from({ length: 13 }, (_, i) => nov(i + 1, 'Accidente')),
      nov(20, 'Imprevisto', { detalle: 'Llanta pinchada', resuelta: true }),
      nov(21, 'Retraso', { viaje_id: null, paquete_id: 2, paquete: 'Cartagena', placa: null, conductor: null,
        agencia_id: 2, agencia: 'Caribe Viajes' }),
      nov(22, 'accidente', { viaje_id: null, paquete_id: null, paquete: null, placa: null, conductor: null,
        agencia_id: null, agencia: null })
    ],
    ...extra
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, reportes };
}

describe('store de reportes', () => {
  it('agrupa el tipo en accidente, imprevisto u otro sin importar tildes ni mayúsculas', () => {
    expect(categoriaDeTipo('ACCIDENTE de tránsito')).toBe('accidente');
    expect(categoriaDeTipo('Imprevisto')).toBe('imprevisto');
    expect(categoriaDeTipo('novedad')).toBe('otro');
  });

  it('cambia los filtros y marca error de carga', () => {
    expect(reportesReducer(estadoInicialReportes, acciones.filtrarReportes({ categoria: 'accidente' })).filtroCategoria).toBe('accidente');
    expect(reportesReducer(estadoInicialReportes, acciones.filtrarEstado({ estado: 'atendida' })).filtroEstado).toBe('atendida');
    expect(reportesReducer(estadoInicialReportes, acciones.filtrarAgencia({ agenciaId: 2 })).filtroAgencia).toBe(2);
    expect(reportesReducer(estadoInicialReportes, acciones.cargarReportesError({ mensaje: 'x' })).errorCarga).toBe('x');
  });

  it('usa paquete, bus, conductor y agencia que trae el backend, con textos si faltan', () => {
    const lista = sel.selectReportes(estado());
    const a = lista.find((r) => r.novedad.id === 1)!;
    expect([a.paquete, a.placa, a.conductor, a.agencia]).toEqual(['Eje Cafetero', 'ABC123', 'Carlos Peña', 'Andes Tours']);
    const c = lista.find((r) => r.novedad.id === 22)!;
    expect([c.paquete, c.placa, c.conductor, c.agencia]).toEqual(['Sin paquete', 'Sin bus', 'Sin conductor', 'Sin agencia']);
  });

  it('el incidente grave es el tipo accidente (RUT-86)', () => {
    const lista = sel.selectReportes(estado());
    expect(lista.find((r) => r.novedad.id === 22)!.grave).toBe(true);
    expect(lista.find((r) => r.novedad.id === 20)!.grave).toBe(false);
  });

  it('ordena de la más reciente a la más antigua y cuenta por categoría y estado', () => {
    expect(sel.selectReportes(estado())[0].novedad.id).toBe(22);
    expect(sel.selectConteoCategorias(estado())).toEqual({ todos: 16, accidente: 14, imprevisto: 1, otro: 1 });
    expect(sel.selectConteoEstados(estado())).toEqual({ todos: 16, pendiente: 15, atendida: 1 });
  });

  it('filtra por categoría y pagina de 12 en 12', () => {
    expect(sel.selectReportesFiltrados(estado('', 'imprevisto')).length).toBe(1);
    expect(sel.selectReportesDePagina(estado('', 'accidente')).length).toBe(12);
    expect(sel.selectReportesDePagina(estado('', 'accidente', 2)).length).toBe(2);
  });

  it('filtra por estado y por agencia, y lista las agencias con novedades', () => {
    expect(sel.selectReportesFiltrados(estado('', 'todos', 1, { filtroEstado: 'atendida' })).map((r) => r.novedad.id)).toEqual([20]);
    expect(sel.selectReportesFiltrados(estado('', 'todos', 1, { filtroEstado: 'pendiente' })).length).toBe(15);
    expect(sel.selectReportesFiltrados(estado('', 'todos', 1, { filtroAgencia: 2 })).map((r) => r.novedad.id)).toEqual([21]);
    expect(sel.selectConteoCategorias(estado('', 'todos', 1, { filtroAgencia: 2 })).todos).toBe(1);
    expect(sel.selectAgenciasDeReportes(estado())).toEqual([{ id: 1, nombre: 'Andes Tours' }, { id: 2, nombre: 'Caribe Viajes' }]);
  });

  it('busca por detalle, conductor, placa, paquete y agencia sin tildes ni mayúsculas', () => {
    expect(sel.selectReportesFiltrados(estado('LLANTA')).length).toBe(1);
    expect(sel.selectReportesFiltrados(estado('carlos pena')).length).toBe(14);
    expect(sel.selectReportesFiltrados(estado('abc123', 'imprevisto')).length).toBe(1);
    expect(sel.selectReportesFiltrados(estado('cartagena')).length).toBe(1);
    expect(sel.selectReportesFiltrados(estado('caribe')).length).toBe(1);
    expect(sel.selectReportesFiltrados(estado('zzz')).length).toBe(0);
  });

  it('marcar como atendida guarda lo que devolvió la API; un 403 deja el estado igual y muestra el error', () => {
    const base = estado().reportes;
    const marcando = reportesReducer(base, acciones.marcarNovedad({ id: 21, resuelta: true }));
    expect(marcando.marcandoId).toBe(21);
    const ok = reportesReducer(marcando, acciones.marcarNovedadOk({ novedad: { ...base.novedades.find((n) => n.id === 21)!, resuelta: true } }));
    expect(ok.marcandoId).toBeNull();
    expect(ok.novedades.find((n) => n.id === 21)!.resuelta).toBe(true);
    const error = reportesReducer(marcando, acciones.marcarNovedadError({ mensaje: 'Solo la agencia de la novedad puede cambiarla' }));
    expect(error.novedades.find((n) => n.id === 21)!.resuelta).toBe(false);
    expect(error.errorAccion).toBe('Solo la agencia de la novedad puede cambiarla');
  });

  it('abre y cierra el detalle con su agencia', () => {
    const abierto = { ...estado(), reportes: reportesReducer(estado().reportes, acciones.verNovedad({ id: 21 })) };
    expect(sel.selectReporteSeleccionado(abierto)?.agencia).toBe('Caribe Viajes');
    const cerrado = { ...abierto, reportes: reportesReducer(abierto.reportes, acciones.verNovedad({ id: null })) };
    expect(sel.selectReporteSeleccionado(cerrado)).toBeNull();
  });
});
