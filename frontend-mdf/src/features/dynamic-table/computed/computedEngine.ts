import type {
  ComputedColumnDefinition,
  ComputedOperand,
  ConditionalCondition,
  TextPart,
} from "@/features/table-settings/types/computed-column.types";

type RowData = Record<string, unknown>;

const isBlank = (value: unknown): boolean => {
  return value === null || value === undefined || value === "";
};

const getOperandValue = (operand: ComputedOperand, row: RowData): number => {
  if (operand.type === "number") {
    return operand.value;
  }

  const value = row[operand.field];
  const numberValue = Number(value);

  return Number.isNaN(numberValue) ? 0 : numberValue;
};

const calculateValue = (
  operator: "add" | "subtract" | "multiply" | "divide",
  operands: ComputedOperand[],
  row: RowData,
): number | null => {
  if (operands.length === 0) {
    return null;
  }

  const values = operands.map((operand) => getOperandValue(operand, row));

  switch (operator) {
    case "add":
      return values.reduce((total, value) => total + value, 0);

    case "subtract":
      return values.slice(1).reduce((total, value) => total - value, values[0]);

    case "multiply":
      return values.reduce((total, value) => total * value, 1);

    case "divide": {
      const firstValue = values[0];

      if (values.slice(1).some((value) => value === 0)) {
        return null;
      }

      return values
        .slice(1)
        .reduce((total, value) => total / value, firstValue);
    }

    default:
      return null;
  }
};

const getTextPartValue = (part: TextPart, row: RowData): string => {
  if (part.type === "text") {
    return part.value;
  }

  const value = row[part.field];

  if (isBlank(value)) {
    return "";
  }

  return String(value);
};

const buildTextValue = (
  parts: TextPart[],
  separator: string,
  row: RowData,
): string => {
  return parts
    .map((part) => getTextPartValue(part, row))
    .filter((value) => value !== "")
    .join(separator);
};

const compareValues = (
  actualValue: unknown,
  expectedValue: unknown,
): number => {
  if (typeof actualValue === "number" && typeof expectedValue === "number") {
    return actualValue - expectedValue;
  }

  const actualText = String(actualValue ?? "").toLowerCase();
  const expectedText = String(expectedValue ?? "").toLowerCase();

  if (actualText === expectedText) {
    return 0;
  }

  return actualText < expectedText ? -1 : 1;
};

const checkCondition = (
  condition: ConditionalCondition,
  row: RowData,
): boolean => {
  const actualValue = row[condition.field];

  switch (condition.operator) {
    case "equals":
      return compareValues(actualValue, condition.value) === 0;

    case "not_equals":
      return compareValues(actualValue, condition.value) !== 0;

    case "less_than":
      return compareValues(actualValue, condition.value) < 0;

    case "less_than_or_equal":
      return compareValues(actualValue, condition.value) <= 0;

    case "greater_than":
      return compareValues(actualValue, condition.value) > 0;

    case "greater_than_or_equal":
      return compareValues(actualValue, condition.value) >= 0;

    case "is_null":
      return isBlank(actualValue);

    case "not_null":
      return !isBlank(actualValue);

    default:
      return false;
  }
};

const calculateAge = (value: unknown): number | null => {
  if (isBlank(value)) {
    return null;
  }

  const birthDate = new Date(String(value));

  if (Number.isNaN(birthDate.getTime())) {
    return null;
  }

  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }

  return age;
};

const calculateDateValue = (
  operation: "age" | "year" | "month" | "day",
  value: unknown,
): number | string | null => {
  if (isBlank(value)) {
    return null;
  }

  if (operation === "age") {
    return calculateAge(value);
  }

  const date = new Date(String(value));

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  switch (operation) {
    case "year":
      return date.getFullYear();

    case "month":
      return date.getMonth() + 1;

    case "day":
      return date.getDate();

    default:
      return null;
  }
};

export const calculateComputedValue = (
  definition: ComputedColumnDefinition,
  row: RowData,
): unknown => {
  switch (definition.type) {
    case "calculation":
      return calculateValue(
        definition.calculation.operator,
        definition.calculation.operands,
        row,
      );

    case "text":
      return buildTextValue(
        definition.text.parts,
        definition.text.separator ?? "",
        row,
      );

    case "conditional": {
      const matchedCondition = definition.conditional.conditions.find(
        (condition) => checkCondition(condition, row),
      );

      return matchedCondition?.result ?? definition.conditional.defaultResult;
    }

    case "status": {
      const actualValue = row[definition.status.field];

      const statusValue = definition.status.values.find(
        (item) => compareValues(item.value, actualValue) === 0,
      );

      return statusValue ?? definition.status.defaultValue;
    }

    case "date":
      return calculateDateValue(
        definition.date.operation,
        row[definition.date.field],
      );

    case "button":
      return definition.button;

    default:
      return null;
  }
};
