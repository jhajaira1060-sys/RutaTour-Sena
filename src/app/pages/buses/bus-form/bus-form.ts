import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../layout/admin-layout/auth.service';
import { API_URL } from '../../../api';
import { AgenciaContexto } from '../../agencias-super/agencia-contexto.service';
import { Agencia, Bus, ESTADOS_BUS, Marca, TipoBus } from '../buses.modelos';
import { BusesService } from '../buses.service';

/** Ventana para crear o editar un bus (misma lógica que tenía buses.ts). */
@Component({
  selector: 'app-bus-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './bus-form.html'
})
export class BusForm implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);
  private busesService = inject(BusesService);
  private contexto = inject(AgenciaContexto);

  /** Bus a editar; null = bus nuevo. */
  @Input() bus: Bus | null = null;
  @Input() agencias: Agencia[] = [];
  @Input() tiposBus: TipoBus[] = [];
  /** Se emite cuando el bus quedó guardado (el padre vuelve a cargar y cierra). */
  @Output() guardado = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  formBus: Partial<Bus> = {};
  guardando = false;
  error = '';
  /** Sillas del bus: se guardan junto con el bus y de ahí las toma la app móvil. */
  sillas: number | null = null;

  readonly estados = ESTADOS_BUS;
  marcas: Marca[] = [];
  /** Solo el superadministrador (rol 1) elige la agencia; al admin el backend se la toma de su sesión. */
  esSuper = false;

  /** Copia local de los tipos: se recarga al crear uno nuevo sin esperar al store. */
  tipos: TipoBus[] = [];
  nuevoTipoAbierto = false;
  nuevoTipo = { nombre: '' };
  creandoTipo = false;
  errorTipo = '';

  private apiUrl = `${API_URL}/bus/`;

  /** Solo los tipos de bus de la agencia del bus: el backend rechaza (400) un tipo de otra agencia. */
  get tiposDeLaAgencia(): TipoBus[] {
    const agencia = Number(this.formBus.agencia_id);
    if (!agencia) {
      return this.tipos; // aún no se elige agencia (superadministrador)
    }
    return this.tipos.filter((tipo) => tipo.agencia_id == null || Number(tipo.agencia_id) === agencia);
  }

  /** True si el bus que se edita tiene hoy un tipo de otra agencia (hay que corregirlo). */
  get tipoDeOtraAgencia(): boolean {
    const tipo = this.tipos.find((t) => t.id === Number(this.formBus.tipo_bus_id));
    return !!tipo && tipo.agencia_id != null && Number(tipo.agencia_id) !== Number(this.formBus.agencia_id);
  }

  ngOnInit(): void {
    const sesion = this.authService.getSesion();
    this.esSuper = sesion.rolId === 1;
    this.tipos = [...this.tiposBus];
    this.busesService.listarMarcas().subscribe({
      next: (lista) => {
        this.marcas = lista || [];
        if (!this.formBus.marca_id && this.formBus.marca) {
          const actual = this.marcas.find((m) => m.nombre === this.formBus.marca);
          if (actual) {
            this.formBus.marca_id = actual.id;
          }
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar las marcas.';
        this.cdr.markForCheck();
      }
    });

    if (this.bus) {
      this.formBus = {
        ...this.bus,
        estado: this.estadoValido(this.bus.estado),
        fecha_registro: (this.bus.fecha_registro || '').substring(0, 10)
      };
      this.cargarSillas(this.bus.id);
      return;
    }
    this.formBus = {
      placa: '',
      // Para el admin solo sirve para filtrar los tipos de bus; no se envía al backend.
      agencia_id: (this.esSuper ? this.contexto.id() : sesion.agenciaId) ?? undefined,
      tipo_bus_id: undefined,
      marca: '',
      marca_id: undefined,
      modelo: '',
      estado: 'activo',
      fecha_registro: new Date().toISOString().substring(0, 10)
    };
  }

  /** Al editar se muestran las sillas actuales; si aún no tiene, la capacidad de su tipo. */
  private cargarSillas(busId: number): void {
    this.busesService.asientosDe(busId).subscribe({
      next: (datos) => {
        this.sillas = datos.cantidad || datos.capacidad || null;
        this.cdr.markForCheck();
      },
      error: (err) => console.log(err)
    });
  }

  elegirMarca(id: number): void {
    this.formBus.marca_id = Number(id);
    this.formBus.marca = this.marcas.find((m) => m.id === Number(id))?.nombre || '';
  }

  /** Al elegir el tipo se sugieren sus sillas; se pueden cambiar antes de guardar. */
  elegirTipo(id: number): void {
    this.formBus.tipo_bus_id = id;
    const tipo = this.tipos.find((t) => t.id === Number(id));
    if (tipo?.capacidad) {
      this.sillas = tipo.capacidad;
    }
  }

  guardarBus(): void {
    if (this.guardando) {
      return;
    }
    const sillas = Number(this.sillas);
    if (!Number.isInteger(sillas) || sillas < 1 || sillas > 100) {
      this.error = 'Las sillas deben ser un número entero entre 1 y 100.';
      return;
    }
    if (!this.formBus.marca_id) {
      this.error = 'Selecciona una marca de la lista.';
      return;
    }

    const payload: Record<string, unknown> = {
      placa: this.formBus.placa,
      tipo_bus_id: Number(this.formBus.tipo_bus_id),
      sillas,
      marca_id: Number(this.formBus.marca_id),
      marca: this.formBus.marca,
      modelo: this.formBus.modelo,
      estado: this.formBus.estado,
      fecha_registro: (this.formBus.fecha_registro || '').substring(0, 10)
    };
    // El admin NO envía agencia_id: el backend usa la de su sesión. Solo el superadmin la indica.
    if (this.esSuper) {
      payload['agencia_id'] = Number(this.formBus.agencia_id);
    }

    this.guardando = true;
    this.error = '';
    const peticion = this.bus
      ? this.http.put<Bus>(`${this.apiUrl}${this.bus.id}/`, payload)
      : this.http.post<Bus>(this.apiUrl, payload);

    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.cdr.markForCheck();
        this.guardado.emit();
      },
      error: (err) => {
        console.log(err);
        this.guardando = false;
        this.cdr.markForCheck();
        // El backend explica el motivo (tipo de otra agencia, viajes pendientes, etc.).
        this.error = err?.error?.message || (this.bus ? 'No se pudo actualizar el bus.' : 'No se pudo crear el bus.');
      }
    });
  }

  abrirNuevoTipo(): void {
    this.nuevoTipo = { nombre: '' };
    this.errorTipo = '';
    this.nuevoTipoAbierto = true;
  }

  /** POST /tipobus/ y luego GET /tipobus/ para que el tipo nuevo aparezca y quede elegido. */
  crearTipo(): void {
    if (this.creandoTipo) {
      return;
    }
    const agencia = Number(this.formBus.agencia_id);
    const nombre = this.nuevoTipo.nombre.trim();
    const capacidad = Number(this.sillas);

    if (!agencia) {
      this.errorTipo = 'Primero elige la agencia del bus.';
      return;
    }
    if (!nombre) {
      this.errorTipo = 'Escribe el nombre del tipo de bus.';
      return;
    }
    if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 100) {
      this.errorTipo = 'Primero escribe las sillas del bus (entre 1 y 100).';
      return;
    }

    this.creandoTipo = true;
    this.errorTipo = '';
    this.busesService
      .crearTipoBus({ nombre, agencia_id: agencia, capacidad, descripcion: '' })
      .subscribe({
        next: () => this.recargarTipos(nombre, agencia),
        error: (err) => {
          console.log(err);
          this.creandoTipo = false;
          this.cdr.markForCheck();
          this.errorTipo = err?.error?.message || 'No se pudo crear el tipo de bus.';
        }
      });
  }

  private recargarTipos(nombre: string, agencia: number): void {
    this.busesService.listarTiposBus().subscribe({
      next: (lista) => {
        this.tipos = lista || [];
        // El POST no devuelve el id: se elige el más reciente con ese nombre en la agencia.
        const creados = this.tipos.filter((t) => t.nombre === nombre && Number(t.agencia_id) === agencia);
        if (creados.length) {
          this.formBus.tipo_bus_id = Math.max(...creados.map((t) => t.id));
        }
        this.creandoTipo = false;
        this.cdr.markForCheck();
        this.nuevoTipoAbierto = false;
      },
      error: (err) => {
        console.log(err);
        this.creandoTipo = false;
        this.cdr.markForCheck();
        this.errorTipo = 'El tipo se creó, pero no se pudo recargar la lista. Cierra y vuelve a abrir el formulario.';
      }
    });
  }

  /** Los buses viejos pueden tener "Activo" o un texto libre: se pasa a minúscula; si no es válido, hay que elegirlo. */
  private estadoValido(estado: string): string | undefined {
    const valor = String(estado || '').toLowerCase();
    return this.estados.some((e) => e.valor === valor) ? valor : undefined;
  }
}
