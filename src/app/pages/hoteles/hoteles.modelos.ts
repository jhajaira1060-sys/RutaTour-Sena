// Modelos del módulo Hoteles. El backend llama a esta entidad "Hospedaje" (tabla hospedaje).

export interface Hotel {
  id: number;
  nombre: string;
  destino_id: number;
  direccion: string;
  telefono: string;
  /** Opcional: fijo de 10 dígitos que empieza por 60. */
  telefono_fijo?: string;
  descripcion: string;
  /** Todos los destinos del hotel (un hotel puede estar en varios). destino_id es el primero. */
  destino_ids?: number[];
  /** Foto del hotel. Con Cloudinary llega como URL absoluta (https://res.cloudinary.com/...). */
  imagen?: string | null;
}

export interface DestinoBasico {
  id: number;
  nombre: string;
  departamento?: string;
}
