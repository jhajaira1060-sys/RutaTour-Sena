import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../shared/page-header/page-header';
import { CuentaEmpresa, CuentaEmpresaStore } from './cuenta-empresa';

@Component({
  selector: 'app-cuenta-super',
  imports: [FormsModule, PageHeader],
  templateUrl: './cuenta-super.html',
  styleUrl: './cuenta-super.css',
})
export class CuentaSuper {
  private store = inject(CuentaEmpresaStore);
  form: CuentaEmpresa = { ...this.store.cuenta() };
  aviso = signal('');
  error = signal('');

  guardar(): void {
    this.aviso.set('');
    if (!this.form.banco.trim() || !this.form.numero.trim() || !this.form.titular.trim()) {
      this.error.set('Escribe el banco, el número de cuenta y el titular.');
      return;
    }
    this.error.set('');
    this.store.guardar(this.form);
    this.form = { ...this.store.cuenta() };
    this.aviso.set('Guardado. El administrador verá estos datos al pagar el plan.');
  }
}
