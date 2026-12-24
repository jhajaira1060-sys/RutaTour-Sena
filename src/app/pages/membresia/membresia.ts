import { isPlatformBrowser } from '@angular/common';
import { Component, OnDestroy, OnInit, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import {
  PERIODOS,
  Periodo,
  Plan,
  PlanApi,
  formatoPesos,
  notaPeriodo,
  planDeApi,
  precioDe,
} from '../landing/planes.datos';
import { CuentaEmpresaStore } from './cuenta-empresa';
import { MembresiaStore, SolicitudPlan, fechaLarga } from './membresia.store';

type Paso = 'elegir' | 'pagar' | 'enviado';

@Component({
  selector: 'app-membresia',
  imports: [PageHeader, EstadoVacio, RouterLink],
  templateUrl: './membresia.html',
  styleUrl: './membresia.css',
})
export class Membresia implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private store = inject(MembresiaStore);
  private cuentas = inject(CuentaEmpresaStore);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);
  readonly publico = this.route.snapshot.routeConfig?.path === 'adquirir';
  private readonly agenciaId = this.publico ? this.idVisitante() : String(this.auth.getSesion().agenciaId ?? 0);
  private readonly planQuery = Number(this.route.snapshot.queryParamMap.get('plan')) || null;
  readonly cuenta = this.cuentas.cuenta;
  /** Llegó desde la landing con un paquete: solo ese plan y su pago. */
  soloElegido = signal(false);
  avisoCopia = signal('');
  private archivo: File | null = null;

  readonly periodos = PERIODOS;
  planes = signal<Plan[]>([]);
  cargando = signal(true);
  error = signal('');
  periodo = signal<Periodo>('mensual');
  elegidoId = signal<number | null>(null);
  paso = signal<Paso>('elegir');
  vistaPrevia = signal('');
  nombreArchivo = signal('');
  errorFoto = signal('');
  enviando = signal(false);

  constructor() {
    effect(() => {
      const mia = this.store.ultima(this.agenciaId);
      if (this.planQuery && this.paso() !== 'enviado') return;
      if (mia?.estado === 'validando' || mia?.estado === 'aprobado') {
        this.elegidoId.set(mia.planId);
        this.periodo.set(mia.periodo);
        this.paso.set('enviado');
      } else if (mia?.estado === 'rechazado' && this.paso() === 'enviado') {
        this.paso.set('elegir');
      }
    });
  }

  ngOnInit(): void {
    const periodo = this.route.snapshot.queryParamMap.get('periodo');
    if (periodo === 'mensual' || periodo === 'trimestral' || periodo === 'anual') {
      this.periodo.set(periodo);
    }
    this.cargar();
    if (!this.publico && isPlatformBrowser(this.platformId)) {
      this.store.cargarRemotas().catch(() => this.errorFoto.set('No se pudo consultar el estado de la membresía.'));
    }
  }

  ngOnDestroy(): void {
    this.liberarVista();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.http.get<PlanApi[]>(`${API_URL}/planes/`).subscribe({
      next: (lista) => {
        const planes = lista.map(planDeApi);
        this.planes.set(planes);
        if (this.planQuery && planes.some((plan) => plan.id === this.planQuery)) {
          this.elegidoId.set(this.planQuery);
          this.paso.set('pagar');
          this.soloElegido.set(true);
        }
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los planes.');
        this.cargando.set(false);
      },
    });
  }

  solicitud(): SolicitudPlan | null {
    return this.store.ultima(this.agenciaId);
  }

  bloqueado(): boolean {
    if (this.planQuery && this.paso() === 'pagar') return false;
    const estado = this.solicitud()?.estado;
    return estado === 'validando' || estado === 'aprobado';
  }

  planElegido(): Plan | null {
    return this.planes().find((plan) => plan.id === this.elegidoId()) ?? null;
  }

  fecha(iso: string | null): string {
    return fechaLarga(iso);
  }

  precioGuardado(solicitud: SolicitudPlan): string {
    return formatoPesos(solicitud.precio);
  }

  /** La descripción del catálogo trae los topes después de "|". La lista de abajo ya los muestra. */
  descripcion(plan: Plan): string {
    return plan.para.split('|')[0].trim();
  }

  precio(plan: Plan): string {
    return formatoPesos(precioDe(plan, this.periodo()));
  }

  unidad(): string {
    return this.unidadDe(this.periodo());
  }

  unidadDe(id: Periodo): string {
    return this.periodos.find((p) => p.id === id)?.unidad ?? '';
  }

  precioDePeriodo(plan: Plan, id: Periodo): string {
    return formatoPesos(precioDe(plan, id));
  }

  nombrePeriodo(id: Periodo = this.periodo()): string {
    return this.periodos.find((p) => p.id === id)?.nombre ?? '';
  }

  nota(): string {
    return notaPeriodo(this.periodo());
  }

  elegirPeriodo(id: Periodo): void {
    if (this.bloqueado()) return;
    this.periodo.set(id);
  }

  elegirPlan(plan: Plan): void {
    if (this.bloqueado()) return;
    this.elegidoId.set(plan.id);
    this.errorFoto.set('');
  }

  continuar(): void {
    if (!this.planElegido()) return;
    this.paso.set('pagar');
    this.errorFoto.set('');
  }

  cambiarPlan(): void {
    this.paso.set('elegir');
    this.errorFoto.set('');
  }

  tomarFoto(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    this.errorFoto.set('');
    this.archivo = null;
    this.liberarVista();
    this.nombreArchivo.set('');
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      this.errorFoto.set('El comprobante tiene que ser una foto.');
      input.value = '';
      return;
    }
    this.archivo = archivo;
    this.nombreArchivo.set(archivo.name);
    this.vistaPrevia.set(URL.createObjectURL(archivo));
  }

  enviar(): void {
    const plan = this.planElegido();
    const archivo = this.archivo;
    if (!plan || this.enviando()) return;
    if (!archivo) {
      this.errorFoto.set('Adjunta la foto del comprobante.');
      return;
    }
    this.enviando.set(true);
    this.errorFoto.set('');
    if (!this.publico) {
      this.store.enviarRemota(this.agenciaId, plan.id, this.periodo(), archivo)
        .then(() => this.paso.set('enviado'))
        .catch((error) => {
          this.errorFoto.set(error?.error?.message || 'No se pudo enviar el comprobante.');
          if (error.status === 409) void this.store.cargarRemotas().catch(() => undefined);
        })
        .finally(() => this.enviando.set(false));
      return;
    }
    const listo = (nombre: string) => {
      this.comprimir(archivo)
        .then((comprobante) => {
          try {
            this.store.enviar({
              agenciaId: this.agenciaId,
              agencia: nombre.trim() || 'Tu agencia',
              planId: plan.id,
              planNombre: plan.nombre,
              planDescripcion: this.descripcion(plan),
              periodo: this.periodo(),
              precio: precioDe(plan, this.periodo()),
              comprobante,
              archivo: archivo.name,
            });
            this.paso.set('enviado');
          } catch {
            this.errorFoto.set('La foto es demasiado pesada. Elige otra más pequeña.');
          }
        })
        .catch(() => this.errorFoto.set('No se pudo leer la foto. Elige otra.'))
        .finally(() => this.enviando.set(false));
    };
    listo('Visitante');
  }

  copiarCuenta(): void {
    const numero = this.cuenta().numero.trim();
    if (!numero || !isPlatformBrowser(this.platformId)) return;
    navigator.clipboard.writeText(numero).then(() => this.avisoCopia.set('Número copiado.'));
  }

  private idVisitante(): string {
    if (!isPlatformBrowser(this.platformId)) return 'visita';
    const clave = 'rutatour.visitante';
    const actual = localStorage.getItem(clave);
    if (actual) return actual;
    const id = `visita-${crypto.randomUUID()}`;
    localStorage.setItem(clave, id);
    return id;
  }

  private comprimir(archivo: File): Promise<string> {
    const url = URL.createObjectURL(archivo);
    return new Promise((resolve, reject) => {
      const imagen = new Image();
      imagen.onload = () => {
        const maximo = 1280;
        const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.max(1, Math.round(imagen.width * escala));
        lienzo.height = Math.max(1, Math.round(imagen.height * escala));
        lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        URL.revokeObjectURL(url);
        resolve(lienzo.toDataURL('image/jpeg', 0.72));
      };
      imagen.onerror = () => {
        URL.revokeObjectURL(url);
        reject();
      };
      imagen.src = url;
    });
  }

  private liberarVista(): void {
    const url = this.vistaPrevia();
    if (url) URL.revokeObjectURL(url);
    this.vistaPrevia.set('');
  }
}
