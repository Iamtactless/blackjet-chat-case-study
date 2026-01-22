import { MainSchema } from '@blackjet/database';
import { createZodDto } from 'nestjs-zod';

export const getMembershipActivationAllowedResponseSchema = MainSchema.selectAppVariableSchema;

export class GetMembershipActivationResponseDto extends createZodDto(
  getMembershipActivationAllowedResponseSchema,
) {}
