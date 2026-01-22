export interface LoginUseCaseInput {
  email: string;
  password: string;
  ipAddress: string;
  userAgent: string;
}

export interface LoginUseCaseOutput {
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
