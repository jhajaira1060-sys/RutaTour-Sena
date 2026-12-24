import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import { API_URL } from '../api';

/** La misma forma que devuelve POST /api/login/, más el correo de esa credencial. */
export interface RespuestaSesion {
  access?: string;
  token?: string;
  refresh?: string;
  rol_id?: number;
  agencia_id?: number | null;
  correo?: string;
  message?: string;
  usuario?: { rol_id?: number; agencia_id?: number | null };
}

/** Misma espera que el login con contraseña: el arranque en frío de Render puede tardar cerca de un minuto. */
const MS_LIMITE_BIOMETRIA = 90000;

@Injectable({ providedIn: 'root' })
export class BiometriaService {
  private readonly api = API_URL;

  constructor(private http: HttpClient) {}


  async haySensor(): Promise<boolean> {
    if (typeof PublicKeyCredential === 'undefined') {
      return false;
    }
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      return false;
    }
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  }

  etiqueta(): string {
    const agente = navigator.userAgent;
    if (/iPhone|iPad/.test(agente)) return 'Face ID';
    if (/Mac/.test(agente)) return 'Touch ID';
    if (/Win/.test(agente)) return 'Windows Hello';
    if (/Android/.test(agente)) return 'huella o biometría';
    return 'biometría de este dispositivo';
  }


  activar(): Observable<void> {
    return this.http
      .post<PublicKeyCredentialCreationOptionsJSON>(`${this.api}/webauthn/registro/opciones/`, {})
      .pipe(
        timeout(MS_LIMITE_BIOMETRIA),
        switchMap((opciones) => from(startRegistration({ optionsJSON: opciones }))),
        switchMap((credencial) =>
          this.http.post<void>(`${this.api}/webauthn/registro/verificar/`, credencial).pipe(timeout(MS_LIMITE_BIOMETRIA))
        )
      );
  }

  /** En el login, sin contraseña. La ruta lleva /login/ y el interceptor no manda token. */
  entrar(): Observable<RespuestaSesion> {
    return this.http
      .post<PublicKeyCredentialRequestOptionsJSON>(`${this.api}/webauthn/login/opciones/`, {})
      .pipe(
        timeout(MS_LIMITE_BIOMETRIA),
        switchMap((opciones) => from(startAuthentication({ optionsJSON: opciones }))),
        switchMap((credencial) =>
          this.http
            .post<RespuestaSesion>(`${this.api}/webauthn/login/verificar/`, credencial)
            .pipe(timeout(MS_LIMITE_BIOMETRIA))
        )
      );
  }
}
