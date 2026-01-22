# @blackjet/swagger

A reusable, high-performance Swagger library designed for NestJS applications in the Blackjet monorepo.

## Features

- 📚 Consistent API documentation across all NestJS applications
- 🔄 Reusable models and decorators
- 🛠️ Easy setup with minimal configuration
- 🎨 Support for both Swagger UI and ReDoc
- 🔐 Built-in authentication documentation
- 📋 Common pagination and error models
- 🧩 Extendable and customizable

## Installation

```bash
# From the root of the monorepo
pnpm add @blackjet/swagger@workspace:*
```

## Usage

### Basic Setup

In your `main.ts` file:

```typescript
import { NestFactory } from '@nestjs/core';
import { setupSwagger } from '@blackjet/swagger';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Setup Swagger documentation
  await setupSwagger(app, {
    title: 'My API',
    description: 'API documentation for My API',
    version: '1.0.0',
    path: '/api/swagger',
    redocPath: '/api/docs',
  });
  
  await app.listen(3000);
}

bootstrap();
```

### Using Decorators in Controllers

```typescript
import { Controller, Get, HttpStatus } from '@nestjs/common';
import { 
  ApiAuth, 
  ApiDocOperation, 
  ApiDocResponse,
  ApiPaginatedResponse
} from '@blackjet/swagger';

import { UserService } from './user.service';
import { UserDto } from './dto/user.dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiAuth()
  @ApiDocOperation('Get all users', 'Returns a paginated list of all users')
  @ApiPaginatedResponse(UserDto, 'List of users')
  async findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  @ApiAuth()
  @ApiDocOperation('Get user by ID')
  @ApiDocResponse(HttpStatus.OK, UserDto)
  @ApiDocResponse(HttpStatus.NOT_FOUND)
  async findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }
}
```

### Using Models

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { ApiErrorModel } from '@blackjet/swagger';

// Custom error model extending the base model
export class CustomErrorModel extends ApiErrorModel {
  @ApiProperty({
    description: 'Custom error field',
    example: 'Additional error info',
  })
  customField: string;
}
```

### Standard API Response Structure (NEW)

The library provides a standard, reusable API response structure for all endpoints:

```typescript
import {
  BaseResponseDto,
  ApiResponseDto,
  ApiMetadataModel,
  PaginationMetaModel,
} from '@blackjet/swagger';
```

#### Example: Non-paginated Response

```json
{
  "success": true,
  "statusCode": 200,
  "message": "OK",
  "data": { /* ... */ },
  "meta": {
    "timestamp": "2024-06-01T12:00:00Z",
    "path": "/api/v1/resource"
  }
}
```

#### Example: Paginated Response

```json
{
  "success": true,
  "statusCode": 200,
  "message": "OK",
  "data": [ /* ... */ ],
  "meta": {
    "timestamp": "2024-06-01T12:00:00Z",
    "path": "/api/v1/resource",
    "pagination": {
      "totalItems": 100,
      "itemCount": 10,
      "itemsPerPage": 10,
      "totalPages": 10,
      "currentPage": 1
    }
  }
}
```

- **`pagination`** is only present for list endpoints.
- All properties are documented and type-safe for Swagger/OpenAPI.
- Use `BaseResponseDto` for custom DTOs, or `ApiResponseDto<T>` for generic responses.

#### Example: Custom DTO

```typescript
import { ApiProperty, BaseResponseDto } from '@blackjet/swagger';
import { UserDto } from './user.dto';

export class UserListResponseDto extends BaseResponseDto {
  @ApiProperty({
    description: 'List of users',
    type: [UserDto],
    required: false,
  })
  data?: UserDto[];
}
```

### Advanced Configuration

```typescript
import { NestFactory } from '@nestjs/core';
import { setupSwagger } from '@blackjet/swagger';

