import React from "react";

import type { TableSetting, ColumnConfig } from "../types/table-setting.types";

import type { ComputedColumnDefinition } from "../types/computed-column.types";

import { Switch } from "@/components/ui/switch";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Command, CommandGroup, CommandItem } from "@/components/ui/command";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Columns3,
  GripVertical,
  Link2,
  ListOrdered,
  Search,
  X,
} from "lucide-react";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import CreateComputedColumn from "./CreateComputedColumn";

interface ColumnsTabProps {
  config: TableSetting;
  setConfig: React.Dispatch<React.SetStateAction<TableSetting>>;
  entityName?: string;
}

interface SortableColumnRowProps {
  col: ColumnConfig;

  onUpdate: (
    columnKey: string,
    updater: (column: ColumnConfig) => ColumnConfig,
  ) => void;

  onRemoveComputed?: (column: ColumnConfig) => void;

  showSettings?: boolean;
}

interface ColumnGroup {
  id: string;
  label: string;
  columns: ColumnConfig[];
  isRelation: boolean;
}

type ColumnMode = "browse" | "order";

/* =========================================================
   COLUMN HELPERS
   ========================================================= */

const isComputedColumn = (column: ColumnConfig): boolean => {
  return Boolean(column.computed_code);
};

const isRelationColumn = (column: ColumnConfig): boolean => {
  return column.key.includes(".");
};

const getRelationName = (column: ColumnConfig): string => {
  const [relationName] = column.key.split(".");

  return relationName || "Related";
};

const formatRelationName = (name: string): string => {
  return name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getRelationFieldLabel = (column: ColumnConfig): string => {
  const separator = " - ";

  if (column.label.includes(separator)) {
    return column.label
      .slice(column.label.indexOf(separator) + separator.length)
      .trim();
  }

  return column.label;
};

/**
 * Stable DnD ID.
 *
 * Normal column:
 *   field:123
 *
 * Computed column:
 *   computed:some_code
 */
const getSortableId = (column: ColumnConfig): string => {
  if (column.computed_code) {
    return `computed:${column.computed_code}`;
  }

  return `field:${String(column.field_id)}`;
};

/* =========================================================
   COLUMN DISPLAY
   ========================================================= */

const ColumnDisplay: React.FC<{
  column: ColumnConfig;
}> = ({ column }) => {
  if (!isRelationColumn(column)) {
    return <span className="truncate">{column.label}</span>;
  }

  const relationName = formatRelationName(getRelationName(column));

  const fieldLabel = getRelationFieldLabel(column);

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-4 text-secondary-foreground">
        {relationName}
      </span>

      <span className="truncate">{fieldLabel}</span>
    </div>
  );
};

/* =========================================================
   SORTABLE COLUMN ROW
   ========================================================= */

