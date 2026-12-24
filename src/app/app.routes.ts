import { Routes } from '@angular/router';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { SuperLayout } from './layout/super-layout/super-layout';
import { Inicio } from './pages/inicio/inicio';
import { Reportes } from './pages/reportes/reportes';
import { TiempoReal } from './pages/tiempo-real/tiempo-real';
import { Paquetes } from './pages/paquetes/paquetes';
import { PaqueteDetalle } from './pages/paquetes/paquete-detalle/paquete-detalle';
import { Buses } from './pages/buses/buses';
import { BusDetalle } from './pages/buses/bus-detalle/bus-detalle';
import { Conductores } from './pages/conductores/conductores';
import { ConductorDetalle } from './pages/conductores/conductor-detalle/conductor-detalle';
import { Tiquetes } from './pages/tiquetes/tiquetes';
import { Usuarios } from './pages/usuarios/usuarios';
import { Hoteles } from './pages/hoteles/hoteles';
import { HotelDetalle } from './pages/hoteles/hotel-detalle/hotel-detalle';
import { Destinos } from './pages/destinos/destinos';
import { DestinoDetalle } from './pages/destinos/destino-detalle/destino-detalle';
import { InicioSuper } from './pages/inicio-super/inicio-super';
import { DashboardSuper } from './pages/dashboard-super/dashboard-super';
import { AgenciasSuper } from './pages/agencias-super/agencias-super';
import { AgenciaDetalle } from './pages/agencias-super/agencia-detalle/agencia-detalle';
import { AgenciaDatos } from './pages/agencias-super/agencia-datos/agencia-datos';
import { AgenciaViajes } from './pages/agencias-super/agencia-viajes/agencia-viajes';
import { AdministradoresSuper } from './pages/administradores-super/administradores-super';
import { PlanesSuper } from './pages/planes-super/planes-super';
import { Membresia } from './pages/membresia/membresia';
import { ComprobantesSuper } from './pages/membresia/comprobantes-super';
import { CuentaSuper } from './pages/membresia/cuenta-super';
import { ClientesSuper } from './pages/clientes-super/clientes-super';
import { ReporteGeneralPagina } from './pages/reporte-general/reporte-general';
import { Notificaciones } from './pages/notificaciones/notificaciones';
import { NovedadDetalle } from './pages/notificaciones/novedad-detalle/novedad-detalle';
import { Login } from './login/login';
import { Landing } from './pages/landing/landing';
import { adminGuard } from './layout/admin-layout/admin.guard';
import { superGuard } from './layout/super-layout/super.guard';

export const routes: Routes = [
  { path: '', component: Landing },
  { path: 'adquirir', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: Login },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
      { path: 'inicio', component: Inicio },
      { path: 'reportes', component: Reportes },
      // RUT-85: el reporte de su agencia (el mismo cálculo que suma el reporte general del Súper Admin).
      { path: 'reporte-general', component: ReporteGeneralPagina },
      { path: 'tiempo-real', component: TiempoReal },
      { path: 'paquetes', component: Paquetes },
      { path: 'paquetes/:id', component: PaqueteDetalle },
      { path: 'buses', component: Buses },
      { path: 'buses/:id', component: BusDetalle },
      { path: 'conductores', component: Conductores },
      { path: 'conductores/:id', component: ConductorDetalle },
      { path: 'hoteles', component: Hoteles },
      { path: 'hoteles/:id', component: HotelDetalle },
      { path: 'destinos', component: Destinos },
      { path: 'destinos/:id', component: DestinoDetalle },
      { path: 'tiquetes', component: Tiquetes },
      { path: 'usuarios', component: Usuarios },
      { path: 'membresia', component: Membresia },
      // Notificaciones del administrador (HU-W-46): historial y la novedad con su viaje asociado.
      { path: 'notificaciones', component: Notificaciones },
      { path: 'novedades/:id', component: NovedadDetalle }
    ]
  },
  {
    path: 'super',
    component: SuperLayout,
    canActivate: [superGuard],
    children: [
      { path: '', redirectTo: 'inicio-super', pathMatch: 'full' },
      { path: 'inicio-super', component: InicioSuper },
      { path: 'dashboard-super', component: DashboardSuper },
      { path: 'tiempo-real', component: TiempoReal }, // NUEVO
      // RUT-86: el mismo componente de Reportes; el backend le entrega las novedades de todas las agencias.
      { path: 'novedades', component: Reportes },
      // RUT-85: reporte de operación, ventas y ocupación de todas las agencias.
      { path: 'reportes-generales', component: ReporteGeneralPagina },
      { path: 'agencias-super', component: AgenciasSuper },
      { path: 'clientes', component: ClientesSuper },
      {
        // Detalle de una agencia: las pestañas reutilizan las páginas del administrador.
        path: 'agencias-super/:agenciaId',
        component: AgenciaDetalle,
        children: [
          { path: '', redirectTo: 'datos', pathMatch: 'full' },
          { path: 'datos', component: AgenciaDatos },
          { path: 'administradores', component: AdministradoresSuper },
          { path: 'conductores', component: Conductores },
          { path: 'conductores/:id', component: ConductorDetalle },
          { path: 'buses', component: Buses },
          { path: 'buses/:id', component: BusDetalle },
          { path: 'paquetes', component: Paquetes },
          { path: 'paquetes/:id', component: PaqueteDetalle },
          { path: 'destinos', component: Destinos },
          { path: 'destinos/:id', component: DestinoDetalle },
          { path: 'hoteles', component: Hoteles },
          { path: 'hoteles/:id', component: HotelDetalle },
          { path: 'viajes', component: AgenciaViajes },
          { path: 'tiquetes', component: Tiquetes }
        ]
      },
      { path: 'administradores-super', component: AdministradoresSuper },
      { path: 'planes', component: PlanesSuper },
      { path: 'comprobantes', component: ComprobantesSuper },
      { path: 'cuenta', component: CuentaSuper }
    ]
  },
  { path: '**', redirectTo: 'admin/inicio' }
];