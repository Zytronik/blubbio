import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_PREFIX, APP_NAME, APP_VERSION } from '@blubbio/shared';

/** Swagger UI under `/api`, the JSON under `/api-json`. DTOs are documented by the CLI plugin. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(`${APP_NAME} API`)
    .setDescription(`REST API for ${APP_NAME}`)
    .setVersion(APP_VERSION)
    .addBearerAuth()
    .build();
  SwaggerModule.setup(API_PREFIX, app, () => SwaggerModule.createDocument(app, config), {
    customSiteTitle: `${APP_NAME} API`,
  });
}
