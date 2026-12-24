import { Pago, ventasUltimos7Dias } from './dashboard-super.service';

const pago = (fecha: Date, precio: number, estado = 'aprobado'): Pago => ({
  precio,
  fecha_pago: fecha.toISOString(),
  referencia: '',
  estado
});

describe('ventasUltimos7Dias', () => {
  const hoy = new Date(2026, 10, 4, 15, 0); // miércoles 4 de noviembre

  it('devuelve los 7 días, del más antiguo a hoy', () => {
    expect(ventasUltimos7Dias([], hoy).map((dia) => dia.day)).toEqual(['Jue', 'Vie', 'Sáb', 'Dom', 'Lun', 'Mar', 'Mié']);
  });

  it('suma solo los pagos aprobados en su día', () => {
    const dias = ventasUltimos7Dias(
      [
        pago(new Date(2026, 10, 4, 9, 0), 100),
        pago(new Date(2026, 10, 4, 20, 0), 50),
        pago(new Date(2026, 10, 3, 9, 0), 30),
        pago(new Date(2026, 10, 4, 9, 0), 999, 'pendiente'),
        pago(new Date(2026, 10, 4, 9, 0), 999, 'rechazado')
      ],
      hoy
    );

    expect(dias[6].value).toBe(150);
    expect(dias[5].value).toBe(30);
  });

  it('no suma pagos de hace más de 7 días, aunque caigan el mismo día de la semana', () => {
    const dias = ventasUltimos7Dias([pago(new Date(2026, 9, 28, 9, 0), 500)], hoy);

    expect(dias.every((dia) => dia.value === 0)).toBe(true);
  });
});
