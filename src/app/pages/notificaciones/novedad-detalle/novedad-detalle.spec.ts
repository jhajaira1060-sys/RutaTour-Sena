import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { API_URL } from '../../../api';
import { NovedadDetalle } from './novedad-detalle';

function crear(id: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => id } } } }
    ]
  });
  const fixture = TestBed.createComponent(NovedadDetalle);
  fixture.detectChanges();
  return { fixture, http: TestBed.inject(HttpTestingController) };
}

describe('NovedadDetalle', () => {
  it('muestra la novedad con el viaje asociado', async () => {
    const { fixture, http } = crear('9');
    http.expectOne(`${API_URL}/novedad/9/`).flush({
      id: 9, viaje_id: 4, tipo: 'falla', detalle: 'Llanta pinchada', fecha: '2026-11-21T15:00:00Z',
      resuelta: false, paquete: 'Cartagena', placa: 'AAA111', conductor: 'Ana'
    });
    http.expectOne(`${API_URL}/viaje/4/`).flush({
      id: 4, paquete: 'Cartagena', placa: 'AAA111', fecha: '2026-11-25', hora: '06:30', estado: 'EN_CURSO'
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Llanta pinchada');
    expect(texto).toContain('AAA111');
    expect(texto).toContain('2026-11-25 06:30');
    expect(texto).toContain('Ana');
    expect(texto).toContain('En curso');
  });

  it('con el viaje caído igual muestra la novedad con sus datos', async () => {
    const { fixture, http } = crear('9');
    http.expectOne(`${API_URL}/novedad/9/`).flush({
      id: 9, viaje_id: 4, tipo: 'falla', detalle: 'Llanta', fecha: '2026-11-21T15:00:00Z',
      resuelta: false, paquete: 'Cartagena', placa: 'AAA111', conductor: 'Ana'
    });
    http.expectOne(`${API_URL}/viaje/4/`).flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('AAA111');
  });

  it('avisa si la novedad es de otra agencia (403)', async () => {
    const { fixture, http } = crear('9');
    http.expectOne(`${API_URL}/novedad/9/`).flush({ message: 'x' }, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('otra agencia');
  });

  it('no consulta nada si el id de la ruta no es válido', async () => {
    const { fixture, http } = crear('abc');
    http.expectNone(() => true);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('no existe');
  });
});
