import { errorPrecio, leerCoordenadas } from './paquetes.modelos';

describe('errorPrecio (HU-W-21)', () => {
  it('acepta un precio positivo', () => {
    expect(errorPrecio('150000')).toBe('');
    expect(errorPrecio(99000.5)).toBe('');
    expect(errorPrecio('99000,50')).toBe('');
  });

  it('rechaza vacío', () => {
    expect(errorPrecio('')).toBe('El precio es obligatorio.');
    expect(errorPrecio('   ')).toBe('El precio es obligatorio.');
    expect(errorPrecio(null)).toBe('El precio es obligatorio.');
    expect(errorPrecio(undefined)).toBe('El precio es obligatorio.');
  });

  it('rechaza lo que no es número', () => {
    expect(errorPrecio('abc')).toBe('El precio debe ser un número.');
    expect(errorPrecio('NaN')).toBe('El precio debe ser un número.');
  });

  it('rechaza 0 y negativos', () => {
    expect(errorPrecio('0')).toBe('El precio debe ser mayor que 0.');
    expect(errorPrecio(-5)).toBe('El precio debe ser mayor que 0.');
  });
});

describe('leerCoordenadas (punto de la parada)', () => {
  it('lee el punto copiado de Google Maps y redondea a 6 decimales', () => {
    expect(leerCoordenadas('2.6111, -76.3800')).toEqual({ lat: 2.6111, lng: -76.38 });
    expect(leerCoordenadas(' 4.60971 -74.08175 ')).toEqual({ lat: 4.60971, lng: -74.08175 });
    expect(leerCoordenadas('2.123456789, -76.987654321')).toEqual({ lat: 2.123457, lng: -76.987654 });
  });

  it('vacío es válido (opcional) y lo demás se rechaza', () => {
    expect(leerCoordenadas('')).toBe('');
    expect(leerCoordenadas('   ')).toBe('');
    for (const malo of ['2.6111', 'a, b', '95, -76', '2.6, -200', '1, 2, 3']) {
      expect(leerCoordenadas(malo)).toBeNull();
    }
  });
});

