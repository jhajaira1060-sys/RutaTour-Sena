import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { authInterceptor } from './layout/admin-layout/auth.interceptor';

import { routes } from './app.routes';
import { uiReducer } from './store/ui/ui.reducer';
import { paquetesReducer } from './store/paquetes/paquetes.reducer';
import { PaquetesEffects } from './store/paquetes/paquetes.effects';
import { busesReducer } from './store/buses/buses.reducer';
import { BusesEffects } from './store/buses/buses.effects';
import { conductoresReducer } from './store/conductores/conductores.reducer';
import { ConductoresEffects } from './store/conductores/conductores.effects';
import { hotelesReducer } from './store/hoteles/hoteles.reducer';
import { tiquetesReducer } from './store/tiquetes/tiquetes.reducer';
import { TiquetesEffects } from './store/tiquetes/tiquetes.effects';
import { reportesReducer } from './store/reportes/reportes.reducer';
import { ReportesEffects } from './store/reportes/reportes.effects';
import { agenciasSuperReducer } from './store/agencias-super/agencias-super.reducer';
import { AgenciasSuperEffects } from './store/agencias-super/agencias-super.effects';
import { administradoresSuperReducer } from './store/administradores-super/administradores-super.reducer';
import { AdministradoresSuperEffects } from './store/administradores-super/administradores-super.effects';
import { usuariosReducer } from './store/usuarios/usuarios.reducer';
import { UsuariosEffects } from './store/usuarios/usuarios.effects';
import { HotelesEffects } from './store/hoteles/hoteles.effects';
import { destinosReducer } from './store/destinos/destinos.reducer';
import { DestinosEffects } from './store/destinos/destinos.effects';
import { pasajerosReducer } from './store/pasajeros/pasajeros.reducer';
import { PasajerosEffects } from './store/pasajeros/pasajeros.effects';
import { reporteGeneralReducer } from './store/reporte-general/reporte-general.reducer';
import { ReporteGeneralEffects } from './store/reporte-general/reporte-general.effects';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    // NgRx: estado global. Cada módulo agrega su propio estado en las etapas siguientes.
    provideStore({ ui: uiReducer, paquetes: paquetesReducer, buses: busesReducer, conductores: conductoresReducer, hoteles: hotelesReducer, destinos: destinosReducer, usuarios: usuariosReducer, tiquetes: tiquetesReducer, reportes: reportesReducer, agenciasSuper: agenciasSuperReducer, administradoresSuper: administradoresSuperReducer, pasajeros: pasajerosReducer, reporteGeneral: reporteGeneralReducer }),
    provideEffects([PaquetesEffects, BusesEffects, ConductoresEffects, HotelesEffects, DestinosEffects, UsuariosEffects, TiquetesEffects, ReportesEffects, AgenciasSuperEffects, AdministradoresSuperEffects, PasajerosEffects, ReporteGeneralEffects]),
    provideClientHydration()
  ]
};