const SortableColumnRow: React.FC<SortableColumnRowProps> = ({
  col,
  onUpdate,
  onRemoveComputed,
  showSettings = true,
}) => {
  const sortableId = getSortableId(col);

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sortableId,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  /*
   * Generic event types are intentional here.
   *
   * These handlers are used by both <div> and <button>.
   * Using HTMLDivElement would cause a type error when
   * the same handler is assigned to a button.
   */
  const stopPointerPropagation = (event: React.PointerEvent) => {
    event.stopPropagation();
  };

  const stopMousePropagation = (event: React.MouseEvent) => {
    event.stopPropagation();
  };

  const handleRemoveComputed = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    onRemoveComputed?.(col);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "grid items-center",
        showSettings
          ? "grid-cols-[44px_36px_minmax(220px,1fr)_82px_124px_82px_124px_56px]"
          : "grid-cols-[44px_minmax(220px,1fr)_56px]",
        "h-8",
        "border-b",
        "text-sm",
        isDragging ? "shadow-sm" : "",
      ].join(" ")}
    >
      {showSettings ? (
        <>
          {/* =================================================
              SHOW
              ================================================= */}

          <div
            className="flex items-center justify-center"
            onPointerDown={stopPointerPropagation}
            onMouseDown={stopMousePropagation}
          >
            <Checkbox
              checked={col.visible}
              onCheckedChange={(checked) => {
                onUpdate(col.key, (current) => {
                  const visible = checked === true;

                  return {
                    ...current,
                    visible,
                    sort_enabled: visible ? current.sort_enabled : false,
                    sort_type: visible ? current.sort_type : null,
                    freeze_enabled: visible ? current.freeze_enabled : false,
                    freeze_type: visible ? current.freeze_type : null,
                  };
                });
              }}
              className="h-4 w-4"
            />
          </div>

          {/* =================================================
              MOVE
              ================================================= */}

          <div className="flex items-center justify-center">
            <button
              ref={setActivatorNodeRef}
              type="button"
              {...attributes}
              {...listeners}
              className="flex h-6 w-6 cursor-grab items-center justify-center rounded-sm text-muted-foreground hover:text-foreground active:cursor-grabbing"
              aria-label={`Move ${col.label}`}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* =================================================
              COLUMN
              ================================================= */}

          <div className="min-w-0 px-2 font-medium">
            <div className="flex min-w-0 items-center gap-2">
              <ColumnDisplay column={col} />

              {isComputedColumn(col) && (
                <>
                  <span className="shrink-0 rounded-md border bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-4 text-muted-foreground">
                    Computed
                  </span>

                  <button
                    type="button"
                    onClick={handleRemoveComputed}
                    onPointerDown={stopPointerPropagation}
                    onMouseDown={stopMousePropagation}
                    className="ml-auto flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Remove ${col.label}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* =================================================
              SORT
              ================================================= */}

          <div
            className="flex items-center justify-center"
            onPointerDown={stopPointerPropagation}
            onMouseDown={stopMousePropagation}
          >
            <Switch
              checked={Boolean(col.sort_enabled)}
              disabled={!col.visible}
              onCheckedChange={(checked) => {
                onUpdate(col.key, (current) => ({
                  ...current,
                  sort_enabled: checked,
                  sort_type: checked ? (current.sort_type ?? "asc") : null,
                }));
              }}
              className="scale-75"
            />
          </div>

          {/* =================================================
              SORT TYPE
              ================================================= */}

          <div
            className="flex items-center justify-center"
            onPointerDown={stopPointerPropagation}
            onMouseDown={stopMousePropagation}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!col.visible || !col.sort_enabled}
                  className="h-7 w-full justify-between px-2 text-xs font-normal"
                >
                  <span className="truncate">
                    {col.sort_type === "desc" ? "Descending" : "Ascending"}
                  </span>

                  {col.sort_type === "desc" ? (
                    <ArrowDown className="ml-1 h-3 w-3 shrink-0" />
                  ) : (
                    <ArrowUp className="ml-1 h-3 w-3 shrink-0" />
                  )}
                </Button>
              </PopoverTrigger>

              <PopoverContent
                className="w-36 p-0"
                align="start"
                onPointerDown={(event) => {
                  event.stopPropagation();
                }}
              >
                <Command>
                  <CommandGroup>
                    <CommandItem
                      value="ascending"
                      onSelect={() => {
                        onUpdate(col.key, (current) => ({
                          ...current,
                          sort_type: "asc",
                        }));
                      }}
                    >
                      <ArrowUp className="mr-2 h-3.5 w-3.5" />
                      Ascending
                    </CommandItem>

                    <CommandItem
                      value="descending"
                      onSelect={() => {
                        onUpdate(col.key, (current) => ({
                          ...current,
                          sort_type: "desc",
                        }));
                      }}
                    >
                      <ArrowDown className="mr-2 h-3.5 w-3.5" />
                      Descending
                    </CommandItem>
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* =================================================
              FREEZE
              ================================================= */}

          <div
            className="flex items-center justify-center"
            onPointerDown={stopPointerPropagation}
            onMouseDown={stopMousePropagation}
          >
            <Switch
              checked={Boolean(col.freeze_enabled)}
              disabled={!col.visible}
              onCheckedChange={(checked) => {
                onUpdate(col.key, (current) => ({
                  ...current,
                  freeze_enabled: checked,
                  freeze_type: checked ? (current.freeze_type ?? "left") : null,
                }));
              }}
              className="scale-75"
            />
          </div>

          {/* =================================================
              FREEZE TYPE
              ================================================= */}

          <div
            className="flex items-center justify-center"
            onPointerDown={stopPointerPropagation}
            onMouseDown={stopMousePropagation}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!col.visible || !col.freeze_enabled}
                  className="h-7 w-full justify-between px-2 text-xs font-normal"
                >
                  <span className="truncate">
                    {col.freeze_type === "right" ? "Right" : "Left"}
                  </span>

                  {col.freeze_type === "right" ? (
                    <ArrowRight className="ml-1 h-3 w-3 shrink-0" />
                  ) : (
                    <ArrowLeft className="ml-1 h-3 w-3 shrink-0" />
                  )}
                </Button>
              </PopoverTrigger>

              <PopoverContent
                className="w-28 p-0"
                align="start"
                onPointerDown={(event) => {
                  event.stopPropagation();
                }}
              >
                <Command>
                  <CommandGroup>
                    <CommandItem
                      value="left"
                      onSelect={() => {
                        onUpdate(col.key, (current) => ({
                          ...current,
                          freeze_type: "left",
                        }));
                      }}
                    >
                      <ArrowLeft className="mr-2 h-3.5 w-3.5" />
                      Left
                    </CommandItem>

                    <CommandItem
                      value="right"
                      onSelect={() => {
                        onUpdate(col.key, (current) => ({
                          ...current,
                          freeze_type: "right",
                        }));
                      }}
                    >
                      <ArrowRight className="mr-2 h-3.5 w-3.5" />
                      Right
                    </CommandItem>
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* =================================================
              ORDER
              ================================================= */}

          <div className="text-center text-xs text-muted-foreground">
            {col.order}
          </div>
        </>
      ) : (
        <>
          {/* =================================================
              MOVE
              ================================================= */}

          <div className="flex items-center justify-center">
            <button
              ref={setActivatorNodeRef}
              type="button"
              {...attributes}
              {...listeners}
              className="flex h-6 w-6 cursor-grab items-center justify-center rounded-sm text-muted-foreground hover:text-foreground active:cursor-grabbing"
              aria-label={`Move ${col.label}`}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* =================================================
              COLUMN
              ================================================= */}

          <div className="min-w-0 px-2 font-medium">
            <div className="flex min-w-0 items-center gap-2">
              <ColumnDisplay column={col} />

              {isComputedColumn(col) && (
                <>
                  <span className="shrink-0 rounded-md border bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-4 text-muted-foreground">
                    Computed
                  </span>

                  <button
                    type="button"
                    onClick={handleRemoveComputed}
                    onPointerDown={stopPointerPropagation}
                    onMouseDown={stopMousePropagation}
                    className="ml-auto flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Remove ${col.label}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* =================================================
              ORDER
              ================================================= */}

          <div className="text-center text-xs text-muted-foreground">
            {col.order}
          </div>
        </>
      )}
    </div>
  );
};

