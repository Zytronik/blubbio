import { API_PREFIX } from '@blubbio/shared';
import { environment } from '../../environments/environment';

/** On the API's own origin in production (`api.blubb.io`); through the dev server's proxy locally. */
export function apiUrl(path: string): string {
  return `${environment.apiUrl}/${API_PREFIX}/${path}`;
}
