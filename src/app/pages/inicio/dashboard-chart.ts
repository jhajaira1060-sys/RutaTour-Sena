export interface ChartDatum {
  day: string;
  value: number;
}

/** Curva que pasa por cada dato sin crear máximos o mínimos entre muestras. */
export function trazarSerie(series: readonly ChartDatum[], width = 600, height = 180) {
  const max = Math.max(0, ...series.map((item) => item.value));
  const points = series.map((item, index) => ({
    ...item,
    x: series.length === 1 ? width / 2 : (index / (series.length - 1)) * width,
    y: height - (item.value / (max || 1)) * height,
  }));
  const first = points[0];
  let line = first ? `M ${first.x} ${first.y}` : '';
  points.slice(1).forEach((point, index) => {
    const previous = points[index];
    const middle = (previous.x + point.x) / 2;
    line += ` C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  });
  const last = points.at(-1);
  return {
    max,
    points,
    line,
    area: first && last ? `${line} L ${last.x} ${height} L ${first.x} ${height} Z` : '',
  };
}
