/** `GET /api/health`: DigitalOcean's health check, and which release is running */
export interface HealthResponse {
  status: 'ok';
  version: string;
}
