export type DataType =
  | "smallint"
  | "integer"
  | "bigint"
  | "numeric"
  | "decimal"
  | "real"
  | "double precision"
  | "date"
  | "timestamp"
  | "timestamp without time zone"
  | "timestamp with time zone"
  | "boolean"
  | "character varying"
  | "varchar"
  | "text";

export type DataFormatConfig = {
  align: "left" | "center" | "right";
  format?: string;
};

export const getDataFormat = (dataType: DataType): DataFormatConfig => {
  switch (dataType) {
    case "smallint":
    case "integer":
      return {
        align: "center",
        format: "0",
      };

    case "numeric":
    case "decimal":
    case "real":
    case "double precision":
      return {
        align: "right",
        format: "#,##0.00",
      };

    case "date":
      return {
        align: "center",
        format: "yyyy-MM-dd",
      };

    case "timestamp":
    case "timestamp without time zone":
    case "timestamp with time zone":
      return {
        align: "center",
        format: "yyyy-MM-dd HH:mm:ss",
      };

    case "boolean":
      return {
        align: "center",
      };

    case "character varying":
    case "varchar":
    case "text":
    default:
      return {
        align: "left",
      };
  }
};

export const formatValue = (value: unknown, dataType: DataType): string => {
  if (value === null || value === undefined) {
    return "";
  }

  switch (dataType) {
    case "smallint":
    case "integer":
    case "bigint":
      return Number(value).toLocaleString("en-US", {
        maximumFractionDigits: 0,
      });

    case "numeric":
    case "decimal":
    case "real":
    case "double precision":
      return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    case "date": {
      const date = new Date(String(value));

      if (Number.isNaN(date.getTime())) {
        return String(value);
      }

      return date.toISOString().slice(0, 10);
    }

    case "timestamp":
    case "timestamp without time zone":
    case "timestamp with time zone": {
      const date = new Date(String(value));

      if (Number.isNaN(date.getTime())) {
        return String(value);
      }

      return date.toISOString().replace("T", " ").slice(0, 19);
    }

    case "boolean":
      return value ? "Yes" : "No";

    default:
      return String(value);
  }
};
