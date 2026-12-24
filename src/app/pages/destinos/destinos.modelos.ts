import { mediaUrl } from '../../api';
import { Hotel } from '../hoteles/hoteles.modelos';

// Modelos del módulo Destinos.

export interface Destino {
  id: number;
  nombre: string;
  departamento: string;
  descripcion: string;
  imagen?: string;
  image?: string;
  foto?: string;
  url_img?: string;
  imagenes?: Array<string | { imagen?: string; url_img?: string; url?: string }>;
}

/** El backend llama "Hospedaje" a los hoteles: es el mismo modelo del módulo Hoteles (con imagen). */
export type Hospedaje = Hotel;

/** Foto de un destino (tabla /imagen/). */
export interface ImagenDestino {
  id: number;
  url_img: string;
  destino_id: number;
  descripcion?: string;
}

/** Foto del destino: la propia (imagen, url_img...) o, si no tiene, la primera de /imagen/. */
export function fotoDestino(destino: Destino, imagenes: ImagenDestino[]): string {
  const propia = mediaUrl(destino);
  if (propia) {
    return propia;
  }
  const otra = imagenes.find((img) => Number(img.destino_id) === destino.id);
  return otra ? mediaUrl(otra.url_img) : '';
}
