import { errorFoto } from './foto';

const archivo = (tipo: string, bytes = 10) => new File([new Uint8Array(bytes)], 'f', { type: tipo });

describe('errorFoto (misma regla que el backend)', () => {
  it('acepta JPG, PNG y WEBP de hasta 5 MB y nada elegido', () => {
    for (const tipo of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(errorFoto(archivo(tipo))).toBe('');
    }
    expect(errorFoto(null)).toBe('');
  });

  it('rechaza otros formatos y lo que pasa de 5 MB', () => {
    expect(errorFoto(archivo('application/pdf'))).toContain('JPG');
    expect(errorFoto(archivo('image/gif'))).toContain('JPG');
    expect(errorFoto(archivo('image/png', 5 * 1024 * 1024 + 1))).toContain('5 MB');
  });
});
