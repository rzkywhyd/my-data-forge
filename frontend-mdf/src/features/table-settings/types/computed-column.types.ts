export type ComputedColumnType = "calculation" | "button" | "flag";

export type ComputedColumnOperator =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "eq"
  | "neq"
  | "lt"
  | "lte"
  | "gt"
  | "gte"
  | "not_null"
  | "is_null";

export interface CalculationConfig {
  operator: ComputedColumnOperator;
  label: number;
}

export interface FlagCondition {
  field: string;
  operator: ComputedColumnOperator;
  value?: string | number | boolean | null;
  result: string;
}

export interface FlagConfig {
  conditions: FlagCondition[];
  defaultResult: string;
}

export interface ButtonConfig {
  label: string;
  icon: string;
  action: string;
}

export interface ComputedColumnDefinition {
  code: string;
  label: string;
  type: ComputedColumnType;
  dependencies: string[];
  calculation?: CalculationConfig;
  flag?: FlagConfig;
  button?: ButtonConfig;
}
