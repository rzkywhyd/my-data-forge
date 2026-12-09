// import { useMemo, useState } from "react";
// import { arrayMove } from "@dnd-kit/sortable";
// import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";

// export type ColumnItem = {
//   field_id: number;
//   field: string;
//   label: string;
//   visible: boolean;
// };

// export type UserColumnSetting = {
//   field_id: number;
//   display_order: number;
//   is_visible: boolean;
// };

// type UseColumnVisibilityPanelProps = {
//   columns: ColumnItem[];
//   defaultColumns: ColumnItem[];
//   onChange?: (columns: ColumnItem[]) => void;
//   onSave?: (settings: UserColumnSetting[]) => void;
//   onCancel?: () => void;
// };

// export function useColumnVisibilityPanel({
//   columns: initialColumns,
//   defaultColumns,
//   onChange,
//   onSave,
//   onCancel,
// }: UseColumnVisibilityPanelProps) {
//   const [columns, setColumns] = useState<ColumnItem[]>(() =>
//     initialColumns.map((column) => ({ ...column })),
//   );

//   const [search, setSearch] = useState("");

//   const [confirmAction, setConfirmAction] = useState<
//     "selectAll" | "reset" | null
//   >(null);

//   const [activeColumn, setActiveColumn] = useState<ColumnItem | null>(null);

//   // ===================================================
//   // FILTER
//   // ===================================================

//   const filteredColumns = useMemo(() => {
//     const keyword = search.trim().toLowerCase();

//     if (!keyword) {
//       return columns;
//     }

//     return columns.filter((column) =>
//       column.label.toLowerCase().includes(keyword),
//     );
//   }, [columns, search]);

//   // ===================================================
//   // COUNTS
//   // ===================================================

//   const visibleCount = columns.filter((column) => column.visible).length;

//   // ===================================================
//   // UPDATE
//   // ===================================================

//   const updateColumns = (nextColumns: ColumnItem[]) => {
//     setColumns(nextColumns);
//     onChange?.(nextColumns);
//   };

//   // ===================================================
//   // TOGGLE
//   // ===================================================

//   const toggleColumn = (field: string, checked: boolean) => {
//     const nextColumns = columns.map((column) =>
//       column.field === field
//         ? {
//             ...column,
//             visible: checked,
//           }
//         : column,
//     );

//     updateColumns(nextColumns);
//   };

//   // ===================================================
//   // DRAG START
//   // ===================================================

//   const handleDragStart = (event: DragStartEvent) => {
//     const column = columns.find(
//       (item) => item.field === String(event.active.id),
//     );

//     setActiveColumn(column ?? null);
//   };

//   // ===================================================
//   // DRAG END
//   // ===================================================

//   const handleDragEnd = (event: DragEndEvent) => {
//     setActiveColumn(null);

//     const { active, over } = event;

//     if (!over || active.id === over.id) {
//       return;
//     }

//     const oldIndex = columns.findIndex(
//       (column) => column.field === String(active.id),
//     );

//     const newIndex = columns.findIndex(
//       (column) => column.field === String(over.id),
//     );

//     if (oldIndex === -1 || newIndex === -1) {
//       return;
//     }

//     const nextColumns = arrayMove(columns, oldIndex, newIndex);

//     updateColumns(nextColumns);
//   };

//   // ===================================================
//   // DRAG CANCEL
//   // ===================================================

//   const handleDragCancel = () => {
//     setActiveColumn(null);
//   };

//   // ===================================================
//   // SELECT ALL
//   // ===================================================

//   const handleSelectAll = () => {
//     const nextColumns = columns.map((column) => ({
//       ...column,
//       visible: true,
//     }));

//     updateColumns(nextColumns);
//   };

//   // ===================================================
//   // RESET
//   // ===================================================

//   const handleReset = () => {
//     const nextColumns = defaultColumns.map((column) => ({
//       ...column,
//     }));

