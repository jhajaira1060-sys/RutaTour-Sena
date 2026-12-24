import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../api';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';
import { formatoPesos, PlanApi } from '../landing/planes.datos';

interface FormPlan {
  nombre: string;
  descripcion: string;
  precio_mensual: number | null;
  precio_trimestral: number | null;
  precio_anual: number | null;
  maximo_agencias: number | null;
  maximo_paquetes: number | null;
  maximo_buses: number | null;
  maximo_administradores: number | null;
}

@Component({
  selector: 'app-planes-super',
  imports: [FormsModule, PageHeader, EstadoVacio],
  templateUrl: './planes-super.html',
  styleUrl: './planes-super.css',
})
export class PlanesSuper implements OnInit {
  private http = inject(HttpClient);

  planes = signal<PlanApi[]>([]);
  cargando = signal(true);
  error = signal('');
  editando = signal<PlanApi | null>(null);
  guardando = signal(false);
  errorModal = '';
  aviso = signal('');
  form: FormPlan = this.vacio();
  numeroWhatsapp = '3022726350';
  guardandoWhatsapp = signal(false);
  errorWhatsapp = signal('');

  ngOnInit(): void {
    this.cargar();
    this.cargarWhatsapp();
  }

  cargarWhatsapp(): void {
    this.http.get<{ whatsapp: string }>(`${API_URL}/contacto/`).subscribe({
      next: (dato) => {
        const numero = String(dato?.whatsapp || '').replace(/\D/g, '');
        if (numero) this.numeroWhatsapp = numero;
      },
    });
  }

  guardarWhatsapp(): void {
    const numero = this.numeroWhatsapp.replace(/\D/g, '');
    this.aviso.set('');
    if (!/^3\d{9}$/.test(numero)) {
      this.errorWhatsapp.set('Escribe un celular de 10 dígitos que empiece por 3.');
      return;
    }
    this.errorWhatsapp.set('');
    this.guardandoWhatsapp.set(true);
    this.http.put<{ whatsapp: string }>(`${API_URL}/contacto/`, { whatsapp: numero }).subscribe({
      next: (dato) => {
        this.numeroWhatsapp = dato.whatsapp;
        this.guardandoWhatsapp.set(false);
        this.aviso.set('WhatsApp de la landing actualizado.');
      },
      error: (err) => {
        this.guardandoWhatsapp.set(false);
        this.errorWhatsapp.set(String(err?.error?.message || 'No se pudo guardar el WhatsApp.'));
      },
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.http.get<PlanApi[]>(`${API_URL}/planes/`).subscribe({
      next: (lista) => {
        this.planes.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los planes.');
        this.cargando.set(false);
      },
    });
  }

  abrirEditar(plan: PlanApi): void {
    this.errorModal = '';
    this.aviso.set('');
    this.editando.set(plan);
    this.form = {
      nombre: plan.nombre,
      descripcion: plan.descripcion ?? '',
      precio_mensual: Number(plan.precio_mensual),
      precio_trimestral: Number(plan.precio_trimestral),
      precio_anual: Number(plan.precio_anual),
      maximo_agencias: plan.maximo_agencias,
      maximo_paquetes: plan.maximo_paquetes,
      maximo_buses: plan.maximo_buses,
      maximo_administradores: plan.maximo_administradores,
    };
  }

  cerrar(): void {
    if (this.guardando()) return;
    this.editando.set(null);
  }

  guardar(): void {
    const plan = this.editando();
    if (!plan || this.guardando()) return;
    if (!this.form.nombre.trim()) {
      this.errorModal = 'El nombre es obligatorio.';
      return;
    }
    this.guardando.set(true);
    this.errorModal = '';
    this.http.put(`${API_URL}/planes/${plan.id}/`, {
      nombre: this.form.nombre.trim(),
      descripcion: this.form.descripcion.trim(),
      precio_mensual: this.form.precio_mensual,
      precio_trimestral: this.form.precio_trimestral,
      precio_anual: this.form.precio_anual,
      maximo_agencias: this.vacioANull(this.form.maximo_agencias),
      maximo_paquetes: this.vacioANull(this.form.maximo_paquetes),
      maximo_buses: this.vacioANull(this.form.maximo_buses),
      maximo_administradores: this.vacioANull(this.form.maximo_administradores),
    }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.editando.set(null);
        this.aviso.set('Plan actualizado.');
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorModal = String(err?.error?.message || 'No se pudo guardar el plan.');
      },
    });
  }

  pesos(valor: number | string): string {
    return formatoPesos(Number(valor));
  }

  tope(valor: number | null, unidad: string, ilimitado: string): string {
    if (valor == null) return ilimitado;
    return `Hasta ${valor} ${unidad}`;
  }

  private vacioANull(valor: number | null): number | null {
    if (valor == null || Number.isNaN(Number(valor))) return null;
    return Number(valor);
  }

  private vacio(): FormPlan {
    return {
      nombre: '',
      descripcion: '',
      precio_mensual: null,
      precio_trimestral: null,
      precio_anual: null,
      maximo_agencias: null,
      maximo_paquetes: null,
      maximo_buses: null,
      maximo_administradores: null,
    };
  }
}
