import { usuariosReducer, estadoInicialUsuarios, UsuariosState } from './usuarios.reducer';
import * as acciones from './usuarios.actions';
import * as sel from './usuarios.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';
import { Usuario } from '../../pages/usuarios/usuarios.service';

const usuario = (id: number, nombre: string, extra: Partial<Usuario> = {}): Usuario => ({
  id,
  nombre_completo: nombre,
  agencia_id: 1,
  rol_id: 3,
  tipo_documento: 'CC',
  numero_documento: `100${id}`,
  correo: `u${id}@correo.com`,
  telefono: '300',
  ...extra
});

function estado(busqueda = '', pagina = 1) {
  const usuarios: UsuariosState = {
    ...estadoInicialUsuarios,
    usuarios: Array.from({ length: 13 }, (_, i) => usuario(i + 1, `Persona ${i + 1}`)).concat([
      usuario(50, 'José Ñandú', { rol_id: 2, agencia_id: 2, activo: false })
    ]),
    roles: [{ id: 2, nombre: 'Administrador' }, { id: 3, nombre: 'Conductor' }],
    agencias: [{ id: 1, nombre: 'Viajes Sol' }, { id: 2, nombre: 'Rutas Andes' }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, usuarios };
}

describe('store de usuarios', () => {
  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialUsuarios, usuarios: [usuario(1, 'A')] };
    const e = usuariosReducer(base, acciones.accionUsuarioError({ mensaje: 'fallo' }));
    expect(e.usuarios.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectUsuariosDePagina(estado()).length).toBe(12);
    expect(sel.selectUsuariosDePagina(estado('', 2)).length).toBe(2);
  });

  it('busca por nombre, correo, rol, agencia y estado sin tildes ni mayúsculas', () => {
    expect(sel.selectUsuariosFiltrados(estado(' JOSE nandu ')).length).toBe(1);
    expect(sel.selectUsuariosFiltrados(estado('u5@correo')).length).toBe(1);
    expect(sel.selectUsuariosFiltrados(estado('administrador')).length).toBe(1);
    expect(sel.selectUsuariosFiltrados(estado('rutas andes')).length).toBe(1);
    expect(sel.selectUsuariosFiltrados(estado('suspendido')).length).toBe(1);
    expect(sel.selectUsuariosFiltrados(estado('conductor')).length).toBe(13);
    expect(sel.selectUsuariosFiltrados(estado('zzz')).length).toBe(0);
  });
});