//     updateColumns(nextColumns);
//     setSearch("");
//   };

//   // ===================================================
//   // OPEN CONFIRMATION
//   // ===================================================

//   const requestSelectAll = () => {
//     setConfirmAction("selectAll");
//   };

//   const requestReset = () => {
//     setConfirmAction("reset");
//   };

//   // ===================================================
//   // CONFIRM ACTION
//   // ===================================================

//   const handleConfirmAction = () => {
//     if (confirmAction === "selectAll") {
//       handleSelectAll();
//     }

//     if (confirmAction === "reset") {
//       handleReset();
//     }

//     // IMPORTANT:
//     // hanya menutup confirmation.
//     // PANEL TIDAK ditutup.
//     setConfirmAction(null);
//   };

//   // ===================================================
//   // CANCEL CONFIRMATION
//   // ===================================================

//   const handleCancelConfirm = () => {
//     // Hanya tutup popup confirmation.
//     // Panel tetap terbuka.
//     setConfirmAction(null);
//   };

//   // ===================================================
//   // CANCEL PANEL
//   // ===================================================

//   const handleCancel = () => {
//     setColumns(
//       initialColumns.map((column) => ({
//         ...column,
//       })),
//     );

//     setSearch("");
//     setConfirmAction(null);

//     // Ini memang untuk menutup panel utama.
//     onCancel?.();
//   };

//   // ===================================================
//   // SAVE
//   // ===================================================

//   const handleSave = () => {
//     const settings: UserColumnSetting[] = columns.map((column, index) => ({
//       field_id: column.field_id,
//       display_order: index,
//       is_visible: column.visible,
//     }));

//     console.log("SETTINGS TO SAVE:", settings);

//     onSave?.(settings);
//   };

//   // ===================================================
//   // DISPLAYED / HIDDEN
//   // ===================================================

//   const displayedColumns = filteredColumns.filter((column) => column.visible);

//   const hiddenColumns = filteredColumns.filter((column) => !column.visible);

//   return {
//     columns,
//     search,
//     setSearch,

//     confirmAction,
//     setConfirmAction,

//     activeColumn,

//     filteredColumns,
//     displayedColumns,
//     hiddenColumns,

//     visibleCount,

//     toggleColumn,

//     handleDragStart,
//     handleDragEnd,
//     handleDragCancel,

//     handleSelectAll,
//     handleReset,

//     requestSelectAll,
//     requestReset,

//     handleConfirmAction,
//     handleCancelConfirm,

//     handleCancel,
//     handleSave,
//   };
// }

