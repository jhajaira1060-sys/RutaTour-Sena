import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideStore, Store } from '@ngrx/store';
import { ConfirmarDialogo } from './confirmar-dialogo/confirmar-dialogo';
import { EstadoVacio } from './estado-vacio/estado-vacio';
import { Paginador } from './paginador/paginador';
import { TarjetaRegistro } from './tarjeta-registro/tarjeta-registro';
import { Topbar, moduloDeUrl } from './topbar/topbar';
import { uiReducer } from '../store/ui/ui.reducer';
import { buscar } from '../store/ui/ui.actions';

describe('componentes compartidos', () => {
  it('Paginador: no aparece con una sola página y emite el cambio de página', () => {
    const fixture = TestBed.createComponent(Paginador);
    fixture.componentRef.setInput('total', 10);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();

    fixture.componentRef.setInput('total', 30);
    fixture.componentRef.setInput('pagina', 1);
    fixture.detectChanges();
    const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    expect(botones.length).toBe(5); // anterior, 1, 2, 3, siguiente
    expect(botones[0].disabled).toBe(true);

    let emitida = 0;
    fixture.componentInstance.cambiar.subscribe((p: number) => (emitida = p));
    botones[2].click(); // página 2
    expect(emitida).toBe(2);
  });

  it('EstadoVacio: muestra el mensaje según el tipo', () => {
    const fixture = TestBed.createComponent(EstadoVacio);
    fixture.componentRef.setInput('tipo', 'error');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No fue posible cargar');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

    fixture.componentRef.setInput('tipo', 'vacio');
    fixture.componentRef.setInput('mensaje', 'Sin coincidencias para "x"');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sin coincidencias');
  });

  it('ConfirmarDialogo: solo existe abierto y emite confirmar/cancelar', () => {
    const fixture = TestBed.createComponent(ConfirmarDialogo);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();

    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('mensaje', '¿Eliminar el bus ABC123?');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('¿Eliminar el bus ABC123?');

    let confirmo = false;
    let cancelo = false;
    fixture.componentInstance.confirmar.subscribe(() => (confirmo = true));
    fixture.componentInstance.cancelar.subscribe(() => (cancelo = true));
    const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    botones[1].click();
    botones[0].click();
    expect(confirmo).toBe(true);
    expect(cancelo).toBe(true);
  });

  it('TarjetaRegistro: usa el reemplazo cuando no hay imagen o no carga', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(TarjetaRegistro);
    fixture.componentRef.setInput('titulo', 'Bus ABC123');
    fixture.componentRef.setInput('dato', 'Chevrolet · 2020');
    fixture.componentRef.setInput('icono', 'directions_bus');
    fixture.componentRef.setInput('estado', 'activo');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('directions_bus');
    expect(fixture.nativeElement.textContent).toContain('Chevrolet');

    fixture.componentRef.setInput('imagen', '/media/x.png');
    fixture.detectChanges();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(img).not.toBeNull();
    img.dispatchEvent(new Event('error')); // la imagen no carga -> reemplazo
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });
});

describe('Topbar', () => {
  it('moduloDeUrl obtiene el módulo del panel', () => {
    expect(moduloDeUrl('/admin/paquetes')).toBe('paquetes');
    expect(moduloDeUrl('/admin/paquetes/5?x=1')).toBe('paquetes');
    expect(moduloDeUrl('/super/agencias-super')).toBe('agencias-super');
    expect(moduloDeUrl('/')).toBeNull();
    expect(moduloDeUrl('/admin')).toBeNull();
  });

  it('el buscador queda oculto mientras ningún módulo esté conectado', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore({ ui: uiReducer }), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(Topbar);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.search-bar')).toBeNull();
    expect(fixture.nativeElement.querySelector('.menu-btn')).not.toBeNull();
    // no quedan los botones de campana y ajustes
    expect(fixture.nativeElement.querySelectorAll('.icon-btn').length).toBe(0);
  });

  it('escribir en el buscador despacha la búsqueda al store', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore({ ui: uiReducer }), provideHttpClient(), provideHttpClientTesting()]
    });
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(Topbar);
    fixture.componentInstance.placeholder.set('Buscar prueba...');
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = 'playa';
    input.dispatchEvent(new Event('input'));
    let texto = '';
    store.select((s: any) => s.ui.busqueda).subscribe((t) => (texto = t));
    expect(texto).toBe('playa');
    // y el store también controla el campo
    store.dispatch(buscar({ texto: '' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.limpiar-btn')).toBeNull();
  });
});
