// export type ComputedColumnType = "calculation" | "button" | "flag";

// export type ComputedColumnOperator =
//   | "add"
//   | "subtract"
//   | "multiply"
//   | "divide"
//   | "eq"
//   | "neq"
//   | "lt"
//   | "lte"
//   | "gt"
//   | "gte"
//   | "not_null"
//   | "is_null";

// export interface CalculationConfig {
//   operator: ComputedColumnOperator;
//   label: number;
// }

// export interface FlagCondition {
//   field: string;
//   operator: ComputedColumnOperator;
//   value?: string | number | boolean | null;
//   result: string;
// }

// export interface FlagConfig {
//   conditions: FlagCondition[];
//   defaultResult: string;
// }

// export interface ButtonConfig {
//   label: string;
//   icon: string;
//   action: string;
// }

// export interface ComputedColumnDefinition {
//   code: string;
//   label: string;
//   type: ComputedColumnType;
//   dependencies: string[];
//   calculation?: CalculationConfig;
//   flag?: FlagConfig;
//   button?: ButtonConfig;
// }

export type ComputedColumnType =
  "calculation" | "text" | "conditional" | "status" | "date" | "button";

/**
 * Operator yang digunakan oleh computed column.
 */
export type ComputedOperator =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "equals"
  | "not_equals"
  | "less_than"
  | "less_than_or_equal"
  | "greater_than"
  | "greater_than_or_equal"
  | "is_null"
  | "not_null";

/**
 * Operand bisa mengambil nilai dari kolom
 * atau menggunakan angka tetap.
 *
 * Contoh:
 *
 * salary × 0.2
 *
 * salary = column
 * 0.2    = number
 */
export type ComputedOperand =
  | {
      type: "column";
      field: string;
    }
  | {
      type: "number";
      value: number;
    };

/**
 * Konfigurasi untuk computed type "calculation".
 *
 * Contoh:
 *
 * salary × 0.2
 *
 * atau nanti:
 *
 * (C + B) × A
 */
export type CalculationConfig = {
  operator: "add" | "subtract" | "multiply" | "divide";
  operands: ComputedOperand[];
};

/**
 * Bagian dari text computed column.
 *
 * Contoh:
 *
 * firstname + " " + lastname
 */
export type TextPart =
  | {
      type: "column";
      field: string;
    }
  | {
      type: "text";
      value: string;
    };

/**
 * Konfigurasi untuk computed type "text".
 */
export type TextConfig = {
  parts: TextPart[];
  separator?: string;
};

/**
 * Kondisi untuk conditional computed column.
 *
 * Contoh:
 *
 * status = "Active"
 * hasil = "Yes"
 */
export type ConditionalCondition = {
  field: string;
  operator:
    | "equals"
    | "not_equals"
    | "less_than"
    | "less_than_or_equal"
    | "greater_than"
    | "greater_than_or_equal"
    | "is_null"
    | "not_null";
  value?: string | number | boolean | null;
  result: string | number | boolean | null;
};

/**
 * Konfigurasi conditional computed column.
 */
export type ConditionalConfig = {
  conditions: ConditionalCondition[];
  defaultResult: string | number | boolean | null;
};

/**
 * Variant hanya bersifat semantic.
 *
 * Warna sebenarnya tetap dikontrol oleh Frontend.
 *
 * Jadi backend cukup mengatakan:
 *
 * success
 * warning
 * danger
 * info
 * neutral
 *
 * Frontend yang menentukan warna sebenarnya.
 */
export type ComputedStatusVariant =
  "success" | "warning" | "danger" | "info" | "neutral";

/**
 * Konfigurasi style untuk status.
 */
export type StatusStyle = {
  variant: ComputedStatusVariant;
  icon?: string;
};

/**
 * Satu kemungkinan nilai status.
 *
 * Contoh:
 *
 * Active -> badge success
 * Pending -> badge warning
 * Inactive -> badge danger
 */
export type StatusValue = {
  value: string | number | boolean | null;
  label: string;
  style: StatusStyle;
};

/**
 * Nilai default apabila value dari database
 * tidak ditemukan di daftar status.
 */
export type StatusDefaultValue = {
  label: string;
  style: StatusStyle;
};

/**
 * Konfigurasi untuk computed type "status".
 */
export type StatusConfig = {
  field: string;
  values: StatusValue[];
  defaultValue: StatusDefaultValue;
};

/**
 * Operasi yang dapat dilakukan oleh computed date.
 */
export type DateOperation = "age" | "year" | "month" | "day";

/**
 * Konfigurasi untuk computed type "date".
 *
 * Contoh:
 *
 * birth_date -> age
 */
export type DateConfig = {
  field: string;
  operation: DateOperation;
};

/**
 * Action button harus berasal dari daftar
 * action yang sudah kita tentukan.
 *
 * Tidak boleh menyimpan arbitrary JavaScript
 * dari database.
 */
export type ComputedButtonAction = "edit" | "view" | "delete";

/**
 * Konfigurasi computed button.
 */
export type ButtonConfig = {
  label: string;
  icon: string;
  action: ComputedButtonAction;
};

/**
 * Computed Column: Calculation
 */
export type CalculationComputedColumn = {
  code: string;
  label: string;
  type: "calculation";
  dependencies: string[];
  calculation: CalculationConfig;
};

/**
 * Computed Column: Text
 */
export type TextComputedColumn = {
  code: string;
  label: string;
  type: "text";
  dependencies: string[];
  text: TextConfig;
};

/**
 * Computed Column: Conditional
 */
export type ConditionalComputedColumn = {
  code: string;
  label: string;
  type: "conditional";
  dependencies: string[];
  conditional: ConditionalConfig;
};

/**
 * Computed Column: Status
 */
export type StatusComputedColumn = {
  code: string;
  label: string;
  type: "status";
  dependencies: string[];
  status: StatusConfig;
};

/**
 * Computed Column: Date
 */
export type DateComputedColumn = {
  code: string;
  label: string;
  type: "date";
  dependencies: string[];
  date: DateConfig;
};

/**
 * Computed Column: Button
 */
export type ButtonComputedColumn = {
  code: string;
  label: string;
  type: "button";
  dependencies: string[];
  button: ButtonConfig;
};

/**
 * Semua jenis computed column yang tersedia.
 *
 * Menggunakan discriminated union berdasarkan "type".
 *
 * Jadi TypeScript dapat mengetahui:
 *
 * if (column.type === "calculation")
 *
 * maka column.calculation pasti tersedia.
 */
export type ComputedColumnDefinition =
  | CalculationComputedColumn
  | TextComputedColumn
  | ConditionalComputedColumn
  | StatusComputedColumn
  | DateComputedColumn
  | ButtonComputedColumn;
