export const APP_VARIABLE_CATEGORY = {
  GENERAL: 'GENERAL',
  MEMBERSHIP: 'MEMBERSHIP',
} as const;

export type AppVariableCategory =
  (typeof APP_VARIABLE_CATEGORY)[keyof typeof APP_VARIABLE_CATEGORY];

export const APP_VARIABLE_DATA_TYPE = {
  FLOAT: 'Float',
  INTEGER: 'Integer',
  BOOLEAN: 'Boolean',
  STRING: 'String',
  DATE: 'Date',
  TIME: 'Time',
  DATETIME: 'DateTime',
} as const;

export type AppVariableDataType =
  (typeof APP_VARIABLE_DATA_TYPE)[keyof typeof APP_VARIABLE_DATA_TYPE];
