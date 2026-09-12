import * as React from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Input } from "@/components/ui/input";

import { Search } from "lucide-react";

type SearchableSelectOption = {
  value: string;
  label: string;
};

type SearchableSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  className?: string;
};

export function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyText = "No results found.",
  disabled = false,
  loading = false,
  error = false,
  className,
}: SearchableSelectProps) {
  const [search, setSearch] = React.useState("");

  const filteredOptions = React.useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return options;
    }

    return options.filter((option) =>
      option.label.toLowerCase().includes(keyword),
    );
  }, [options, search]);

  const uniqueOptions = React.useMemo(() => {
    const seen = new Set<string>();

    return filteredOptions.filter((option) => {
      const normalizedValue = option.value.trim();

      if (!normalizedValue) {
        return false;
      }

      if (seen.has(normalizedValue)) {
        return false;
      }

      seen.add(normalizedValue);

      return true;
    });
  }, [filteredOptions]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSearch("");
    }
  };

  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      onOpenChange={handleOpenChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={`h-9 w-full ${
          error
            ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
            : ""
        } ${className ?? ""}`}
      >
        <SelectValue placeholder={loading ? "Loading..." : placeholder} />
      </SelectTrigger>

      <SelectContent
        position="popper"
        align="start"
        className="w-[var(--radix-select-trigger-width)] p-0"
      >
        <div
          className="border-b bg-popover p-2"
          onKeyDown={(event) => {
            event.stopPropagation();
          }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
              }}
              placeholder={searchPlaceholder}
              className="h-8 pl-8"
              autoFocus
            />
          </div>
        </div>

        <div className="max-h-[240px] overflow-y-auto p-1">
          {uniqueOptions.length === 0 ? (
            <div className="px-2 py-6 text-center text-xs text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            uniqueOptions.map((option, index) => (
              <SelectItem
                key={`searchable-select-${option.value}-${index}`}
                value={option.value}
              >
                {option.label}
              </SelectItem>
            ))
          )}
        </div>
      </SelectContent>
    </Select>
  );
}
