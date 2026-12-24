import { Component, ChangeDetectorRef, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AgenciaContexto } from '../../agencias-super/agencia-contexto.service';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Observable, from, of, catchError, concatMap, last, map, switchMap } from 'rxjs';
import { AuthService } from '../../../layout/admin-layout/auth.service';
import { API_URL } from '../../../api';
import { Agencia, Destino, ESTADOS_PAQUETE, ImagenDestino, Paquete, PaqueteDestino, errorPrecio, etiquetaEstado, urlImagen, urlMedia } from '../paquetes.modelos';

/**
 * Ventana para crear o editar un paquete. Los destinos NO se crean aquí: se eligen de los que ya
 * existen (se crean en la página Destinos) y se vinculan con /paquetedestino/.
 * Se usa desde la cuadrícula y desde el detalle.
 */
@Component({
  selector: 'app-paquete-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './paquete-form.html',
  styleUrl: './paquete-form.css'
})
export class PaqueteForm implements OnInit, OnDestroy {
  private contexto = inject(AgenciaContexto);

  /** Paquete a editar; null = paquete nuevo. */
  @Input() paquete: Paquete | null = null;
  @Input() destinos: Destino[] = [];
  @Input() agencias: Agencia[] = [];
  @Input() relaciones: PaqueteDestino[] = [];
  @Input() imagenes: ImagenDestino[] = [];
  /** Se emite cuando el paquete quedó guardado. Lleva un aviso si algún destino no se pudo vincular. */
  @Output() guardado = new EventEmitter<string>();
  @Output() cerrar = new EventEmitter<void>();

  formPaquete!: FormGroup;
  guardando = false;
  error = '';
  archivoPaquete: File | null = null;
  previewPaquete = '';
  estados = ESTADOS_PAQUETE;
  etiquetaEstado = etiquetaEstado;
  /** Solo el superadministrador (rol 1) elige la agencia; al admin se le pone la de su sesión. */
  esSuper = false;
  /** Ids de los destinos existentes marcados para este paquete. */
  destinosElegidos = new Set<number>();
  /** Si la portada ya viajó en el POST/PUT multipart, no se vuelve a subir. */
  private portadaEnviada = false;

