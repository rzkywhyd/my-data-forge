import React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";

import { tableSettingService } from "../services/tableSettingService";
import type { ComputedColumnDefinition } from "../types/computed-column.types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (column: ComputedColumnDefinition) => void;
};

export default function CreateComputedColumn({
  open,
  onOpenChange,
  onCreate,
}: Props) {
  const [selectedColumn, setSelectedColumn] = React.useState("");

  const [computedColumns, setComputedColumns] = React.useState<
    ComputedColumnDefinition[]
  >([]);

  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const loadColumns = async () => {
      try {
        setLoading(true);

        const listComputed = await tableSettingService.getComputedColumns();

        console.log("Computed Columns:", listComputed);

        setComputedColumns(listComputed);
      } catch (error) {
        console.error("Failed to load computed columns:", error);
        setComputedColumns([]);
      } finally {
        setLoading(false);
      }
    };

    loadColumns();
  }, [open]);

  const computedColumnOptions = React.useMemo(() => {
    const seen = new Set<string>();

    return computedColumns
      .filter((column) => {
        const value = column.label?.trim();

        if (!value) {
          return false;
        }

        if (seen.has(value)) {
          return false;
        }

        seen.add(value);

        return true;
      })
      .map((column) => ({
        label: column.label,
        value: column.label,
      }));
  }, [computedColumns]);

  const handleCreate = () => {
    if (!selectedColumn) {
      return;
    }

    const selectedDefinition = computedColumns.find(
      (column) => column.label === selectedColumn,
    );

    if (!selectedDefinition) {
      return;
    }

    console.log("=== CREATE COMPUTED COLUMN ===");
    console.log("Selected:", selectedDefinition);

    onCreate(selectedDefinition);

    setSelectedColumn("");
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedColumn("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="default" className="cursor-pointer">
          + Add Computed Column
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Create Computed Column</DialogTitle>

          <DialogDescription className="sr-only">
            Select a computed column to add to the table.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="flex flex-col gap-2">
            <Label>Column Name</Label>

            <SearchableSelect
              value={selectedColumn}
              onValueChange={setSelectedColumn}
              options={computedColumnOptions}
              placeholder="Select Computed Column"
              searchPlaceholder="Search computed column..."
              emptyText="No computed column found."
              loading={loading}
              error={false}
            />
          </div>
        </div>

        <DialogFooter className="mt-5">
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer"
            onClick={handleCancel}
          >
            Cancel
          </Button>

          <Button
            type="button"
            className="cursor-pointer"
            disabled={!selectedColumn || loading}
            onClick={handleCreate}
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