import { useMemo, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";

export type ColumnItem = {
  column_id: number;
  field_id: number | null;
  field: string;
  field_key: string;
  label: string;
  visible: boolean;
};

export type UserColumnSetting = {
  column_id: number;
  field_id: number | null;
  display_order: number;
  is_visible: boolean;
};

type UseColumnVisibilityPanelProps = {
  columns: ColumnItem[];
  defaultColumns: ColumnItem[];
  onChange?: (columns: ColumnItem[]) => void;
  onSave?: (settings: UserColumnSetting[]) => void;
  onCancel?: () => void;
};

export function useColumnVisibilityPanel({
  columns: initialColumns,
  defaultColumns,
  onChange,
  onSave,
  onCancel,
}: UseColumnVisibilityPanelProps) {
  const [columns, setColumns] = useState<ColumnItem[]>(() =>
    initialColumns.map((column) => ({ ...column })),
  );

  const [search, setSearch] = useState("");

  const [confirmAction, setConfirmAction] = useState<
    "selectAll" | "reset" | null
  >(null);

  const [activeColumn, setActiveColumn] = useState<ColumnItem | null>(null);

  const filteredColumns = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return columns;
    }

    return columns.filter((column) =>
      column.label.toLowerCase().includes(keyword),
    );
  }, [columns, search]);

  const visibleCount = columns.filter((column) => column.visible).length;

  const updateColumns = (nextColumns: ColumnItem[]) => {
    setColumns(nextColumns);
    onChange?.(nextColumns);
  };

  // =========================================================
  // TOGGLE COLUMN
  // =========================================================
  // field_key digunakan sebagai identity karena field
  // seperti "id" atau "description" bisa duplicate.
  // =========================================================

  const toggleColumn = (fieldKey: string, checked: boolean) => {
    const nextColumns = columns.map((column) =>
      column.field_key === fieldKey
        ? {
            ...column,
            visible: checked,
          }
        : column,
    );

    updateColumns(nextColumns);
  };

  // =========================================================
  // DRAG START
  // =========================================================

  const handleDragStart = (event: DragStartEvent) => {
    const column = columns.find(
      (item) => item.field_key === String(event.active.id),
    );

    setActiveColumn(column ?? null);
  };

  // =========================================================
  // DRAG END
  // =========================================================

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveColumn(null);

    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = columns.findIndex(
      (column) => column.field_key === String(active.id),
    );

    const newIndex = columns.findIndex(
      (column) => column.field_key === String(over.id),
    );

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const nextColumns = arrayMove(columns, oldIndex, newIndex);

    updateColumns(nextColumns);
  };

  // =========================================================
  // DRAG CANCEL
  // =========================================================

  const handleDragCancel = () => {
    setActiveColumn(null);
  };

  // =========================================================
  // SELECT ALL
  // =========================================================

  const handleSelectAll = () => {
    const nextColumns = columns.map((column) => ({
      ...column,
      visible: true,
    }));

    updateColumns(nextColumns);
  };

  // =========================================================
  // RESET
  // =========================================================

  const handleReset = () => {
    const nextColumns = defaultColumns.map((column) => ({
      ...column,
    }));

    updateColumns(nextColumns);
    setSearch("");
  };

  // =========================================================
  // REQUEST SELECT ALL
  // =========================================================

  const requestSelectAll = () => {
    setConfirmAction("selectAll");
  };

  // =========================================================
  // REQUEST RESET
  // =========================================================

  const requestReset = () => {
    setConfirmAction("reset");
  };

  // =========================================================
  // CONFIRM ACTION
  // =========================================================

  const handleConfirmAction = () => {
    if (confirmAction === "selectAll") {
      handleSelectAll();
    }

    if (confirmAction === "reset") {
      handleReset();
    }

    setConfirmAction(null);
  };

  // =========================================================
  // CANCEL CONFIRM
  // =========================================================

  const handleCancelConfirm = () => {
    setConfirmAction(null);
  };

  // =========================================================
  // CANCEL
  // =========================================================

  const handleCancel = () => {
    setColumns(
      initialColumns.map((column) => ({
        ...column,
      })),
    );

    setSearch("");
    setConfirmAction(null);

    onCancel?.();
  };

  // =========================================================
  // SAVE
  // =========================================================

  const handleSave = () => {
    const settings: UserColumnSetting[] = columns.map((column, index) => ({
      column_id: column.column_id,
      field_id: column.field_id,
      display_order: index,
      is_visible: column.visible,
    }));

    console.log("ALL COLUMNS:", columns);
    console.log("USER SETTINGS TO SAVE:", settings);

    onSave?.(settings);
  };

  // =========================================================
  // DISPLAYED / HIDDEN
  // =========================================================

  const displayedColumns = filteredColumns.filter((column) => column.visible);

  const hiddenColumns = filteredColumns.filter((column) => !column.visible);

  return {
    columns,
    search,
    setSearch,
    confirmAction,
    setConfirmAction,
    activeColumn,
    filteredColumns,
    displayedColumns,
    hiddenColumns,
    visibleCount,
    toggleColumn,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    handleSelectAll,
    handleReset,
    requestSelectAll,
    requestReset,
    handleConfirmAction,
    handleCancelConfirm,
    handleCancel,
    handleSave,
  };
}
