import { Test, TestingModule } from '@nestjs/testing';

import { GetMembershipActivationUseCase } from '../get-membership-activation-allowed.use-case';
import { ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME } from '../../../constants';
import { MembershipActivationAllowedNotFoundException } from '../../../exceptions';

jest.mock('@blackjet/logger');
jest.mock('@blackjet/database');

describe('GetMembershipActivationUseCase', () => {
  let module: TestingModule;
  let useCase: GetMembershipActivationUseCase;
  let mockAppVariableRepository: { findByName: jest.Mock };

  beforeEach(async () => {
    mockAppVariableRepository = { findByName: jest.fn() };

    module = await Test.createTestingModule({
      providers: [
        GetMembershipActivationUseCase,
        {
          provide: 'IAppVariableRepository',
          useValue: mockAppVariableRepository,
        },
      ],
    }).compile();

    useCase = module.get<GetMembershipActivationUseCase>(GetMembershipActivationUseCase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns the app variable when repository finds it', async () => {
    const appVariable = {
      name: ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME,
      value: true,
    };
    mockAppVariableRepository.findByName.mockResolvedValue(appVariable);

    const result = await useCase.execute();

    expect(mockAppVariableRepository.findByName).toHaveBeenCalledWith(
      ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME,
    );
    expect(result).toBe(appVariable);
  });

  it('throws MembershipActivationAllowedNotFoundException when not found', async () => {
    mockAppVariableRepository.findByName.mockResolvedValue(null);

    await expect(useCase.execute()).rejects.toBeInstanceOf(
      MembershipActivationAllowedNotFoundException,
    );

    expect(mockAppVariableRepository.findByName).toHaveBeenCalledWith(
      ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME,
    );
  });

  it('propagates repository errors', async () => {
    const repoError = new Error('database failure');
    mockAppVariableRepository.findByName.mockRejectedValue(repoError);

    await expect(useCase.execute()).rejects.toThrowError(repoError.message);

    expect(mockAppVariableRepository.findByName).toHaveBeenCalledWith(
      ALLOW_MEMBERSHIP_ACTIVIATION_VARIABLE_NAME,
    );
  });
});