/* =========================================================
   COLUMNS TAB
   ========================================================= */

const ColumnsTab: React.FC<ColumnsTabProps> = ({
  config,
  setConfig,
  entityName = "Main Entity",
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  );

  console.log("HASIL KOLOM  ", config);

  const [mode, setMode] = React.useState<ColumnMode>("browse");

  const [search, setSearch] = React.useState("");

  const [computedColumnModalOpen, setComputedColumnModalOpen] =
    React.useState(false);

  const [expandedGroups, setExpandedGroups] = React.useState<
    Record<string, boolean>
  >({
    main: true,
  });

  /* =========================================================
     UPDATE COLUMN
     ========================================================= */

  const updateColumn = (
    columnKey: string,
    updater: (column: ColumnConfig) => ColumnConfig,
  ) => {
    setConfig((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.key === columnKey ? updater(column) : column,
      ),
    }));
  };

  /* =========================================================
     SORTED COLUMNS
     ========================================================= */

  const sortedColumns = React.useMemo(
    () => [...config.columns].sort((a, b) => a.order - b.order),
    [config.columns],
  );

  /* =========================================================
     VISIBLE COLUMNS
     ========================================================= */

  const orderColumns = React.useMemo(
    () => sortedColumns.filter((column) => column.visible),
    [sortedColumns],
  );

  /* =========================================================
     GROUP COLUMNS
     ========================================================= */

  const columnGroups = React.useMemo<ColumnGroup[]>(() => {
    const mainColumns = sortedColumns.filter(
      (column) => !isRelationColumn(column),
    );

    const relationMap = new Map<string, ColumnConfig[]>();

    const relationOrder: string[] = [];

    for (const column of sortedColumns) {
      if (!isRelationColumn(column)) {
        continue;
      }

      const relationName = getRelationName(column);

      if (!relationMap.has(relationName)) {
        relationMap.set(relationName, []);

        relationOrder.push(relationName);
      }

      relationMap.get(relationName)?.push(column);
    }

    const groups: ColumnGroup[] = [];

    if (mainColumns.length > 0) {
      groups.push({
        id: "main",
        label: entityName,
        columns: mainColumns,
        isRelation: false,
      });
    }

    for (const relationName of relationOrder) {
      const columns = relationMap.get(relationName);

      if (!columns || columns.length === 0) {
        continue;
      }

      groups.push({
        id: `relation-${relationName}`,
        label: formatRelationName(relationName),
        columns,
        isRelation: true,
      });
    }

    return groups;
  }, [sortedColumns, entityName]);

  /* =========================================================
     FILTER BROWSE
     ========================================================= */

  const filteredGroups = React.useMemo<ColumnGroup[]>(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return columnGroups;
    }

    return columnGroups
      .map((group) => {
        const filteredColumns = group.columns.filter(
          (column) =>
            column.label.toLowerCase().includes(normalizedSearch) ||
            group.label.toLowerCase().includes(normalizedSearch),
        );

        return {
          ...group,
          columns: filteredColumns,
        };
      })
      .filter((group) => group.columns.length > 0);
  }, [columnGroups, search]);

  /* =========================================================
     FILTER ORDER
     ========================================================= */

  const filteredOrderColumns = React.useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return orderColumns;
    }

    return orderColumns.filter((column) =>
      column.label.toLowerCase().includes(normalizedSearch),
    );
  }, [orderColumns, search]);

  /* =========================================================
     AUTO EXPAND WHEN SEARCHING
     ========================================================= */

  React.useEffect(() => {
    if (mode !== "browse") {
      return;
    }

    if (!search.trim()) {
      return;
    }

    setExpandedGroups((prev) => {
      const next = { ...prev };

      for (const group of filteredGroups) {
        next[group.id] = true;
      }

      return next;
    });
  }, [mode, search, filteredGroups]);

  /* =========================================================
     TOGGLE GROUP
     ========================================================= */

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !(prev[groupId] ?? false),
    }));
  };

  /* =========================================================
     CLEAR SEARCH
     ========================================================= */

  const clearSearch = () => {
    setSearch("");
  };

  /* =========================================================
     BROWSE DRAG
     ========================================================= */

  const handleBrowseDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = sortedColumns.findIndex(
      (column) => getSortableId(column) === String(active.id),
    );

    const newIndex = sortedColumns.findIndex(
      (column) => getSortableId(column) === String(over.id),
    );

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const reordered = arrayMove(sortedColumns, oldIndex, newIndex);

    const normalizedColumns = reordered.map((column, index) => ({
      ...column,
      order: index + 1,
    }));

    setConfig((prev) => ({
      ...prev,
      columns: normalizedColumns,
    }));
  };

  /* =========================================================
     ORDER DRAG
     ========================================================= */

  const handleOrderDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = orderColumns.findIndex(
      (column) => getSortableId(column) === String(active.id),
    );

    const newIndex = orderColumns.findIndex(
      (column) => getSortableId(column) === String(over.id),
    );

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const reorderedVisible = arrayMove(orderColumns, oldIndex, newIndex);

    const hiddenColumns = sortedColumns.filter((column) => !column.visible);

    const normalizedVisible = reorderedVisible.map((column, index) => ({
      ...column,
      order: index + 1,
    }));

    const normalizedHidden = hiddenColumns.map((column, index) => ({
      ...column,
      order: normalizedVisible.length + index + 1,
    }));

    setConfig((prev) => ({
      ...prev,
      columns: [...normalizedVisible, ...normalizedHidden],
    }));
  };

  /* =========================================================
     DRAG END
     ========================================================= */

  const handleDragEnd = (event: DragEndEvent) => {
    if (mode === "order") {
      handleOrderDragEnd(event);
      return;
    }

    handleBrowseDragEnd(event);
  };

  /* =========================================================
     SORTABLE IDS
     ========================================================= */

  const sortableIds = (mode === "order" ? orderColumns : sortedColumns).map(
    (column) => getSortableId(column),
  );

  /* =========================================================
     VISIBLE COUNT
     ========================================================= */

  const visibleColumnCount = sortedColumns.filter(
    (column) => column.visible,
  ).length;

  /* =========================================================
     CREATE COMPUTED COLUMN
     ========================================================= */

  const handleCreateComputedColumn = (
    computedColumn: ComputedColumnDefinition,
  ) => {
    setConfig((prev) => {
      const computedCode = computedColumn.code;

      const alreadyExists = prev.columns.some(
        (column) => column.computed_code === computedCode,
      );

      if (alreadyExists) {
        return prev;
      }

      const newColumn: ColumnConfig = {
        field_id: null,
        key: `computed:${computedCode}`,
        label: computedColumn.label,
        visible: true,
        order: prev.columns.length + 1,
        sort_enabled: false,
        sort_type: null,
        freeze_enabled: false,
        freeze_type: null,
        computed_code: computedCode,
      };

      return {
        ...prev,
        columns: [...prev.columns, newColumn],
      };
    });

    setComputedColumnModalOpen(false);
  };

  /* =========================================================
     REMOVE COMPUTED COLUMN
     ========================================================= */

  const handleRemoveComputedColumn = (column: ColumnConfig) => {
    if (!column.computed_code) {
      return;
    }

    setConfig((prev) => {
      const remainingColumns = prev.columns.filter(
        (item) => item.computed_code !== column.computed_code,
      );

      const normalizedColumns = remainingColumns.map((item, index) => ({
        ...item,
        order: index + 1,
      }));

      return {
        ...prev,
        columns: normalizedColumns,
      };
    });
  };

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <div className="w-full">
      {/* =====================================================
          MODE + SEARCH
          ===================================================== */}

      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center rounded-md border p-0.5">
          <Button
            type="button"
            variant={mode === "browse" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setMode("browse");
              setSearch("");
            }}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <Columns3 className="h-3.5 w-3.5" />
            Browse
          </Button>

          <Button
            type="button"
            variant={mode === "order" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setMode("order");
              setSearch("");
            }}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <ListOrdered className="h-3.5 w-3.5" />
            Order
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <CreateComputedColumn
            open={computedColumnModalOpen}
            onOpenChange={setComputedColumnModalOpen}
            onCreate={handleCreateComputedColumn}
          />

          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                mode === "browse" ? "Search columns..." : "Search order..."
              }
              className="h-8 pl-8 pr-8 text-xs"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {visibleColumnCount} visible
          </span>
        </div>
      </div>

      {/* =====================================================
          DND
          ===================================================== */}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortableIds}
          strategy={verticalListSortingStrategy}
        >
          <div className="w-full overflow-x-auto">
            <div
              className={mode === "browse" ? "min-w-[920px]" : "min-w-[520px]"}
            >
              {/* =================================================
                  BROWSE MODE
                  ================================================= */}

              {mode === "browse" && (
                <>
                  <div
                    className={[
                      "grid",
                      "grid-cols-[44px_36px_minmax(220px,1fr)_82px_124px_82px_124px_56px]",
                      "items-center",
                      "border-b",
                      "h-8",
                      "text-[11px]",
                      "font-medium",
                      "text-muted-foreground",
                    ].join(" ")}
                  >
                    <div className="text-center">Show</div>

                    <div className="text-center">Move</div>

                    <div className="px-2">Column</div>

                    <div className="text-center">Sort</div>

                    <div className="px-2 text-center">Sort Type</div>

                    <div className="text-center">Freeze</div>

                    <div className="px-2 text-center">Freeze Type</div>

                    <div className="text-center">Order</div>
                  </div>

                  {filteredGroups.map((group) => {
                    const isSearching = search.trim().length > 0;

                    const isExpanded = isSearching
                      ? true
                      : (expandedGroups[group.id] ?? false);

                    return (
                      <div key={group.id}>
                        {/* GROUP HEADER */}
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.id)}
                          className={[
                            "flex w-full items-center",
                            "h-8",
                            "border-b",
                            "px-2",
                            "text-left",
                            "transition-colors",
                            "hover:text-foreground",
                            "cursor-pointer",
                          ].join(" ")}
                        >
                          {isExpanded ? (
                            <ChevronDown className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <ChevronRight className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                          )}

                          {group.isRelation ? (
                            <Link2 className="mr-2 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          ) : (
                            <Columns3 className="mr-2 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          )}

                          <span className="text-xs font-semibold">
                            {group.label}
                          </span>

                          <span className="ml-2 text-[10px] text-muted-foreground">
                            {group.columns.length}
                          </span>

                          {group.isRelation && (
                            <span className="ml-2 text-[10px] text-muted-foreground">
                              JOIN
                            </span>
                          )}
                        </button>

                        {/* GROUP COLUMNS */}
                        {isExpanded &&
                          group.columns.map((column) => (
                            <SortableColumnRow
                              key={column.key}
                              col={column}
                              onUpdate={updateColumn}
                              onRemoveComputed={handleRemoveComputedColumn}
                              showSettings
                            />
                          ))}
                      </div>
                    );
                  })}

                  {search.trim() !== "" && filteredGroups.length === 0 && (
                    <div className="flex h-16 items-center justify-center text-xs text-muted-foreground">
                      No columns found
                    </div>
                  )}

                  {sortedColumns.length === 0 && (
                    <div className="flex h-20 items-center justify-center text-sm text-muted-foreground">
                      No columns available
                    </div>
                  )}
                </>
              )}

              {/* =================================================
                  ORDER MODE
                  ================================================= */}

              {mode === "order" && (
                <>
                  <div
                    className={[
                      "grid",
                      "grid-cols-[44px_minmax(220px,1fr)_56px]",
                      "items-center",
                      "border-b",
                      "h-8",
                      "text-[11px]",
                      "font-medium",
                      "text-muted-foreground",
                    ].join(" ")}
                  >
                    <div className="text-center">Move</div>

                    <div className="px-2">Column</div>

                    <div className="text-center">Order</div>
                  </div>

                  <div className="flex h-8 items-center border-b px-2 text-[11px] text-muted-foreground">
                    Drag visible columns to set the default display order
                  </div>

                  {filteredOrderColumns.map((column) => (
                    <SortableColumnRow
                      key={column.key}
                      col={column}
                      onUpdate={updateColumn}
                      onRemoveComputed={handleRemoveComputedColumn}
                      showSettings={false}
                    />
                  ))}

                  {search.trim() !== "" &&
                    filteredOrderColumns.length === 0 && (
                      <div className="flex h-16 items-center justify-center text-xs text-muted-foreground">
                        No columns found
                      </div>
                    )}

                  {orderColumns.length === 0 && sortedColumns.length > 0 && (
                    <div className="flex h-20 items-center justify-center text-sm text-muted-foreground">
                      No visible columns
                    </div>
                  )}

                  {sortedColumns.length === 0 && (
                    <div className="flex h-20 items-center justify-center text-sm text-muted-foreground">
                      No columns available
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};

export default ColumnsTab;
