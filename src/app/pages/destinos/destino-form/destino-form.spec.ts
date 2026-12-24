import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DestinoForm } from './destino-form';

describe('DestinoForm', () => {
  let fixture: ComponentFixture<DestinoForm>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DestinoForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(DestinoForm);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne((r) => r.url.endsWith('/departamento/')).flush([{ id: 2, nombre: 'Meta' }, { id: 1, nombre: 'Boyacá' }]);
    await fixture.whenStable();
  });

  it('lista los departamentos en orden', () => {
    expect(fixture.componentInstance.departamentos).toEqual(['Boyacá', 'Meta']);
    const opciones = fixture.nativeElement.querySelectorAll('select[name="departamento"] option');
    expect(opciones.length).toBe(3);
  });

  it('muestra el error del servidor y deja de guardar', async () => {
    const componente = fixture.componentInstance;
    componente.formDestino = { nombre: 'Villa', departamento: 'Meta', descripcion: 'd' };
    componente.guardarDestino();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/destino/'))
      .flush({ message: 'El departamento no existe' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(componente.guardando).toBe(false);
    expect(fixture.nativeElement.querySelector('.users-modal-error')?.textContent).toContain('El departamento no existe');
  });
});
