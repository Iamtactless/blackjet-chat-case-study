export type BooleanProperties<T> = {
  [K in keyof T]: boolean;
};

export type Mutable<T> = {
  -readonly [P in keyof T]: T[P];
};
