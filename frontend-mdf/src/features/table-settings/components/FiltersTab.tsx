import { useState } from "react";

import type {
  TableSetting,
  FilterRule,
  FilterOperator,
} from "../types/table-setting.types";

import { Input } from "@/components/ui/input";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { Button } from "@/components/ui/button";

// import { FieldCombobox } from "@/components/common/FieldCombobox";

import { Plus, Trash2, Filter, Lock, SlidersHorizontal } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";

type Props = {
  config: TableSetting;
  setConfig: React.Dispatch<React.SetStateAction<TableSetting>>;
};

const operators: FilterOperator[] = [
  "equals",
  "not equals",
  "contains",
  "greater than",
  "less than",
];

/**
 * DEFAULT RULE TEMPLATE
 *
 * Jangan hardcode "equals" di reset logic.
 */
const EMPTY_RULE: FilterRule = {
  key: "",
  operator: "contains",
  value: "",
};

export default function FiltersTab({ config, setConfig }: Props) {
  const [defaultRule, setDefaultRule] = useState<FilterRule>(EMPTY_RULE);

  const [fixedRule, setFixedRule] = useState<FilterRule>(EMPTY_RULE);

  /**
   * =========================
   * ADD RULE
   * =========================
   */
  const addRule = (type: "default" | "fixed", rule: FilterRule) => {
    if (!rule.key) return;

    setConfig((prev) => ({
      ...prev,
      filters: {
        ...prev.filters,
        [type]: [...(prev.filters?.[type] || []), rule],
      },
    }));
  };

  /**
   * =========================
   * REMOVE RULE
   * =========================
   */
  const removeRule = (type: "default" | "fixed", index: number) => {
    setConfig((prev) => ({
      ...prev,
      filters: {
        ...prev.filters,
        [type]: prev.filters[type].filter((_, i) => i !== index),
      },
    }));
  };

  const toText = (v: FilterRule["value"]) =>
    v === null || v === undefined ? "" : String(v);

  const defaultFields = config.columns
    .filter((c) => c.visible)
    .map((c) => ({
      key: c.key,
      label: c.label,
    }));

  const allFields = config.columns.map((c) => ({
    key: c.key,
    label: c.label,
  }));

  /**
   * =========================
   * RENDER BUILDER
   * =========================
   */
  const renderBuilder = (
    title: string,
    description: string,
    rule: FilterRule,
    setRule: React.Dispatch<React.SetStateAction<FilterRule>>,
    type: "default" | "fixed",
    fields: { key: string; label: string }[],
  ) => {
    const rules = config.filters[type];

    const isFixed = type === "fixed";

    return (
      <div className="rounded-lg border bg-background shadow-sm">
        {/* =========================
            HEADER
        ========================= */}
        <div className="flex items-start justify-between border-b px-5 py-4">
          <div className="flex gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                isFixed
                  ? "bg-muted text-foreground"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {isFixed ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Filter className="h-4 w-4" />
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold">{title}</h3>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            </div>
          </div>

          <div className="rounded-md border bg-muted/40 px-2 py-1 text-[11px] font-medium text-muted-foreground">
            {rules.length} {rules.length === 1 ? "rule" : "rules"}
          </div>
        </div>

        {/* =========================
            BUILDER
        ========================= */}
        <div className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Add filter rule
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            {/* FIELD */}
            <div className="col-span-5">
              <SearchableSelect
                value={rule.key}
                onValueChange={(value) =>
                  setRule((prev) => ({
                    ...prev,
                    key: value,
                  }))
                }
                options={fields.map((field) => ({
                  value: field.key,
                  label: field.label,
                }))}
                placeholder="Select field"
                searchPlaceholder="Search field..."
                emptyText="No field found."
              />
            </div>

            {/* OPERATOR */}
            <div className="col-span-3">
              <Select
                value={rule.operator}
                onValueChange={(value: FilterOperator) =>
                  setRule((prev) => ({
                    ...prev,
                    operator: value,
                  }))
                }
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {operators.map((op) => (
                    <SelectItem key={op} value={op} className="text-xs">
                      {op}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* VALUE */}
            <div className="col-span-3">
              <Input
                className="h-9 text-xs"
                placeholder="Enter value..."
                value={toText(rule.value)}
                onChange={(e) =>
                  setRule((prev) => ({
                    ...prev,
                    value: e.target.value,
                  }))
                }
              />
            </div>

            {/* ADD */}
            <div className="col-span-1">
              <Button
                type="button"
                size="icon"
                className="h-9 w-full"
                disabled={!rule.key}
                onClick={() => {
                  addRule(type, rule);

                  setRule((prev) => ({
                    ...EMPTY_RULE,
                    operator: prev.operator || "contains",
                  }));
                }}
                title="Add filter"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* =========================
              RULE LIST
          ========================= */}
          {rules.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              {/* LIST HEADER */}
              <div className="grid grid-cols-[1fr_150px_1fr_40px] items-center gap-3 border-b bg-muted/30 px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                <span>Field</span>
                <span>Operator</span>
                <span>Value</span>
                <span />
              </div>

              {/* RULES */}
              <div className="divide-y">
                {rules.map((f, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[1fr_150px_1fr_40px] items-center gap-3 px-3 py-2.5 text-xs transition-colors hover:bg-muted/30"
                  >
                    {/* FIELD */}
                    <div className="truncate font-medium">
                      {config.columns.find((c) => c.key === f.key)?.label ??
                        f.key}
                    </div>

                    {/* OPERATOR */}
                    <div>
                      <span className="inline-flex rounded-md border bg-muted/40 px-2 py-1 text-[11px] font-medium">
                        {f.operator}
                      </span>
                    </div>

                    {/* VALUE */}
                    <div className="truncate text-muted-foreground">
                      {toText(f.value) || <span className="italic">Empty</span>}
                    </div>

                    {/* DELETE */}
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => removeRule(type, i)}
                        title="Remove filter"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* =========================
               EMPTY STATE
            ========================= */
            <div className="flex min-h-[90px] items-center justify-center rounded-md border border-dashed bg-muted/20">
              <div className="text-center">
                <p className="text-xs font-medium text-muted-foreground">
                  No filters configured
                </p>

                <p className="mt-1 text-[11px] text-muted-foreground/70">
                  Select a field above to add your first rule.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* =========================
          PAGE HEADER
      ========================= */}
      <div>
        <h2 className="text-base font-semibold tracking-tight">Filters</h2>

        <p className="mt-1 text-xs text-muted-foreground">
          Configure default and fixed filters for this entity.
        </p>
      </div>

      {/* =========================
          FILTER PANELS
      ========================= */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {renderBuilder(
          "Default Filters",
          "Filters applied automatically when the table is opened.",
          defaultRule,
          setDefaultRule,
          "default",
          defaultFields,
        )}

        {renderBuilder(
          "Fixed Filters",
          "Filters permanently applied to the table data.",
          fixedRule,
          setFixedRule,
          "fixed",
          allFields,
        )}
      </div>
    </div>
  );
}
