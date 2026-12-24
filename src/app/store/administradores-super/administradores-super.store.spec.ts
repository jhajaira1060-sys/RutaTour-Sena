import { administradoresSuperReducer, estadoInicialAdministradores, AdministradoresSuperState } from './administradores-super.reducer';
import * as acciones from './administradores-super.actions';
import * as sel from './administradores-super.selectors';
import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, of, throwError } from 'rxjs';
import { AdministradoresSuperEffects } from './administradores-super.effects';
import { AdministradoresSuperService } from '../../pages/administradores-super/administradores-super.service';
import { estadoInicialUi } from '../ui/ui.reducer';

const admin = (id: number, nombre: string, agencia_id: number | null = 1) => ({
  id, nombre_completo: nombre, agencia_id, rol_id: 2, tipo_documento: 'CC',
  numero_documento: `100${id}`, correo: `ad${id}@x.co`, telefono: '300'
});

function estado(busqueda = '', filtroAgenciaId: number | null = null, pagina = 1) {
  const administradoresSuper: AdministradoresSuperState = {
    ...estadoInicialAdministradores,
    filtroAgenciaId,
    administradores: [
      ...Array.from({ length: 13 }, (_, i) => admin(i + 1, `Admin ${i + 1}`)),
      admin(50, 'José Ñandú', 2),
      admin(51, 'Sin Agencia', null)
    ],
    agencias: [{ id: 1, nombre: 'Viajes Sol' }, { id: 2, nombre: 'Rutas Andes' }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, administradoresSuper };
}

describe('store de administradores (súper admin)', () => {
  it('guarda el filtro de agencia y un error de acción no borra la lista', () => {
    const e = administradoresSuperReducer(estadoInicialAdministradores, acciones.filtrarPorAgencia({ agenciaId: 2 }));
    expect(e.filtroAgenciaId).toBe(2);
    const base = { ...estadoInicialAdministradores, administradores: [admin(1, 'A')] };
    const e2 = administradoresSuperReducer(base, acciones.accionAdministradorError({ mensaje: 'fallo' }));
    expect(e2.administradores.length).toBe(1);
    expect(e2.errorAccion).toBe('fallo');
  });

  it('filtra por la agencia del enlace', () => {
    expect(sel.selectAdministradoresFiltrados(estado('', 2)).length).toBe(1);
    expect(sel.selectAdministradoresFiltrados(estado('', 1)).length).toBe(13);
    expect(sel.selectAdministradoresFiltrados(estado('', null)).length).toBe(15);
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectAdministradoresDePagina(estado()).length).toBe(12);
    expect(sel.selectAdministradoresDePagina(estado('', null, 2)).length).toBe(3);
  });

  it('busca por nombre, correo, documento y agencia sin tildes ni mayúsculas', () => {
    expect(sel.selectAdministradoresFiltrados(estado(' JOSE nandu ')).length).toBe(1);
    expect(sel.selectAdministradoresFiltrados(estado('ad7@x.co')).length).toBe(1);
    expect(sel.selectAdministradoresFiltrados(estado('rutas andes')).length).toBe(1);
    expect(sel.selectAdministradoresFiltrados(estado('viajes sol')).length).toBe(13);
    expect(sel.selectAdministradoresFiltrados(estado('zzz')).length).toBe(0);
  });

  it('suspender envía el valor contrario y recarga; un 403 queda como error de acción', () => {
    let acciones$: Observable<unknown> = of();
    const servicio = { cambiarActivo: vi.fn().mockReturnValue(of({})) };
    TestBed.configureTestingModule({
      providers: [
        AdministradoresSuperEffects,
        provideMockActions(() => acciones$),
        { provide: AdministradoresSuperService, useValue: servicio }
      ]
    });
    const efectos = TestBed.inject(AdministradoresSuperEffects);
    const resultados: unknown[] = [];

    acciones$ = of(acciones.alternarSuspensionAdministrador({ admin: { ...admin(7, 'A'), activo: true } }));
    efectos.suspension$.subscribe((a) => resultados.push(a));
    expect(servicio.cambiarActivo).toHaveBeenCalledWith(7, false);
    expect(resultados[0]).toEqual(acciones.cargarAdministradores());

    servicio.cambiarActivo.mockReturnValue(throwError(() => ({ error: { message: 'No tienes permiso' } })));
    acciones$ = of(acciones.alternarSuspensionAdministrador({ admin: { ...admin(7, 'A'), activo: false } }));
    efectos.suspension$.subscribe((a) => resultados.push(a));
    expect(servicio.cambiarActivo).toHaveBeenLastCalledWith(7, true);
    expect(resultados[1]).toEqual(acciones.accionAdministradorError({ mensaje: 'No tienes permiso' }));
  });
});
