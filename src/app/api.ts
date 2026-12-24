/**
 * Dirección única del backend desplegado. Todos los servicios y páginas la importan
 * desde aquí; para cambiar de servidor basta con editar este archivo.
 */
export const API_HOST = 'https://rutatourvs-docker.onrender.com';
export const API_URL = `${API_HOST}/api`;

/** Resuelve la foto de paquete o destino: imagen, url_img o la primera de imagenes. */
export function mediaUrl(item: unknown): string {
  if (item == null) {
    return '';
  }
  if (typeof item === 'string') {
    return resolverRuta(item);
  }
  if (typeof item !== 'object') {
    return '';
  }

  const obj = item as Record<string, unknown>;
  const candidatos: unknown[] = [
    obj['imagen'],
    obj['image'],
    obj['foto'],
    obj['url_img'],
    obj['url']
  ];
  if (Array.isArray(obj['imagenes']) && obj['imagenes'].length) {
    candidatos.push(obj['imagenes'][0]);
  }

  for (const candidato of candidatos) {
    if (candidato === item) {
      continue;
    }
    const url = mediaUrl(candidato);
    if (url) {
      return url;
    }
  }
  return '';
}

function resolverRuta(cruda: string): string {
  const valor = cruda.trim();
  if (!valor || valor === 'null' || valor === 'undefined') {
    return '';
  }
  if (valor.startsWith('blob:') || valor.startsWith('data:')) {
    return valor;
  }
  if (valor.startsWith('http://') || valor.startsWith('https://')) {
    return codificarRutaMedia(valor);
  }
  const absoluta = valor.startsWith('/') ? `${API_HOST}${valor}` : `${API_HOST}/${valor}`;
  return codificarRutaMedia(absoluta);
}

/** Codifica espacios y tildes de /media/... sin romper el host. */
function codificarRutaMedia(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.pathname = parsed.pathname
      .split('/')
      .map((parte) => encodeURIComponent(decodeURIComponent(parte)))
      .join('/');
    return parsed.toString();
  } catch {
    return url.replace(/ /g, '%20');
  }
}
