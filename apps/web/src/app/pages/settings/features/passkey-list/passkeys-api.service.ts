import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Passkey, PasskeyAddOptions, PasskeyAddRequest } from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api/api-url';

const URL = apiUrl('users/me/passkeys');

@Injectable({ providedIn: 'root' })
export class PasskeysApiService {
  private readonly http = inject(HttpClient);

  list(): Promise<Passkey[]> {
    return firstValueFrom(this.http.get<Passkey[]>(URL));
  }

  addOptions(): Promise<PasskeyAddOptions> {
    return firstValueFrom(this.http.post<PasskeyAddOptions>(`${URL}/options`, null));
  }

  add(request: PasskeyAddRequest): Promise<Passkey> {
    return firstValueFrom(this.http.post<Passkey>(URL, request));
  }

  rename(id: string, name: string): Promise<Passkey> {
    return firstValueFrom(this.http.patch<Passkey>(`${URL}/${id}`, { name }));
  }

  remove(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }
}
