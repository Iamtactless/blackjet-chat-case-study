/**
 * Example NestJS integration with the @blackjet/swagger library
 *
 * This example demonstrates how to:
 * 1. Set up Swagger in a NestJS application
 * 2. Use the decorators for endpoints
 * 3. Use the models
 */

import { Controller, Get, HttpStatus, Injectable, Module, Param } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ApiProperty } from '@nestjs/swagger';

// Import from our swagger library
import {
  ApiAuth,
  ApiDocOperation,
  ApiDocResponse,
  ApiModels,
  ApiPaginatedResponse,
  PaginatedResponseModel,
  setupSwagger,
} from '@blackjet/swagger';

// Example DTO
class UserDto {
  @ApiProperty({
    description: 'User ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'User email',
    example: 'user@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User name',
    example: 'John Doe',
  })
  name: string;
}

// Example Service
@Injectable()
class UserService {
  private users = [
    { id: '1', name: 'John Doe', email: 'john@example.com' },
    { id: '2', name: 'Jane Smith', email: 'jane@example.com' },
  ];

  findAll(): PaginatedResponseModel<UserDto> {
    return {
      data: this.users,
      metadata: {
        totalItems: this.users.length,
        itemCount: this.users.length,
        itemsPerPage: 10,
        totalPages: 1,
        currentPage: 1,
      },
    };
  }

  findOne(id: string): UserDto | undefined {
    return this.users.find(user => user.id === id);
  }
}

// Example Controller with Swagger decorators
@Controller('users')
@ApiModels(UserDto)
class UserController {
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

// Example module
@Module({
  controllers: [UserController],
  providers: [UserService],
})
class AppModule {}

// Bootstrap the application
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Setup Swagger with our library
  await setupSwagger(app, {
    title: 'User API',
    description: 'API for managing users',
    version: '1.0.0',
    path: '/api/swagger',
    redocPath: '/api/docs',
    tags: [{ name: 'Users', description: 'User management endpoints' }],
  });

  await app.listen(3000);
  console.log('Application is running on: http://localhost:3000');
  console.log('Swagger UI is available at: http://localhost:3000/api/swagger');
  console.log('ReDoc is available at: http://localhost:3000/api/docs');
}

// This is just an example file and doesn't need to be run
// bootstrap().catch(err => console.error('Bootstrap error:', err));

/**
 * This is an example file to demonstrate usage.
 * In a real application, you would split these components into separate files.
 */