  readonly urlImagen = urlImagen;
  private readonly api = API_URL;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.esSuper = this.authService.getSesion().rolId === 1;
    this.formPaquete = this.crearFormulario(this.paquete ?? undefined);
    if (this.paquete) {
      this.previewPaquete = urlImagen(this.paquete);
      const paqueteId = this.paquete.id;
      this.relaciones
        .filter((rel) => Number(rel.paquete_id) === paqueteId)
        .forEach((rel) => this.destinosElegidos.add(Number(rel.destino_id)));
    }
  }

  ngOnDestroy(): void {
    this.revocarPreviewPaquete();
    this.archivoPaquete = null;
  }

  /** Error del precio para mostrarlo junto al campo (solo después de tocarlo). */
  get mensajePrecio(): string {
    const precio = this.formPaquete.get('precio');
    return precio?.touched ? String(precio.errors?.['precio'] ?? '') : '';
  }

  /** Destinos existentes ordenados por nombre para la lista de casillas. */
  get destinosOrdenados(): Destino[] {
    return [...this.destinos].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  }

  /** Destinos que aún se pueden agregar desde la lista. */
  get destinosDisponibles(): Destino[] {
    return this.destinosOrdenados.filter((destino) => !this.destinosElegidos.has(destino.id));
  }

  get destinosSeleccionados(): Destino[] {
    return this.destinosOrdenados.filter((destino) => this.destinosElegidos.has(destino.id));
  }

  imagenDestino(destino: Destino): string {
    const foto = this.imagenes.find((imagen) => Number(imagen.destino_id) === destino.id);
    return urlMedia(foto?.url_img) || urlImagen(destino);
  }

  agregarDestino(evento: Event): void {
    const lista = evento.target as HTMLSelectElement;
    const id = Number(lista.value);
    if (id) {
      this.destinosElegidos.add(id);
    }
    lista.value = '';
  }

  quitarDestino(destino: Destino): void {
    this.destinosElegidos.delete(destino.id);
  }

  cerrarModal(): void {
    this.cerrar.emit();
  }

  onImagenPaquete(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.revocarPreviewPaquete();
    this.archivoPaquete = archivo;
    this.previewPaquete = archivo
      ? URL.createObjectURL(archivo)
      : urlImagen(this.paquete);
    this.cdr.detectChanges();
  }

  onPreviewPaqueteError(): void {
    if (!this.previewPaquete.startsWith('blob:')) {
      this.previewPaquete = '';
      this.cdr.detectChanges();
    }
  }

  guardarPaquete(): void {
    if (this.guardando) {
      return;
    }

    this.formPaquete.markAllAsTouched();
    if (this.formPaquete.invalid) {
      this.error = this.mensajePrecio
        || (this.esSuper ? 'Completa nombre, agencia, descripción, precio y estado.' : 'Completa nombre, descripción, precio y estado.');
      this.cdr.detectChanges();
      return;
    }

    this.guardando = true;
    this.error = '';
    this.portadaEnviada = false;
    this.cdr.detectChanges();

    // El admin no elige agencia: se usa la de su sesión (el backend valida que sea suya).
    const sesion = this.authService.getSesion();
    const agenciaId = sesion.rolId === 2 && sesion.agenciaId != null
      ? sesion.agenciaId
      : Number(this.formPaquete.value.agencia_id);
    const elegidos = Array.from(this.destinosElegidos);

    const payload: Partial<Paquete> = {
      nombre: String(this.formPaquete.value.nombre || '').trim(),
      agencia_id: agenciaId,
      descripcion: String(this.formPaquete.value.descripcion || '').trim(),
      precio: String(this.formPaquete.value.precio ?? '0'),
      estado: String(this.formPaquete.value.estado || 'activo'),
      duracion_estimada: this.paquete?.duracion_estimada
        || `${Math.max(elegidos.length, 1)} destino${elegidos.length === 1 ? '' : 's'}`,
      fecha_creacion: this.fechaParaApi(this.paquete?.fecha_creacion)
    };

    this.enviarPaquete(payload).pipe(
      switchMap((respuesta) => this.resolverIdPaquete(respuesta, payload)),
      switchMap((paqueteId) =>
        this.asegurarImagenPaquete(paqueteId, payload).pipe(
          switchMap((imagenOk) =>
            this.sincronizarDestinos(paqueteId, elegidos).pipe(
              catchError((err: any) => {
                console.log(err);
                return of(false);
              }),
              map((destinosOk) => ({ imagenOk, destinosOk }))
            )
          )
        )
      )
    ).subscribe({
      next: ({ imagenOk, destinosOk }) => {
        this.guardando = false;
        const avisos: string[] = [];
        if (!imagenOk) {
          avisos.push('El paquete se guardó, pero su imagen no se pudo guardar.');
        }
        if (!destinosOk) {
          avisos.push('Algunos destinos no se pudieron vincular o desvincular.');
        }
        this.guardado.emit(avisos.join(' '));
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.error = this.mensajeErrorHttp(err, this.paquete
          ? 'No se pudo actualizar el paquete.'
          : 'No se pudo crear el paquete.');
        this.cdr.detectChanges();
      }
    });
  }

  private crearFormulario(paquete?: Paquete): FormGroup {
    const sesion = this.authService.getSesion();
    return this.fb.group({
      nombre: [paquete?.nombre || '', Validators.required],
      agencia_id: [
        paquete?.agencia_id ?? (sesion.rolId === 2 ? sesion.agenciaId : this.contexto.id()),
        Validators.required
      ],
      descripcion: [paquete?.descripcion || '', Validators.required],
      precio: [paquete?.precio ?? '', (control: AbstractControl): ValidationErrors | null => {
        const mensaje = errorPrecio(control.value);
        return mensaje ? { precio: mensaje } : null;
      }],
      estado: [paquete?.estado && this.estados.includes(paquete.estado) ? paquete.estado : 'activo', Validators.required]
    });
  }

  /**
   * Deja en /paquetedestino/ exactamente los destinos elegidos: vincula los nuevos (POST) y quita
   * los desmarcados (DELETE de la relación; el destino NO se borra). Se leen las relaciones
   * actuales del servidor para tener sus ids reales. Devuelve false si alguna operación falló.
   */
  private sincronizarDestinos(paqueteId: number, elegidos: number[]): Observable<boolean> {
    return this.http.get<PaqueteDestino[]>(`${this.api}/paquetedestino/`).pipe(
      switchMap((todas) => {
        const actuales = (todas || []).filter((rel) => Number(rel.paquete_id) === paqueteId);
        const idsActuales = actuales.map((rel) => Number(rel.destino_id));
        const altas = elegidos
          .filter((destinoId) => !idsActuales.includes(destinoId))
          .map((destinoId) => this.http.post(`${this.api}/paquetedestino/`, { paquete_id: paqueteId, destino_id: destinoId }));
        const bajas = actuales
          .filter((rel) => !elegidos.includes(Number(rel.destino_id)))
          .map((rel) => this.http.delete(`${this.api}/paquetedestino/${rel.id}/`));
        const tareas = [...altas, ...bajas];
        if (!tareas.length) {
          return of(true);
        }
        let todoOk = true;
        return from(tareas).pipe(
          concatMap((tarea: Observable<unknown>) => tarea.pipe(
            catchError((err: any) => {
              console.log(err);
              todoOk = false;
              return of(null);
            })
          )),
          last(),
          map(() => todoOk)
        );
      })
    );
  }

  private resolverIdPaquete(respuesta: any, payload: Partial<Paquete>) {
    const directo = this.extraerId(respuesta);
    if (directo) {
      return of(directo);
    }
    if (this.paquete?.id) {
      return of(this.paquete.id);
    }
    return this.http.get<Paquete[]>(`${this.api}/paquete/`).pipe(
      switchMap((lista) => {
        const hallado = (lista || []).find((paquete) =>
          String(paquete.nombre || '').trim() === String(payload.nombre || '').trim()
          && Number(paquete.agencia_id) === Number(payload.agencia_id)
        );
        const id = hallado?.id;
        if (!id) {
          throw new Error('sin-id-paquete');
        }
        return of(id);
      })
    );
  }

  private mensajeErrorHttp(err: any, respaldo: string): string {
    const cuerpo = err?.error;
    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo;
    }
    if (cuerpo?.mensaje || cuerpo?.message || cuerpo?.detail) {
      return String(cuerpo.mensaje || cuerpo.message || cuerpo.detail);
    }
    return respaldo;
  }

  private extraerId(respuesta: any): number | null {
    const id = Number(respuesta?.id ?? respuesta?.pk ?? respuesta?.paquete_id);
    return Number.isFinite(id) && id > 0 ? id : null;
  }

  /**
   * El backend pide la portada en multipart (POST /paquete/ o /paquete/registrar/).
   * /paquete/{id}/ no tiene PATCH: si hay archivo se hace PUT multipart.
   */
  private enviarPaquete(payload: Partial<Paquete>) {
    const archivo = this.archivoPaquete;
    if (this.paquete?.id) {
      const url = `${this.api}/paquete/${this.paquete.id}/`;
      if (archivo) {
        this.portadaEnviada = true;
        return this.http.put<any>(url, this.formDataPaquete(payload, archivo));
      }
      return this.http.put<any>(url, this.cuerpoPaqueteJson(payload));
    }

    if (archivo) {
      const datos = this.formDataPaquete(payload, archivo);
      this.portadaEnviada = true;
      return this.http.post<any>(`${this.api}/paquete/`, datos).pipe(
        catchError(() => this.http.post<any>(`${this.api}/paquete/registrar/`, datos)),
        catchError(() => this.http.post<any>(`${this.api}/paquete/`, this.cuerpoPaqueteJson(payload)).pipe(
          map((respuesta) => {
            this.portadaEnviada = false;
            return respuesta;
          })
        ))
      );
    }

    return this.http.post<any>(`${this.api}/paquete/`, this.cuerpoPaqueteJson(payload));
  }

  /** Si el POST multipart falló, se adjunta la portada con PUT. Paquete no expone PATCH. */
  private asegurarImagenPaquete(paqueteId: number, payload: Partial<Paquete>): Observable<boolean> {
    if (!this.archivoPaquete) {
      return of(true);
    }
    const subir = this.portadaEnviada
      ? of(true)
      : this.http.put<any>(`${this.api}/paquete/${paqueteId}/`, this.formDataPaquete(payload, this.archivoPaquete)).pipe(
          map(() => true),
          catchError((err) => {
            console.log(err);
            return of(false);
          })
        );
    return subir.pipe(
      switchMap((ok) => ok ? this.confirmarImagenPaquete(paqueteId) : of(false))
    );
  }

  private confirmarImagenPaquete(paqueteId: number): Observable<boolean> {
    return this.http.get<Paquete>(`${this.api}/paquete/${paqueteId}/`).pipe(
      map((paquete) => !!urlImagen(paquete)),
      catchError(() => of(true))
    );
  }

  private cuerpoPaqueteJson(payload: Partial<Paquete>) {
    return {
      nombre: payload.nombre,
      agencia_id: payload.agencia_id,
      descripcion: payload.descripcion,
      precio: payload.precio,
      estado: payload.estado,
      duracion_estimada: payload.duracion_estimada,
      fecha_creacion: payload.fecha_creacion
    };
  }

  private formDataPaquete(payload: Partial<Paquete>, archivo: File): FormData {
    const datos = new FormData();
    const cuerpo = this.cuerpoPaqueteJson(payload);
    (Object.keys(cuerpo) as Array<keyof typeof cuerpo>).forEach((clave) => {
      const valor = cuerpo[clave];
      if (valor != null && String(valor) !== '') {
        datos.append(clave, String(valor));
      }
    });
    datos.append('imagen', archivo, archivo.name);
    return datos;
  }

  private fechaParaApi(actual?: string): string {
    const cruda = String(actual || '').trim();
    if (cruda) {
      return cruda.includes('T') ? cruda.substring(0, 10) : cruda;
    }
    return new Date().toISOString().substring(0, 10);
  }

  private revocarPreviewPaquete(): void {
    if (this.previewPaquete.startsWith('blob:')) {
      URL.revokeObjectURL(this.previewPaquete);
    }
    this.previewPaquete = '';
  }
}
