import { MainSchema } from '@blackjet/database';

import { AppVariableDataType } from '../constants';

export class AppVariable implements MainSchema.NewAppVariable {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly category: string,
    public readonly dataType: AppVariableDataType,
    public readonly value: string,
    public readonly activeStatus: boolean,
    public readonly unlisted: boolean,
    public readonly createdAt: Date,
    public readonly modifiedAt: Date,
  ) {}

  static fromDb(data: MainSchema.AppVariable): AppVariable {
    return new AppVariable(
      data.id,
      data.name,
      data.category,
      data.dataType,
      data.value,
      data.activeStatus,
      data.unlisted,
      data.createdAt,
      data.modifiedAt,
    );
  }

  getValue(): string {
    return this.value;
  }
}
