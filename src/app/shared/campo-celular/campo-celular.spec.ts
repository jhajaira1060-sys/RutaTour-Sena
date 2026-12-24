import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, NgModel } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { CampoCelular, CampoFijo, esCelular, esFijo } from './campo-celular';

@Component({
  imports: [FormsModule, CampoCelular],
  template: `<input appCelular name="telefono" [(ngModel)]="telefono" required />`
})
class Prueba {
  telefono = '';
}

describe('CampoCelular', () => {
  it('acepta solo celulares de Colombia (10 dígitos que empiezan por 3)', () => {
    expect(esCelular('3001234567')).toBe(true);
    expect(esCelular(' 3109876543 ')).toBe(true);
    for (const malo of ['6011234567', '300123456', '30012345678', '300-123-4567', '', null]) {
      expect(esCelular(malo)).toBe(false);
    }
  });

  it('quita lo que no es dígito, corta en 10 y marca el error celular', async () => {
    const fixture = TestBed.createComponent(Prueba);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.debugElement.query(By.css('input'));
    const modelo = input.injector.get(NgModel);
    const campo = input.nativeElement as HTMLInputElement;
    expect(campo.getAttribute('inputmode')).toBe('numeric');
    expect(campo.getAttribute('maxlength')).toBe('10');

    campo.value = '300 123-45ab67';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(campo.value).toBe('3001234567');
    expect(fixture.componentInstance.telefono).toBe('3001234567');
    expect(modelo.valid).toBe(true);

    campo.value = '6011234567';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(modelo.errors?.['celular']).toBe(true);
  });
});

@Component({
  imports: [FormsModule, CampoFijo],
  template: `<input appFijo name="fijo" [(ngModel)]="fijo" />`
})
class PruebaFijo {
  fijo = '';
}

describe('CampoFijo', () => {
  it('acepta fijos de Colombia (60 + 8 dígitos) y vacío, porque es opcional', async () => {
    expect(esFijo('6012345678')).toBe(true);
    for (const malo of ['3001234567', '601234567', '60123456789', '']) {
      expect(esFijo(malo)).toBe(false);
    }
    const fixture = TestBed.createComponent(PruebaFijo);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.debugElement.query(By.css('input'));
    const modelo = input.injector.get(NgModel);
    expect(modelo.valid).toBe(true); // vacío
    const campo = input.nativeElement as HTMLInputElement;
    campo.value = '(602) 820-1234';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(campo.value).toBe('6028201234');
    expect(modelo.valid).toBe(true);
    campo.value = '3001234567';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(modelo.errors?.['fijo']).toBe(true);
  });
});
