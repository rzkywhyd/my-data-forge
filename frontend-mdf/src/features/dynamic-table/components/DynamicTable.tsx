import { useEffect, useRef, useState } from "react";

import { createRoot, type Root } from "react-dom/client";

import { Link2, Settings2, X } from "lucide-react";

import { AgGridReact } from "ag-grid-react";

import type { FilterModel, GridApi, GridReadyEvent } from "ag-grid-community";

import { useDynamicTable } from "../hooks/useDynamicTable";

import { tableService } from "../services/tableService";

import LazySetFilter from "../components/LazySetFilter";

import { customQuartzTheme } from "../styles/agGridTheme";

import { Button } from "@/components/ui/button";

import { toast } from "sonner";

import ColumnVisibilityPanel from "./ColumnVisibilityPanel";

import type { UserColumnSetting } from "../hooks/useColumnVisibilityPanel";

import { getDataFormat, formatValue, type DataType } from "@/utils/dataFormat";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import selectAllHeader from "./SelectAllHeader";

import RowContextMenu from "../components/RowContextMenu";

import { visibilityPerUserService } from "../services/visibilityPerUserService";

type Props = {
  entityId: number;
  onReady?: () => void;
};

type RowData = Record<string, unknown>;

const RelationHeaderIcon = ({ relationName }: { relationName: string }) => {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className="mr-1 inline-flex h-4 w-4 shrink-0 cursor-help items-center justify-center"
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
          </span>
        </TooltipTrigger>

        <TooltipContent side="top">
          <p>Relation: {relationName}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default function DynamicTable({ entityId, onReady }: Props) {
  // =========================================================
  // COLUMN SETTINGS
  // =========================================================

  const [showColumnSettings, setShowColumnSettings] = useState(false);

  const [savingColumnSettings, setSavingColumnSettings] = useState(false);

  // =========================================================
  // SELECT ALL STATE
  // =========================================================

  const [showSelectionBar, setShowSelectionBar] = useState(false);

  const [selectAllRows, setSelectAllRows] = useState(false);

  const [isExporting, setIsExporting] = useState(false);

  const [selectedRowCount, setSelectedRowCount] = useState(0);

  const [totalRowCount, setTotalRowCount] = useState(0);

  // =========================================================
  // USER COLUMN SETTINGS
  // =========================================================

  const [userColumns, setUserColumns] = useState<
    {
      field_id: number;
      field: string;
      label: string;
      visible: boolean;
    }[]
  >([]);

  const [defaultColumnVisibilitySetting, setDefaultColumnVisibilitySetting] =
    useState<
      {
        field_id: number;
        field: string;
        label: string;
        visible: boolean;
      }[]
    >([]);

  // =========================================================
  // DYNAMIC TABLE HOOK
  // =========================================================

  const { createDataSource, buildDefaultSortModel } = useDynamicTable();

  // =========================================================
  // CONTEXT MENU
  // =========================================================

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // =========================================================
  // REFS
  // =========================================================

  const buttonRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const gridRef = useRef<GridApi<RowData> | null>(null);

  const initializingRef = useRef(true);

  // =========================================================
  // RELATION HEADER REFS
  // =========================================================

  const relationHeaderRootsRef = useRef<Map<HTMLElement, Root>>(new Map());

  const relationColumnsRef = useRef<Map<string, string>>(new Map());

  const headerObserverRef = useRef<MutationObserver | null>(null);

  // =========================================================
  // INJECT RELATION HEADER ICONS
  // =========================================================

  const injectRelationHeaderIcons = () => {
    const gridElement = document.querySelector<HTMLElement>(".ag-root");

    if (!gridElement) {
      return;
    }

    const headerCells =
      gridElement.querySelectorAll<HTMLElement>(".ag-header-cell");

    const activeCells = new Set<HTMLElement>();

    headerCells.forEach((headerCell) => {
      const colId = headerCell.getAttribute("col-id");

      if (!colId) {
        return;
      }

      const relationName = relationColumnsRef.current.get(colId);

      if (!relationName) {
        return;
      }

      activeCells.add(headerCell);

      const existingIcon = headerCell.querySelector(
        "[data-relation-header-icon='true']",
      );

      if (existingIcon) {
        return;
      }

      const headerLabel =
        headerCell.querySelector<HTMLElement>(".ag-header-cell-label") ??
        headerCell.querySelector<HTMLElement>(".ag-header-cell-text");

      if (!headerLabel) {
        return;
      }

      const mountElement = document.createElement("span");

      mountElement.setAttribute("data-relation-header-icon", "true");

      mountElement.className = "mr-0 inline-flex shrink-0 items-center";

      headerLabel.prepend(mountElement);

      const root = createRoot(mountElement);

      root.render(<RelationHeaderIcon relationName={relationName} />);

      relationHeaderRootsRef.current.set(headerCell, root);
    });

    // =====================================================
    // CLEANUP HEADER LAMA
    // =====================================================

    relationHeaderRootsRef.current.forEach((root, headerCell) => {
      if (!headerCell.isConnected || !activeCells.has(headerCell)) {
        root.unmount();

        relationHeaderRootsRef.current.delete(headerCell);
      }
    });
  };

  // =========================================================
  // SETUP RELATION HEADER OBSERVER
  // =========================================================

  const setupRelationHeaderObserver = () => {
    headerObserverRef.current?.disconnect();

    const gridElement = document.querySelector<HTMLElement>(".ag-root");

    if (!gridElement) {
      return;
    }

    const observer = new MutationObserver(() => {
      injectRelationHeaderIcons();
    });

    observer.observe(gridElement, {
      childList: true,
      subtree: true,
    });

    headerObserverRef.current = observer;

    injectRelationHeaderIcons();
  };

  // =========================================================
  // CLEANUP RELATION HEADER
  // =========================================================

  useEffect(() => {
    return () => {
      headerObserverRef.current?.disconnect();

      headerObserverRef.current = null;

      relationHeaderRootsRef.current.forEach((root) => {
        root.unmount();
      });

      relationHeaderRootsRef.current.clear();
    };
  }, []);

  // =========================================================
  // CLOSE COLUMN SETTINGS
  // =========================================================

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      const clickedButton = buttonRef.current?.contains(target);

      const clickedPanel = panelRef.current?.contains(target);

      if (!clickedButton && !clickedPanel) {
        setShowColumnSettings(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // =========================================================
  // CONTEXT MENU
  // =========================================================

  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      const gridElement = target.closest(".ag-root");

      if (!gridElement) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      setContextMenu({
        x: event.clientX,
        y: event.clientY,
      });
    };

    document.addEventListener("contextmenu", handleContextMenu, true);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu, true);
    };
  }, []);

  // =========================================================
  // BUILD COLUMN DEFINITIONS
  // =========================================================

  const buildDynamicColumns = (
    columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
    entityIdValue: number,
  ) => {
    // console.log("ini kolom test", columns);
    return columns
      .filter((column) => Boolean(column.is_visible))
      .map((column) => {
        const dataType = column.data_type as DataType;

        const fieldKey = column.field_key;

        return {
          field: fieldKey,
          colId: fieldKey,
          headerName: column.field_label,

          filter: column.is_filterable ? "LazySetFilter" : false,

          filterParams: {
            context: {
              entityId: entityIdValue,
            },
          },

          sortable: true,

          width: column.width ?? undefined,

          pinned: column.freeze_enabled
            ? (column.freeze_type as "left" | "right")
            : undefined,

          cellStyle: {
            textAlign: getDataFormat(dataType).align,
          },

          valueGetter: (params: { data?: RowData }) => {
            if (!params.data) {
              return undefined;
            }

            return params.data[fieldKey];
          },

          valueFormatter: (params: { value: unknown }) => {
            return formatValue(params.value, dataType);
          },
        };
      });
  };

  // =========================================================
  // APPLY COLUMNS
  // =========================================================

  const applyColumns = (
    columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
    api: GridApi<RowData>,
  ) => {
    const dynamicColumns = buildDynamicColumns(columns, entityId);

    api.setGridOption("columnDefs", dynamicColumns);

    // =====================================================
    // RELATION COLUMN MAP
    // =====================================================

    relationColumnsRef.current.clear();

    columns
      .filter((column) => Boolean(column.is_visible))
      .forEach((column) => {
        const fieldKey = column.field_key;

        if (!fieldKey.includes(".")) {
          return;
        }

        const relationName = fieldKey.split(".")[0];

        relationColumnsRef.current.set(fieldKey, relationName);
      });
  };

  // =========================================================
  // LOAD TABLE
  // =========================================================

  const loadTable = async () => {
    const api = gridRef.current;

    if (!api) {
      return;
    }

    try {
      initializingRef.current = true;

      // =====================================================
      // 1. INITIAL DATA REQUEST
      //
      // Ambil langsung 100 row.
      //
      // rows dari request ini akan langsung dipakai
      // sebagai block pertama AG Grid.
      // =====================================================

      const res = await tableService.getData({
        entityId,
        startRow: 0,
        endRow: 100,
        sortModel: [],
        filterModel: {},
      });

      const columns = res.columns;

      // =====================================================
      // 2. DEFAULT COLUMN VISIBILITY
      // =====================================================

      setDefaultColumnVisibilitySetting(
        columns
          .filter((column) => Boolean(column.is_visible_default))
          .map((column) => ({
            field_id: Number(column.field_id),

            field: column.field_name,

            label: column.field_label,

            visible: Boolean(column.is_visible),
          })),
      );

      // =====================================================
      // 3. INITIAL COLUMNS
      // =====================================================

      const initialColumns = columns
        .map((column) => {
          if (!column.is_visible_default) {
            return {
              ...column,
              is_visible: false,
            };
          }

          return {
            ...column,
            is_visible: Boolean(column.is_visible),
            display_order: column.display_order ?? 0,
          };
        })
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

      // =====================================================
      // 4. APPLY INITIAL COLUMNS
      // =====================================================

      applyColumns(initialColumns, api);

      // =====================================================
      // 5. DEFAULT SORT
      // =====================================================

      const defaultSortModel = buildDefaultSortModel(initialColumns);

      if (defaultSortModel.length > 0) {
        api.applyColumnState({
          state: defaultSortModel.map((sort) => ({
            colId: sort.colId,

            sort: sort.sort,
          })),

          applyOrder: false,
        });
      }

      // =====================================================
      // 6. DEFAULT FILTER
      // =====================================================

      const defaultFilterModel: FilterModel = {};

      for (const filter of res.defaultFilters || []) {
        defaultFilterModel[filter.field_name] = {
          filterType: "text",

          type: filter.operator === "equals" ? "equals" : "contains",

          filter: filter.value,
        };
      }

      api.setFilterModel(defaultFilterModel);

      // =====================================================
      // 7. INITIAL DATASOURCE
      //
      // PENTING:
      //
      // Jangan buang res.rows.
      //
      // createDataSource akan menggunakan
      // res.rows untuk request pertama.
      //
      // Jadi AG Grid tidak request API kedua
      // untuk block pertama.
      // =====================================================

      api.setGridOption(
        "datasource",
        createDataSource(
          entityId,
          defaultSortModel,
          (total) => {
            setTotalRowCount(total);
          },
          {
            rows: res.rows,
            total: res.total,
          },
        ),
      );

      // =====================================================
      // 8. USER COLUMN SETTINGS
      //
      // Ini TIDAK lagi membuat datasource baru.
      //
      // Karena datasource pertama sudah aktif.
      // =====================================================

      const visibility = await visibilityPerUserService.getColumns(entityId);

      const userSettings = visibility.columns;

      const hasUserSettings = userSettings.length > 0;

      // =====================================================
      // 9. MERGE DEFAULT + USER SETTINGS
      // =====================================================

      const finalColumns = columns
        .map((column) => {
          if (!column.is_visible_default) {
            return {
              ...column,
              is_visible: false,
            };
          }

          const userSetting = userSettings.find(
            (setting) => Number(setting.field_id) === Number(column.field_id),
          );

          if (!hasUserSettings || !userSetting) {
            return {
              ...column,

              is_visible: Boolean(column.is_visible),

              display_order: column.display_order ?? 0,
            };
          }

          return {
            ...column,

            is_visible: userSetting.is_visible ?? Boolean(column.is_visible),

            display_order:
              userSetting.display_order ?? column.display_order ?? 0,
          };
        })
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

      // =====================================================
      // 10. SAVE USER COLUMN STATE
      // =====================================================

      setUserColumns(
        finalColumns
          .filter((column) => Boolean(column.is_visible_default))
          .map((column) => ({
            field_id: Number(column.field_id),

            field: column.field_name,

            label: column.field_label,

            visible: Boolean(column.is_visible),
          })),
      );

      // =====================================================
      // 11. APPLY USER COLUMN SETTINGS
      //
      // Hanya columnDefs yang berubah.
      //
      // DATASOURCE TIDAK DI-RESET.
      // =====================================================

      applyColumns(finalColumns, api);

      // =====================================================
      // 12. DEFAULT SORT FINAL
      // =====================================================

      const finalSortModel = buildDefaultSortModel(finalColumns);

      if (finalSortModel.length > 0) {
        api.applyColumnState({
          state: finalSortModel.map((sort) => ({
            colId: sort.colId,

            sort: sort.sort,
          })),

          applyOrder: false,
        });
      }

      // =====================================================
      // 13. RELATION HEADER ICON
      // =====================================================

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          injectRelationHeaderIcons();
        });
      });

      // =====================================================
      // INITIALIZATION SELESAI
      // =====================================================

      initializingRef.current = false;
    } catch (error) {
      initializingRef.current = false;

      console.error("FAILED TO LOAD TABLE:", error);

      throw error;
    }
  };

  // =========================================================
  // GRID READY
  // =========================================================

  const onGridReady = async (params: GridReadyEvent) => {
    try {
      gridRef.current = params.api;

      await loadTable();

      // =====================================================
      // RELATION HEADER OBSERVER
      // =====================================================

      setupRelationHeaderObserver();

      // =====================================================
      // SELECTION
      // =====================================================

      params.api.addEventListener("selectionChanged", () => {
        const selected = params.api.getSelectedRows();

        setSelectedRowCount(selected.length);
      });

      // =====================================================
      // TABLE READY
      // =====================================================

      onReady?.();
    } catch (error) {
      console.error("FAILED TO INITIALIZE TABLE:", error);

      toast.error("Failed to load table settings");
    }
  };

  // =========================================================
  // CURRENT FILTER MODEL
  // =========================================================

  const getCurrentFilterModel = (): FilterModel => {
    const api = gridRef.current;

    if (!api) {
      return {};
    }

    return api.getFilterModel();
  };

  // =========================================================
  // CURRENT SORT MODEL
  // =========================================================

  const getCurrentSortModel = () => {
    const api = gridRef.current;

    if (!api) {
      return [];
    }

    return api
      .getColumnState()
      .filter(
        (
          column,
        ): column is typeof column & {
          sort: "asc" | "desc";
        } => column.sort === "asc" || column.sort === "desc",
      )
      .map((column) => ({
        colId: column.colId,

        sort: column.sort,
      }));
  };

  // =========================================================
  // EXPORT SELECTED ROWS
  // =========================================================

  const exportSelectedRowsToCsv = () => {
    const gridApi = gridRef.current;

    if (!gridApi) {
      return;
    }

    const selectedRows = gridApi.getSelectedRows();

    if (selectedRows.length === 0) {
      return;
    }

    const displayedColumns = gridApi.getAllDisplayedColumns();

    const columns = displayedColumns
      .map((column) => column.getColDef())
      .filter(
        (
          column,
        ): column is typeof column & {
          field: string;
        } => Boolean(column.field),
      );

    const escapeCsv = (value: unknown): string => {
      const text = value == null ? "" : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = columns.map((column) => column.headerName ?? column.field);

    const csvRows = selectedRows.map((row) =>
      columns.map((column) => escapeCsv(row[column.field])).join(","),
    );

    const csv = [headers.map(escapeCsv).join(","), ...csvRows].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "export.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  };

  // =========================================================
  // EXPORT ALL ROWS
  // =========================================================

  const exportAllRowsToCsv = async () => {
    const gridApi = gridRef.current;

    if (!gridApi) {
      return;
    }

    const filterModel = getCurrentFilterModel();

    const sortModel = getCurrentSortModel();

    const result = await tableService.getData({
      entityId,

      startRow: 0,

      endRow: totalRowCount > 0 ? totalRowCount : 1000000,

      sortModel,

      filterModel,
    });

    const rows = result.rows ?? [];

    if (rows.length === 0) {
      return;
    }

    const displayedColumns = gridApi.getAllDisplayedColumns();

    const columns = displayedColumns
      .map((column) => column.getColDef())
      .filter(
        (
          column,
        ): column is typeof column & {
          field: string;
        } => Boolean(column.field),
      );

    const escapeCsv = (value: unknown): string => {
      const text = value == null ? "" : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = columns.map((column) => column.headerName ?? column.field);

    const csvRows = rows.map((row) =>
      columns.map((column) => escapeCsv(row[column.field])).join(","),
    );

    const csv = [headers.map(escapeCsv).join(","), ...csvRows].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "export-all.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  };

  // =========================================================
  // HANDLE EXPORT
  // =========================================================

  const handleExport = async () => {
    try {
      setIsExporting(true);

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 100);
      });

      if (selectAllRows) {
        await exportAllRowsToCsv();

        return;
      }

      exportSelectedRowsToCsv();
    } catch (error) {
      console.error("EXPORT FAILED:", error);
    } finally {
      setIsExporting(false);
    }
  };

  // =========================================================
  // UPDATE FILTERED ROW COUNT
  // =========================================================

  const updateFilteredRowCount = async () => {
    if (initializingRef.current) {
      return;
    }

    const gridApi = gridRef.current;

    if (!gridApi) {
      return;
    }

    const filterModel = gridApi.getFilterModel();

    const sortModel = gridApi
      .getColumnState()
      .filter(
        (
          column,
        ): column is typeof column & {
          sort: "asc" | "desc";
        } => column.sort === "asc" || column.sort === "desc",
      )
      .map((column) => ({
        colId: column.colId,

        sort: column.sort,
      }));

    try {
      const res = await tableService.getData({
        entityId,

        startRow: 0,

        endRow: 1,

        sortModel,

        filterModel,
      });

      setTotalRowCount(res.total);
    } catch (error) {
      console.error("FAILED TO GET FILTERED ROW COUNT:", error);
    }
  };

  // =========================================================
  // SELECT ALL
  // =========================================================

  const handleSelectAllRows = async (checked: boolean) => {
    if (!checked) {
      setShowSelectionBar(false);

      setSelectAllRows(false);

      setSelectedRowCount(0);

      return;
    }

    const gridApi = gridRef.current;

    if (!gridApi) {
      return;
    }

    setShowSelectionBar(true);

    setSelectAllRows(false);

    const filterModel = gridApi.getFilterModel();

    const sortModel = gridApi
      .getColumnState()
      .filter(
        (
          column,
        ): column is typeof column & {
          sort: "asc" | "desc";
        } => column.sort === "asc" || column.sort === "desc",
      )
      .map((column) => ({
        colId: column.colId,

        sort: column.sort,
      }));

    try {
      const res = await tableService.getData({
        entityId,

        startRow: 0,

        endRow: 1,

        sortModel,

        filterModel,
      });

      setTotalRowCount(res.total);
    } catch (error) {
      console.error("FAILED TO GET SELECT ALL COUNT:", error);
    }
  };

  // =========================================================
  // SAVE COLUMN SETTINGS
  // =========================================================

  const handleSaveColumnSettings = async (settings: UserColumnSetting[]) => {
    try {
      if (!entityId) {
        toast.error("Entity ID not found");

        return;
      }

      setSavingColumnSettings(true);

      await visibilityPerUserService.saveColumns(entityId, settings);

      toast.success("Column settings saved successfully");

      await loadTable();

      setShowColumnSettings(false);
    } catch (error) {
      console.error("Failed to save column settings:", error);

      toast.error("Failed to save column settings");
    } finally {
      setSavingColumnSettings(false);
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="h-170 w-full">
      {/* ===================================================
          TOP TOOLBAR
      =================================================== */}

      <div className="relative mb-2 flex items-center justify-start gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                ref={buttonRef}
                type="button"
                variant="default"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setShowColumnSettings((prev) => !prev)}
              >
                <Settings2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>

            <TooltipContent>
              <p>Column Settings</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* =================================================
            COLUMN SETTINGS PANEL
        ================================================= */}

        {showColumnSettings && (
          <div ref={panelRef} className="absolute left-0 top-full z-50 mt-0">
            <ColumnVisibilityPanel
              columns={userColumns}
              defaultColumns={defaultColumnVisibilitySetting}
              onCancel={() => {
                setShowColumnSettings(false);
              }}
              onSave={handleSaveColumnSettings}
              saving={savingColumnSettings}
            />
          </div>
        )}

        {/* =================================================
            SELECTION BAR
        ================================================= */}

        {showSelectionBar && totalRowCount > 0 && (
          <div className="flex h-6 items-center">
            <span className="flex h-6 items-center gap-1 rounded-md bg-blue-100 px-2 text-[10px] text-blue-700">
              <span className="font-semibold">
                {selectedRowCount.toLocaleString()}
              </span>

              <span>selected</span>

              {!selectAllRows && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectAllRows(true);

                    setSelectedRowCount(totalRowCount);
                  }}
                  className="ml-1 h-6 rounded-md bg-indigo-950 px-2 text-[10px] font-medium text-white hover:bg-indigo-900"
                >
                  <span className="mr-1">→</span>
                  Select all {totalRowCount.toLocaleString()}
                </Button>
              )}

              <X
                className="ml-1 h-3.5 w-3.5 cursor-pointer text-blue-500 hover:text-blue-700"
                onClick={() => {
                  const gridApi = gridRef.current;

                  if (gridApi) {
                    gridApi.deselectAll();
                  }

                  setShowSelectionBar(false);

                  setSelectAllRows(false);

                  setSelectedRowCount(0);
                }}
              />
            </span>
          </div>
        )}
      </div>

      {/* =====================================================
          AG GRID
      ===================================================== */}

      <div className="h-full w-full">
        <AgGridReact<RowData>
          theme={customQuartzTheme}

          rowModelType="infinite"

          cacheBlockSize={100}

          pagination={true}

          paginationPageSize={100}

          suppressColumnVirtualisation={true}

          autoSizeStrategy={{
            type: "fitCellContents",
            scaleUpToFitGridWidth: true,
          }}

          defaultColDef={{
            resizable: false,
            sortable: false,
          }}

          onGridReady={onGridReady}

          onFilterChanged={updateFilteredRowCount}

          enableCellTextSelection={true}

          rowSelection={{
            mode: "multiRow",
            checkboxes: true,
          }}

          selectionColumnDef={{
            pinned: "left",
            width: 40,
            headerComponent: selectAllHeader,
          }}

          components={{
            LazySetFilter,
          }}

          context={{
            entityId,

            onSelectAllRows: handleSelectAllRows,
          }}
        />

        {/* ===================================================
            CONTEXT MENU
        =================================================== */}

        {contextMenu && (
          <RowContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onClose={() => setContextMenu(null)}
            onExport={handleExport}
          />
        )}

        {/* ===================================================
            EXPORT LOADING
        =================================================== */}

        {isExporting && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
            <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 shadow-lg">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary" />

              <div className="flex flex-col">
                <span className="text-sm font-medium">Exporting data...</span>

                <span className="text-xs text-muted-foreground">
                  Please wait while the file is being prepared
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
