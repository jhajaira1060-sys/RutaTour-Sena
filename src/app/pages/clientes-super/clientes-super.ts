import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../api';
import { PageHeader } from '../../shared/page-header/page-header';
import { EstadoVacio } from '../../shared/estado-vacio/estado-vacio';

interface Cliente {
  id: number;
  nombre_completo: string;
  agencia_id: number | null;
  tipo_documento: string;
  numero_documento: string;
  correo: string;
  telefono: string;
  activo?: boolean;
  foto_url?: string | null;
}

/** Clientes registrados por su cuenta en la app: no pertenecen a ninguna agencia y solo los ve el Súper Admin. */
@Component({
  selector: 'app-clientes-super',
  imports: [PageHeader, EstadoVacio],
  templateUrl: './clientes-super.html'
})
export class ClientesSuper implements OnInit {
  private http = inject(HttpClient);

  private clientes = signal<Cliente[]>([]);
  cargando = signal(true);
  error = signal('');
  /** Id del cliente cuyo estado se está guardando (evita dobles clics). */
  guardandoId = signal<number | null>(null);
  independientes = computed(() => this.clientes().filter((cliente) => cliente.agencia_id == null));

  ngOnInit(): void {
    this.http.get<Cliente[]>(`${API_URL}/usuario/`, { params: { rol_id: '4' } }).subscribe({
      next: (lista) => {
        this.clientes.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los clientes.');
        this.cargando.set(false);
      }
    });
  }

  estaSuspendido(cliente: Cliente): boolean {
    return cliente.activo === false;
  }

  /** Suspende o reactiva la cuenta. El backend valida el permiso y cierra las sesiones del suspendido. */
  alternarSuspension(cliente: Cliente): void {
    if (this.guardandoId() != null) {
      return;
    }
    const activo = this.estaSuspendido(cliente);
    this.error.set('');
    this.guardandoId.set(cliente.id);
    this.http.put(`${API_URL}/usuario/${cliente.id}/`, { activo }).subscribe({
      next: () => {
        this.clientes.update((lista) => lista.map((c) => (c.id === cliente.id ? { ...c, activo } : c)));
        this.guardandoId.set(null);
      },
      error: (err) => {
        this.error.set(String(err?.error?.message || 'No se pudo cambiar la suspensión.'));
        this.guardandoId.set(null);
      }
    });
  }
}
