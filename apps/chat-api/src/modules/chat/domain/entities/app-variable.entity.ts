import { MainSchema } from '@blackjet/database';

export type AppVariableProps = MainSchema.AppVariable;

export class AppVariable implements AppVariableProps {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly value: string,
    public readonly createdAt: Date,
    public readonly modifiedAt: Date,
    public readonly category: string,
    public readonly dataType: MainSchema.AppVariable['dataType'],
    public readonly activeStatus: boolean,
    public readonly unlisted: boolean,
  ) {}

  static fromDb(data: MainSchema.AppVariable): AppVariable {
    return new AppVariable(
      data.id,
      data.name,
      data.value,
      data.createdAt,
      data.modifiedAt,
      data.category,
      data.dataType,
      data.activeStatus,
      data.unlisted,
    );
  }
}
