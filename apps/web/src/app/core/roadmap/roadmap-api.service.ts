import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  FeatureRequest,
  FeatureStatus,
  FeatureStatusChange,
  NewFeatureRequest,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class RoadmapApiService {
  private readonly http = inject(HttpClient);

  all(): Promise<FeatureRequest[]> {
    return firstValueFrom(this.http.get<FeatureRequest[]>(apiUrl('roadmap')));
  }

  post(request: NewFeatureRequest): Promise<FeatureRequest> {
    return firstValueFrom(this.http.post<FeatureRequest>(apiUrl('roadmap'), request));
  }

  vote(id: number, wanted: boolean): Promise<FeatureRequest> {
    const url = apiUrl(`roadmap/${id}/vote`);
    return firstValueFrom(
      wanted ? this.http.put<FeatureRequest>(url, null) : this.http.delete<FeatureRequest>(url),
    );
  }

  setStatus(id: number, status: FeatureStatus): Promise<FeatureRequest> {
    const body: FeatureStatusChange = { status };
    return firstValueFrom(
      this.http.put<FeatureRequest>(apiUrl(`admin/roadmap/${id}/status`), body),
    );
  }

  remove(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(apiUrl(`admin/roadmap/${id}`)));
  }
}
