import { AdminWithCredentials } from './admin-auth-repository.interface';

export interface TokenResult {
  accessToken: string;
  expiresAt: Date;
}

export interface ITokenService {
  generateAdminToken(admin: AdminWithCredentials): Promise<TokenResult>;
}
