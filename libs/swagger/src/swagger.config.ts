import { RedocModule, RedocOptions } from '@jozefazz/nestjs-redoc';
import { INestApplication, Type } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { patchNestJsSwagger } from 'nestjs-zod';

import { setupSwaggerModels } from './swagger-enhanced';

/**
 * Configuration options for Swagger setup
 */
export interface SwaggerOptions {
  /**
   * The application title
   */
  title: string;

  /**
   * Application description shown in Swagger UI
   */
  description?: string;

  /**
   * API version
   */
  version?: string;

  /**
   * Path where Swagger UI will be hosted
   */
  path?: string;

  /**
   * Path where ReDoc will be hosted
   */
  redocPath?: string;

  /**
   * Whether Swagger should be enabled
   */
  enabled?: boolean;

  /**
   * Custom logo URL for ReDoc
   */
  logoUrl?: string;

  /**
   * Tags to add to the Swagger documentation
   */
  tags?: { name: string; description: string }[];

  /**
   * Custom security schemes
   */
  securitySchemes?: {
    type: 'http' | 'apiKey' | 'oauth2' | 'openIdConnect';
    scheme?: string;
    bearerFormat?: string;
    name?: string;
    description?: string;
    in?: 'header' | 'query' | 'cookie';
  }[];

  /**
   * Additional models to register with Swagger
   */
  extraModels?: Type<unknown>[];
}

/**
 * Default Swagger configuration options
 */
const defaultOptions: Partial<SwaggerOptions> = {
  description: 'API documentation',
  version: '1.0.0',
  path: '/api/swagger',
  redocPath: '/api/docs',
  enabled: true,
  extraModels: [],
};

/**
 * Setup Swagger documentation for the application
 * @param app NestJS application instance
 * @param options Swagger configuration options
 */
export async function setupSwagger(app: INestApplication, options: SwaggerOptions): Promise<void> {
  const mergedOptions = { ...defaultOptions, ...options };

  // If Swagger is disabled, return early
  if (!mergedOptions.enabled) {
    return;
  }

  // Configure Swagger using DocumentBuilder
  const builder = new DocumentBuilder()
    .setTitle(mergedOptions.title)
    .setDescription(mergedOptions.description || '')
    .setVersion(mergedOptions.version || '1.0.0');

  // Add tags if provided
  if (mergedOptions.tags && mergedOptions.tags.length > 0) {
    mergedOptions.tags.forEach(tag => {
      builder.addTag(tag.name, tag.description);
    });
  }

  // Add security schemes if provided, otherwise add default bearer auth
  if (mergedOptions.securitySchemes && mergedOptions.securitySchemes.length > 0) {
    mergedOptions.securitySchemes.forEach((scheme, index) => {
      const id = `auth${index}`;
      if (scheme.type === 'http' && scheme.scheme === 'bearer') {
        builder.addBearerAuth(
          {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: scheme.bearerFormat || 'JWT',
            name: scheme.name || 'Authorization',
            description: scheme.description || 'Enter JWT token',
            in: scheme.in || 'header',
          },
          id,
        );
      } else if (scheme.type === 'apiKey') {
        builder.addApiKey(
          {
            type: 'apiKey',
            name: scheme.name || 'api_key',
            description: scheme.description || 'API Key',
            in: scheme.in || 'header',
          },
          id,
        );
      }
    });
  } else {
    // Default bearer auth
    builder.addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT token',
        in: 'header',
      },
      'Authorization',
    );
  }

  const documentOptions = builder.build();

  // Register global models for Swagger
  const extraModels = mergedOptions.extraModels || [];
  // Apply extra models to the document options
  setupSwaggerModels(...extraModels);
  patchNestJsSwagger();

  const document = SwaggerModule.createDocument(app, documentOptions, {
    extraModels: extraModels,
  });

  // Custom options for the Swagger UI
  const customOptions = {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  };

  // Configure ReDoc options
  const redocOptions: RedocOptions = {
    logo: {
      url: mergedOptions.logoUrl || 'https://assets.blackjet.au/images/Workmark_wh.svg',
      backgroundColor: '#000000',
      altText: mergedOptions.title,
    },
  };

  // Setup Swagger UI and ReDoc
  SwaggerModule.setup(mergedOptions.path || '/api/swagger', app, document, customOptions);

  if (mergedOptions.redocPath) {
    await RedocModule.setup(mergedOptions.redocPath, app, document, redocOptions);
  }
}
