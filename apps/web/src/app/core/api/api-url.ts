import { API_PREFIX } from '@blubbio/shared';
import { environment } from '../../../environments/environment';

export function apiUrl(path: string): string {
  return `${environment.apiUrl}/${API_PREFIX}/${path}`;
}
