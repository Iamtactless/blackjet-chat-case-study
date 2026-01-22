import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const loginRequestSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export class LoginRequestDto extends createZodDto(loginRequestSchema) {}

export interface LoginResponseDto {
  admin: {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
    roles: string[];
    permissions: Array<{
      featureId: string;
      permission: string;
    }>;
  };
  tokens: {
    accessToken: string;
    expiresAt: Date;
  };
}
