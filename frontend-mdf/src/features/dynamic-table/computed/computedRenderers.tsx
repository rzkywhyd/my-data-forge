import type { ReactNode } from "react";

import {
  CircleCheck,
  CircleHelp,
  CircleX,
  Clock,
  Eye,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { calculateComputedValue } from "./computedEngine";

import type {
  ComputedButtonAction,
  ComputedColumnDefinition,
  ComputedStatusVariant,
} from "@/features/table-settings/types/computed-column.types";

import { formatValue, type DataType } from "@/utils/dataFormat";

type RowData = Record<string, unknown>;

type ComputedButtonClick = (action: ComputedButtonAction, row: RowData) => void;

type ComputedCellRendererProps = {
  definition: ComputedColumnDefinition;
  row: RowData;
  onButtonClick?: ComputedButtonClick;
};

type ComputedStatusValue = {
  value: string | number | boolean | null;
  label: string;
  style: {
    variant: ComputedStatusVariant;
    icon?: string;
  };
};

const statusVariantClass: Record<ComputedStatusVariant, string> = {
  success: "border-green-200 bg-green-100 text-green-700",
  warning: "border-yellow-200 bg-yellow-100 text-yellow-700",
  danger: "border-red-200 bg-red-100 text-red-700",
  info: "border-blue-200 bg-blue-100 text-blue-700",
  neutral: "border-gray-200 bg-gray-100 text-gray-700",
};

const statusIconMap: Record<string, LucideIcon> = {
  "circle-check": CircleCheck,
  clock: Clock,
  "circle-x": CircleX,
  "circle-help": CircleHelp,
};

const buttonIconMap: Record<string, LucideIcon> = {
  pencil: Pencil,
  eye: Eye,
  "circle-x": CircleX,
  trash: Trash2,
};

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value);
};

const isComputedStatusValue = (
  value: unknown,
): value is ComputedStatusValue => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("label" in value) || !("style" in value)) {
    return false;
  }

  const style = value.style;

  if (typeof style !== "object" || style === null) {
    return false;
  }

  if (!("variant" in style)) {
    return false;
  }

  return true;
};

function ComputedStatusCell({ value }: { value: unknown }): ReactNode {
  if (!isComputedStatusValue(value)) {
    return renderValue(value);
  }

  const label = String(value.label);
  const variant = value.style.variant;
  const iconName = value.style.icon;

  const Icon = iconName ? statusIconMap[iconName] : undefined;

  return (
    <Badge variant="outline" className={statusVariantClass[variant]}>
      {Icon ? <Icon className="mr-1 h-3.5 w-3.5" /> : null}
      {label}
    </Badge>
  );
}

function ComputedButtonCell({
  definition,
  row,
  onButtonClick,
}: {
  definition: Extract<ComputedColumnDefinition, { type: "button" }>;
  row: RowData;
  onButtonClick?: ComputedButtonClick;
}): ReactNode {
  const { button } = definition;
  const Icon = buttonIconMap[button.icon];

  return (
    <Button
      type="button"
      variant="default"
      size="sm"
      className="flex h-5 cursor-pointer px-2 mt-1 text-xs items-center justify-center"
      onClick={() => {
        onButtonClick?.(button.action, row);
      }}
    >
      {Icon ? <Icon className="mr-1 h-3.5 w-3.5" /> : null}
      {button.label}
    </Button>
  );
}

export function ComputedCellRenderer({
  definition,
  row,
  onButtonClick,
}: ComputedCellRendererProps): ReactNode {
  const value = calculateComputedValue(definition, row);

  switch (definition.type) {
    case "status":
      return <ComputedStatusCell value={value} />;

    case "button":
      return (
        <ComputedButtonCell
          definition={definition}
          row={row}
          onButtonClick={onButtonClick}
        />
      );

    default: {
      const dataType = getComputedDataType(definition, value);

      return formatValue(value, dataType);
    }
  }
}

const getComputedDataType = (
  definition: ComputedColumnDefinition,
  value: unknown,
): DataType => {
  switch (definition.type) {
    case "calculation":
      return "numeric";

    case "text":
      return "text";

    case "date":
      return "integer";

    case "conditional":
      if (typeof value === "number") {
        return "numeric";
      }

      if (typeof value === "boolean") {
        return "boolean";
      }

      return "text";

    case "status":
      return "text";

    case "button":
      return "text";

    default:
      return "text";
  }
};