import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  
  await setupSwagger(app, {
    title: configService.get('APP_NAME'),
    description: 'API documentation',
    version: configService.get('APP_VERSION'),
    path: '/api/swagger',
    redocPath: '/api/docs',
    enabled: configService.get('SWAGGER_ENABLED') === 'true',
    logoUrl: 'https://assets.example.com/logo.svg',
    tags: [
      { name: 'Users', description: 'User management endpoints' },
      { name: 'Auth', description: 'Authentication endpoints' },
    ],
    securitySchemes: [
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT token',
        in: 'header',
      }
    ],
  });
  
  await app.listen(3000);
}

bootstrap();
```

## API Reference

### setupSwagger(app, options)

Sets up Swagger documentation for a NestJS application.

#### Parameters

- `app` - NestJS application instance
- `options` - Configuration options
  - `title` - The application title (required)
  - `description` - API description (default: 'API documentation')
  - `version` - API version (default: '1.0.0')
  - `path` - Path for Swagger UI (default: '/api/swagger')
  - `redocPath` - Path for ReDoc UI (default: '/api/docs')
  - `enabled` - Whether Swagger is enabled (default: true)
  - `logoUrl` - URL for logo in ReDoc
  - `tags` - Array of tag objects with name and description
  - `securitySchemes` - Array of security scheme objects

### Decorators

- `ApiAuth(...decorators)` - Adds bearer token auth to Swagger docs
- `ApiAuthEnhanced(...models)` - Adds auth and registers models
- `ApiDocOperation(summary, description?)` - Documents API operations
- `ApiDocResponse(statusCode, type?, description?)` - Documents API responses
- `ApiPaginatedResponse(type, description?)` - Documents paginated responses
- `ApiDocBody(type, description?)` - Documents request bodies
- `ApiModels(...models)` - Registers multiple models with Swagger

### Models

- `BaseResponseDto` - Standard base response DTO for all APIs
- `IApiResponseDto<T>` - Generic response DTO
- `ApiMetadataModel` - Metadata for all responses (includes optional pagination)
- `PaginationMetaModel` - Pagination metadata model
- `ApiErrorModel` - Standard error response model

## Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Submit a PR

## License

UNLICENSED - © Blackjet

## Decorators

The library provides several decorators to make Swagger documentation easier:

- `ApiDocOperation(summary, description?)` - Documents API operations
- `ApiDocResponse(statusCode, type?, description?)` - Documents API responses
- `ApiPaginatedResponse(type, description?)` - Documents paginated responses
- `ApiDocBody(type, description?)` - Documents request bodies

### Using ApiDocBody

The `ApiDocBody` decorator is used to document request bodies in your controllers. It automatically registers the model with Swagger and creates the proper schema reference.

```typescript
@Post('login')
@ApiDocBody(LoginRequestDto, 'Login credentials')
async login(@Body() loginDto: LoginRequestDto) {
  // Your implementation
}
```

For complex DTOs with nested objects, make sure to:

1. Use `@ApiProperty()` decorators on all properties in your DTOs
2. Register any nested models with `@ApiExtraModels()` at the controller level

Example with nested DTOs:

```typescript
// Define your DTOs
class AddressDto {
  @ApiProperty()
  street: string;

  @ApiProperty()
  city: string;
}

class UserDto {
  @ApiProperty()
  name: string;

  @ApiProperty({ type: AddressDto })
  address: AddressDto;
}

// In your controller
@ApiExtraModels(AddressDto) // Register nested models
@Controller('users')
export class UserController {
  @Post()
  @ApiDocBody(UserDto, 'User data')
  async createUser(@Body() user: UserDto) {
    // Implementation
  }
}
```

## Troubleshooting

If your schemas are not appearing in Swagger:

1. Make sure all properties in your DTOs have `@ApiProperty()` decorators
2. Register any nested DTOs with `@ApiExtraModels()` at the controller level
3. For complex nested structures, use `@ApiExtraModels()` at the module level
4. When using the `setupSwagger()` function, provide any additional models in the `extraModels` option

```typescript
// In your main.ts or bootstrap file
await setupSwagger(app, {
  title: 'My API',
  extraModels: [UserDto, AddressDto, OtherDto],
});
```
