import { paquetesReducer, estadoInicialPaquetes, PaquetesState } from './paquetes.reducer';
import * as acciones from './paquetes.actions';
import * as sel from './paquetes.selectors';
import { estaSuspendido, urlMedia } from '../../pages/paquetes/paquetes.modelos';
import { estadoInicialUi } from '../ui/ui.reducer';

const paquete = (id: number, nombre: string, estado = 'activo', descripcion = '') => ({
  id, nombre, estado, descripcion, agencia_id: 1, duracion_estimada: '', fecha_creacion: '2026-01-01', precio: '100000'
});

function estadoConPaquetes(busqueda = '', pagina = 1) {
  const paquetes: PaquetesState = {
    ...estadoInicialPaquetes,
    paquetes: Array.from({ length: 25 }, (_, i) => paquete(i + 1, `Paquete ${i + 1}`)).concat([
      paquete(100, 'Eje Cafetero', 'activo', 'Tour por Salento'),
      paquete(101, 'Cartagena', 'suspendido')
    ]),
    destinos: [{ id: 7, nombre: 'Salento', departamento: 'Quindío', descripcion: '' }],
    relaciones: [{ id: 1, paquete_id: 100, destino_id: 7 }],
    imagenes: [{ id: 1, url_img: '/media/salento.jpg', destino_id: 7 }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, paquetes };
}

describe('store de paquetes', () => {
  it('cargar pone cargando y limpia errores', () => {
    const e = paquetesReducer({ ...estadoInicialPaquetes, errorCarga: 'x' }, acciones.cargarPaquetes());
    expect(e.cargando).toBe(true);
    expect(e.errorCarga).toBe('');
  });

  it('cargarOk guarda los datos y termina la carga', () => {
    const datos = { ...estadoInicialPaquetes, paquetes: [paquete(1, 'A')] };
    const e = paquetesReducer({ ...estadoInicialPaquetes, cargando: true }, acciones.cargarPaquetesOk({ datos }));
    expect(e.paquetes.length).toBe(1);
    expect(e.cargando).toBe(false);
  });

  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialPaquetes, paquetes: [paquete(1, 'A')] };
    const e = paquetesReducer(base, acciones.accionPaqueteError({ mensaje: 'fallo' }));
    expect(e.paquetes.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    const s = estadoConPaquetes();
    expect(sel.selectPaquetesDePagina(s).length).toBe(12);
    expect(sel.selectPaquetesDePagina(estadoConPaquetes('', 3) as any).length).toBe(3);
  });

  it('busca ignorando mayúsculas y tildes, y también por descripción', () => {
    expect(sel.selectPaquetesFiltrados(estadoConPaquetes('  EJE cafetero ')).length).toBe(1);
    expect(sel.selectPaquetesFiltrados(estadoConPaquetes('salento')).length).toBe(1);
    expect(sel.selectPaquetesFiltrados(estadoConPaquetes('suspendido')).length).toBe(1);
    expect(sel.selectPaquetesFiltrados(estadoConPaquetes('zzz')).length).toBe(0);
  });

  it('cuenta destinos por paquete y arma la foto desde /imagen/', () => {
    const s = estadoConPaquetes();
    expect(sel.selectCantidadDestinos(s)[100]).toBe(1);
    const destinos = sel.selectDestinosDePaquete(100)(s);
    expect(destinos[0].destino.nombre).toBe('Salento');
    expect(destinos[0].imagen).toContain('/media/salento.jpg');
    expect(sel.selectDestinosDePaquete(1)(s).length).toBe(0);
  });

  it('modelos: suspendido y urlMedia', () => {
    expect(estaSuspendido(paquete(1, 'A', 'Suspendido'))).toBe(true);
    expect(urlMedia('')).toBe('');
    expect(urlMedia('https://x.com/a.png')).toBe('https://x.com/a.png');
    expect(urlMedia('/media/a.png')).toContain('/media/a.png');
  });
});
