// import { useEffect, useRef, useState } from "react";
// import { createRoot, type Root } from "react-dom/client";
// import { Link2, Settings2, X } from "lucide-react";
// import { AgGridReact } from "ag-grid-react";
// import type { FilterModel, GridApi, GridReadyEvent } from "ag-grid-community";
// import { useDynamicTable } from "../hooks/useDynamicTable";
// import { tableService } from "../services/tableService";
// import { tableSettingService } from "@/features/table-settings/services/tableSettingService";
// import LazySetFilter from "../components/LazySetFilter";
// import { customQuartzTheme } from "../styles/agGridTheme";
// import { Button } from "@/components/ui/button";
// import { toast } from "sonner";
// import ColumnVisibilityPanel from "./ColumnVisibilityPanel";
// import type {
//   ColumnItem,
//   UserColumnSetting,
// } from "../hooks/useColumnVisibilityPanel";
// import { getDataFormat, formatValue, type DataType } from "@/utils/dataFormat";
// import {
//   Tooltip,
//   TooltipContent,
//   TooltipProvider,
//   TooltipTrigger,
// } from "@/components/ui/tooltip";
// import selectAllHeader from "./SelectAllHeader";
// import RowContextMenu from "../components/RowContextMenu";
// import { visibilityPerUserService } from "../services/visibilityPerUserService";
// import { ComputedCellRenderer } from "../computed/computedRenderers";
// import type { ComputedColumnDefinition } from "@/features/table-settings/types/computed-column.types";

// type Props = {
//   entityId: number;
//   onReady?: () => void;
// };

// type RowData = Record<string, unknown>;

// type TableColumn = Awaited<
//   ReturnType<typeof tableService.getData>
// >["columns"][number];

// const RelationHeaderIcon = ({ relationName }: { relationName: string }) => {
//   return (
//     <TooltipProvider>
//       <Tooltip>
//         <TooltipTrigger asChild>
//           <span
//             className="mr-1 inline-flex h-4 w-4 shrink-0 cursor-help items-center justify-center"
//             onMouseDown={(event) => {
//               event.preventDefault();
//               event.stopPropagation();
//             }}
//             onClick={(event) => {
//               event.preventDefault();
//               event.stopPropagation();
//             }}
//           >
//             <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
//           </span>
//         </TooltipTrigger>

//         <TooltipContent side="top">
//           <p>Relation: {relationName}</p>
//         </TooltipContent>
//       </Tooltip>
//     </TooltipProvider>
//   );
// };

// export default function DynamicTable({ entityId, onReady }: Props) {
//   const [showColumnSettings, setShowColumnSettings] = useState(false);
//   const [savingColumnSettings, setSavingColumnSettings] = useState(false);
//   const [userColumns, setUserColumns] = useState<ColumnItem[]>([]);
//   const [defaultColumnVisibilitySetting, setDefaultColumnVisibilitySetting] =
//     useState<ColumnItem[]>([]);
//   const [showSelectionBar, setShowSelectionBar] = useState(false);
//   const [selectAllRows, setSelectAllRows] = useState(false);
//   const [isExporting, setIsExporting] = useState(false);
//   const [selectedRowCount, setSelectedRowCount] = useState(0);
//   const [totalRowCount, setTotalRowCount] = useState(0);
//   const { createDataSource, buildDefaultSortModel } = useDynamicTable();
//   const [contextMenu, setContextMenu] = useState<{
//     x: number;
//     y: number;
//   } | null>(null);
//   const buttonRef = useRef<HTMLButtonElement>(null);
//   const panelRef = useRef<HTMLDivElement>(null);
//   const gridRef = useRef<GridApi<RowData> | null>(null);
//   const initializingRef = useRef(true);
//   const computedDefinitionsRef = useRef<ComputedColumnDefinition[]>([]);
//   const relationHeaderRootsRef = useRef<Map<HTMLElement, Root>>(new Map());
//   const relationColumnsRef = useRef<Map<string, string>>(new Map());
//   const headerObserverRef = useRef<MutationObserver | null>(null);

//   const toColumnItem = (column: TableColumn): ColumnItem => {
//     const isComputed = Boolean(column.computed_code);
//     return {
//       column_id: Number(column.column_id),
//       field_id: isComputed ? null : Number(column.field_id),
//       field_key: column.field_key,
//       field: isComputed
//         ? `computed:${column.computed_code}`
//         : column.field_name,
//       label:
//         column.field_label ?? column.label ?? column.computed_code ?? "Column",
//       visible: Boolean(column.is_visible),
//     };
//   };

//   const injectRelationHeaderIcons = () => {
//     const gridElement = document.querySelector<HTMLElement>(".ag-root");

//     if (!gridElement) {
//       return;
//     }

//     const headerCells =
//       gridElement.querySelectorAll<HTMLElement>(".ag-header-cell");
//     const activeCells = new Set<HTMLElement>();

//     headerCells.forEach((headerCell) => {
//       const colId = headerCell.getAttribute("col-id");

//       if (!colId) {
//         return;
//       }

//       const relationName = relationColumnsRef.current.get(colId);

//       if (!relationName) {
//         return;
//       }

//       activeCells.add(headerCell);
//       const existingIcon = headerCell.querySelector(
//         "[data-relation-header-icon='true']",
//       );

//       if (existingIcon) {
//         return;
//       }

//       const headerLabel =
//         headerCell.querySelector<HTMLElement>(".ag-header-cell-label") ??
//         headerCell.querySelector<HTMLElement>(".ag-header-cell-text");

//       if (!headerLabel) {
//         return;
//       }

//       const mountElement = document.createElement("span");
//       mountElement.setAttribute("data-relation-header-icon", "true");
//       mountElement.className = "mr-0 inline-flex shrink-0 items-center";
//       headerLabel.prepend(mountElement);
//       const root = createRoot(mountElement);
//       root.render(<RelationHeaderIcon relationName={relationName} />);
//       relationHeaderRootsRef.current.set(headerCell, root);
//     });

//     relationHeaderRootsRef.current.forEach((root, headerCell) => {
//       if (!headerCell.isConnected || !activeCells.has(headerCell)) {
//         root.unmount();

//         relationHeaderRootsRef.current.delete(headerCell);
//       }
//     });
//   };

//   const setupRelationHeaderObserver = () => {
//     headerObserverRef.current?.disconnect();
//     const gridElement = document.querySelector<HTMLElement>(".ag-root");

//     if (!gridElement) {
//       return;
//     }

//     const observer = new MutationObserver(() => {
//       injectRelationHeaderIcons();
//     });

//     observer.observe(gridElement, {
//       childList: true,
//       subtree: true,
//     });

//     headerObserverRef.current = observer;
//     injectRelationHeaderIcons();
//   };

//   useEffect(() => {
//     return () => {
//       headerObserverRef.current?.disconnect();
//       headerObserverRef.current = null;
//       relationHeaderRootsRef.current.forEach((root) => {
//         root.unmount();
//       });
//       relationHeaderRootsRef.current.clear();
//     };
//   }, []);

//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       const target = event.target as Node;
//       const clickedButton = buttonRef.current?.contains(target);
//       const clickedPanel = panelRef.current?.contains(target);

//       if (!clickedButton && !clickedPanel) {
//         setShowColumnSettings(false);
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);

//     return () => {
//       document.removeEventListener("mousedown", handleClickOutside);
//     };
//   }, []);

//   useEffect(() => {
//     const handleContextMenu = (event: MouseEvent) => {
//       const target = event.target as HTMLElement;
//       const gridElement = target.closest(".ag-root");

//       if (!gridElement) {
//         return;
//       }

//       event.preventDefault();
//       event.stopPropagation();

//       setContextMenu({
//         x: event.clientX,
//         y: event.clientY,
//       });
//     };

//     document.addEventListener("contextmenu", handleContextMenu, true);
//     return () => {
//       document.removeEventListener("contextmenu", handleContextMenu, true);
//     };
//   }, []);

//   const buildDynamicColumns = (
//     columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
//     entityIdValue: number,
//   ) => {
//     return columns
//       .filter((column) => Boolean(column.is_visible))
//       .map((column) => {
//         const dataType = column.data_type as DataType;
//         const fieldKey = column.field_key;
//         const isComputedColumn = Boolean(column.computed_code);
//         const computedDefinition = isComputedColumn
//           ? computedDefinitionsRef.current.find(
//               (definition) => definition.code === column.computed_code,
//             )
//           : undefined;

//         return {
//           field: fieldKey,
//           colId: fieldKey,
//           // headerName: column.field_label,
//           headerName: isComputedColumn
//             ? (computedDefinition?.label ?? column.field_label)
//             : column.field_label,
//           filter: column.is_filterable ? "LazySetFilter" : false,
//           filterParams: {
//             context: {
//               entityId: entityIdValue,
//             },
//           },
//           sortable: false,
//           width: column.width ?? undefined,
//           pinned: column.freeze_enabled
//             ? (column.freeze_type as "left" | "right")
//             : undefined,
//           cellStyle: {
//             textAlign: isComputedColumn
//               ? computedDefinition?.type === "calculation"
//                 ? "right"
//                 : computedDefinition?.type === "date"
//                   ? "center"
//                   : computedDefinition?.type === "button"
//                     ? "center"
//                     : computedDefinition?.type === "status"
//                       ? "center"
//                       : "left"
//               : getDataFormat(dataType).align,
//           },
//           valueGetter: ({ data }: { data?: RowData }) => {
//             if (isComputedColumn) {
//               return null;
//             }
//             if (!data) {
//               return undefined;
//             }
//             return data[fieldKey];
//           },
//           valueFormatter: ({ value }: { value: unknown }) => {
//             if (isComputedColumn) {
//               return "";
//             }
//             return formatValue(value, dataType);
//           },
//           cellRenderer: computedDefinition
//             ? ({ data }: { data?: RowData }) => {
//                 return (
//                   <ComputedCellRenderer
//                     definition={computedDefinition}
//                     row={data ?? {}}
//                   />
//                 );
//               }
//             : undefined,
//         };
//       });
//   };

//   const applyColumns = (
//     columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
//     api: GridApi<RowData>,
//   ) => {
//     const visibleColumns = columns
//       .filter((column) => Boolean(column.is_visible))
//       .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
//     const dynamicColumns = buildDynamicColumns(visibleColumns, entityId);

//     api.setGridOption("columnDefs", dynamicColumns);
//     api.applyColumnState({
//       state: visibleColumns.map((column) => ({
//         colId: column.field_key,
//       })),
//       applyOrder: true,
//     });

//     relationColumnsRef.current.clear();
//     visibleColumns.forEach((column) => {
//       const fieldKey = column.field_key;
//       if (!fieldKey.includes(".")) {
//         return;
//       }

//       const relationName = fieldKey.split(".")[0];
//       relationColumnsRef.current.set(fieldKey, relationName);
//     });
//   };

//   const applyUserSettings = (
//     columns: TableColumn[],
//     userSettings: UserColumnSetting[],
//   ): TableColumn[] => {
//     const userSettingsMap = new Map(
//       userSettings.map((setting) => [Number(setting.column_id), setting]),
//     );

//     return columns
//       .map((column) => {
//         const isComputed = Boolean(column.computed_code);
//         const userSetting = userSettingsMap.get(Number(column.column_id));

//         if (!isComputed && !column.is_visible_default) {
//           return {
//             ...column,
//             is_visible: false,
//             display_order: column.display_order ?? 0,
//           };
//         }

//         if (!userSetting) {
//           return {
//             ...column,
//             is_visible: Boolean(column.is_visible),
//             display_order: column.display_order ?? 0,
//           };
//         }

//         return {
//           ...column,
//           is_visible: userSetting.is_visible,
//           display_order: userSetting.display_order,
//         };
//       })
//       .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
//   };

//   const loadTable = async () => {
//     const api = gridRef.current;
//     if (!api) {
//       return;
//     }

//     try {
//       initializingRef.current = true;
//       const res = await tableService.getData({
//         entityId,
//         startRow: 0,
//         endRow: 100,
//         sortModel: [],
//         filterModel: {},
//       });

//       const columns = res.columns;

//       const computedDefinitions =
//         await tableSettingService.getComputedColumns();

//       computedDefinitionsRef.current = computedDefinitions;

//       const defaultColumns = columns
//         .filter((column) => {
//           if (column.computed_code) {
//             return true;
//           }
//           return Boolean(column.is_visible_default);
//         })
//         .map(toColumnItem);

//       setDefaultColumnVisibilitySetting(defaultColumns);

//       const initialColumns = columns
//         .map((column) => {
//           if (!column.computed_code && !column.is_visible_default) {
//             return {
//               ...column,
//               is_visible: false,
//             };
//           }

//           return {
//             ...column,
//             is_visible: Boolean(column.is_visible),
//           };
//         })
//         .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

//       applyColumns(initialColumns, api);

//       const defaultSortModel = buildDefaultSortModel(initialColumns);

//       if (defaultSortModel.length > 0) {
//         api.applyColumnState({
//           state: defaultSortModel.map((sort) => ({
//             colId: sort.colId,
//             sort: sort.sort,
//           })),
//           applyOrder: false,
//         });
//       }

//       const defaultFilterModel: FilterModel = {};

//       for (const filter of res.defaultFilters || []) {
//         defaultFilterModel[filter.field_name] = {
//           filterType: "text",
//           type: filter.operator === "equals" ? "equals" : "contains",
//           filter: filter.value,
//         };
//       }

//       api.setFilterModel(defaultFilterModel);

//       api.setGridOption(
//         "datasource",
//         createDataSource(
//           entityId,
//           defaultSortModel,
//           (total) => {
//             setTotalRowCount(total);
//           },
//           {
//             rows: res.rows,
//             total: res.total,
//           },
//         ),
//       );

//       const visibility = await visibilityPerUserService.getColumns(entityId);
//       const userSettings = visibility.columns;
//       const finalColumns = applyUserSettings(columns, userSettings);

//       setUserColumns(
//         finalColumns
//           .filter((column) => {
//             if (column.computed_code) {
//               return true;
//             }
//             return Boolean(column.is_visible_default);
//           })
//           .map(toColumnItem),
//       );

//       applyColumns(finalColumns, api);

//       const finalSortModel = buildDefaultSortModel(finalColumns);

//       if (finalSortModel.length > 0) {
//         api.applyColumnState({
//           state: finalSortModel.map((sort) => ({
//             colId: sort.colId,
//             sort: sort.sort,
//           })),
//           applyOrder: false,
//         });
//       }

//       requestAnimationFrame(() => {
//         requestAnimationFrame(() => {
//           injectRelationHeaderIcons();
//         });
//       });

//       initializingRef.current = false;
//     } catch (error) {
//       initializingRef.current = false;
//       console.error("FAILED TO LOAD TABLE:", error);
//       throw error;
//     }
//   };

//   const onGridReady = async (params: GridReadyEvent) => {
//     try {
//       gridRef.current = params.api;
//       await loadTable();
//       setupRelationHeaderObserver();

//       params.api.addEventListener("selectionChanged", () => {
//         const selected = params.api.getSelectedRows();
//         setSelectedRowCount(selected.length);
//       });

//       onReady?.();
//     } catch (error) {
//       console.error("FAILED TO INITIALIZE TABLE:", error);
//       toast.error("Failed to load table settings");
//     }
//   };

//   const getCurrentFilterModel = (): FilterModel => {
//     const api = gridRef.current;

//     if (!api) {
//       return {};
//     }

//     return api.getFilterModel();
//   };

//   const getCurrentSortModel = () => {
//     const api = gridRef.current;
//     if (!api) {
//       return [];
//     }

//     return api
//       .getColumnState()
//       .filter(
//         (
//           column,
//         ): column is typeof column & {
//           sort: "asc" | "desc";
//         } => column.sort === "asc" || column.sort === "desc",
//       )
//       .map((column) => ({
//         colId: column.colId,
//         sort: column.sort,
//       }));
//   };

//   const exportSelectedRowsToCsv = () => {
//     const gridApi = gridRef.current;
//     if (!gridApi) {
//       return;
//     }

//     const selectedRows = gridApi.getSelectedRows();
//     if (selectedRows.length === 0) {
//       return;
//     }

//     const displayedColumns = gridApi.getAllDisplayedColumns();
//     const columns = displayedColumns
//       .map((column) => column.getColDef())
//       .filter(
//         (
//           column,
//         ): column is typeof column & {
//           field: string;
//         } => Boolean(column.field),
//       );

//     const escapeCsv = (value: unknown): string => {
//       const text = value == null ? "" : String(value);
//       return `"${text.replace(/"/g, '""')}"`;
//     };

//     const headers = columns.map((column) => column.headerName ?? column.field);
//     const csvRows = selectedRows.map((row) =>
//       columns.map((column) => escapeCsv(row[column.field])).join(","),
//     );
//     const csv = [headers.map(escapeCsv).join(","), ...csvRows].join("\n");
//     const blob = new Blob(["\uFEFF" + csv], {
//       type: "text/csv;charset=utf-8;",
//     });

//     const url = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = "export.csv";
//     document.body.appendChild(link);
//     link.click();
//     link.remove();
//     URL.revokeObjectURL(url);
//   };

//   const exportAllRowsToCsv = async () => {
//     const gridApi = gridRef.current;
//     if (!gridApi) {
//       return;
//     }

//     const filterModel = getCurrentFilterModel();
//     const sortModel = getCurrentSortModel();
//     const result = await tableService.getData({
//       entityId,
//       startRow: 0,
//       endRow: totalRowCount > 0 ? totalRowCount : 1000000,
//       sortModel,
//       filterModel,
//     });
//     const rows = result.rows ?? [];
//     if (rows.length === 0) {
//       return;
//     }

//     const displayedColumns = gridApi.getAllDisplayedColumns();
//     const columns = displayedColumns
//       .map((column) => column.getColDef())
//       .filter(
//         (
//           column,
//         ): column is typeof column & {
//           field: string;
//         } => Boolean(column.field),
//       );

//     const escapeCsv = (value: unknown): string => {
//       const text = value == null ? "" : String(value);
//       return `"${text.replace(/"/g, '""')}"`;
//     };

//     const headers = columns.map((column) => column.headerName ?? column.field);
//     const csvRows = rows.map((row) =>
//       columns.map((column) => escapeCsv(row[column.field])).join(","),
//     );
//     const csv = [headers.map(escapeCsv).join(","), ...csvRows].join("\n");
//     const blob = new Blob(["\uFEFF" + csv], {
//       type: "text/csv;charset=utf-8;",
//     });
//     const url = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = "export-all.csv";
//     document.body.appendChild(link);
//     link.click();
//     link.remove();
//     URL.revokeObjectURL(url);
//   };

//   const handleExport = async () => {
//     try {
//       setIsExporting(true);

//       await new Promise<void>((resolve) => {
//         setTimeout(resolve, 100);
//       });

//       if (selectAllRows) {
//         await exportAllRowsToCsv();
//         return;
//       }

//       exportSelectedRowsToCsv();
//     } catch (error) {
//       console.error("EXPORT FAILED:", error);
//     } finally {
//       setIsExporting(false);
//     }
//   };

//   const updateFilteredRowCount = async () => {
//     if (initializingRef.current) {
//       return;
//     }

//     const gridApi = gridRef.current;
//     if (!gridApi) {
//       return;
//     }

//     const filterModel = gridApi.getFilterModel();
//     const sortModel = gridApi
//       .getColumnState()
//       .filter(
//         (
//           column,
//         ): column is typeof column & {
//           sort: "asc" | "desc";
//         } => column.sort === "asc" || column.sort === "desc",
//       )
//       .map((column) => ({
//         colId: column.colId,
//         sort: column.sort,
//       }));

//     try {
//       const res = await tableService.getData({
//         entityId,
//         startRow: 0,
//         endRow: 1,
//         sortModel,
//         filterModel,
//       });

//       setTotalRowCount(res.total);
//     } catch (error) {
//       console.error("FAILED TO GET FILTERED ROW COUNT:", error);
//     }
//   };

//   const handleSelectAllRows = async (checked: boolean) => {
//     if (!checked) {
//       setShowSelectionBar(false);
//       setSelectAllRows(false);
//       setSelectedRowCount(0);
//       return;
//     }

//     const gridApi = gridRef.current;
//     if (!gridApi) {
//       return;
//     }

//     setShowSelectionBar(true);
//     setSelectAllRows(false);

//     const filterModel = gridApi.getFilterModel();
//     const sortModel = gridApi
//       .getColumnState()
//       .filter(
//         (
//           column,
//         ): column is typeof column & {
//           sort: "asc" | "desc";
//         } => column.sort === "asc" || column.sort === "desc",
//       )
//       .map((column) => ({
//         colId: column.colId,
//         sort: column.sort,
//       }));

//     try {
//       const res = await tableService.getData({
//         entityId,
//         startRow: 0,
//         endRow: 1,
//         sortModel,
//         filterModel,
//       });

//       setTotalRowCount(res.total);
//     } catch (error) {
//       console.error("FAILED TO GET SELECT ALL COUNT:", error);
//     }
//   };

//   const handleSaveColumnSettings = async (settings: UserColumnSetting[]) => {
//     try {
//       if (!entityId) {
//         toast.error("Entity ID not found");
//         return;
//       }

//       setSavingColumnSettings(true);

//       await visibilityPerUserService.saveColumns(entityId, settings);

//       toast.success("Column settings saved successfully");

//       await loadTable();

//       setShowColumnSettings(false);
//     } catch (error) {
//       console.error("Failed to save column settings:", error);

//       toast.error("Failed to save column settings");
//     } finally {
//       setSavingColumnSettings(false);
//     }
//   };

//   return (
//     <div className="h-170 w-full">
//       <div className="relative mb-2 flex items-center justify-start gap-2">
//         <TooltipProvider>
//           <Tooltip>
//             <TooltipTrigger asChild>
//               <Button
//                 ref={buttonRef}
//                 type="button"
//                 variant="default"
//                 size="sm"
//                 className="h-8 w-8 p-0"
//                 onClick={() => setShowColumnSettings((prev) => !prev)}
//               >
//                 <Settings2 className="h-4 w-4" />
//               </Button>
//             </TooltipTrigger>

//             <TooltipContent>
//               <p>Column Settings</p>
//             </TooltipContent>
//           </Tooltip>
//         </TooltipProvider>

//         {showColumnSettings && (
//           <div ref={panelRef} className="absolute left-0 top-full z-50 mt-0">
//             <ColumnVisibilityPanel
//               columns={userColumns}
//               defaultColumns={defaultColumnVisibilitySetting}
//               onCancel={() => {
//                 setShowColumnSettings(false);
//               }}
//               onSave={handleSaveColumnSettings}
//               saving={savingColumnSettings}
//             />
//           </div>
//         )}

//         {showSelectionBar && totalRowCount > 0 && (
//           <div className="flex h-6 items-center">
//             <span className="flex h-6 items-center gap-1 rounded-md bg-blue-100 px-2 text-[10px] text-blue-700">
//               <span className="font-semibold">
//                 {selectedRowCount.toLocaleString()}
//               </span>

//               <span>selected</span>

//               {!selectAllRows && (
//                 <Button
//                   type="button"
//                   size="sm"
//                   onClick={() => {
//                     setSelectAllRows(true);

//                     setSelectedRowCount(totalRowCount);
//                   }}
//                   className="ml-1 h-6 rounded-md bg-indigo-950 px-2 text-[10px] font-medium text-white hover:bg-indigo-900"
//                 >
//                   <span className="mr-1">→</span>
//                   Select all {totalRowCount.toLocaleString()}
//                 </Button>
//               )}

//               <X
//                 className="ml-1 h-3.5 w-3.5 cursor-pointer text-blue-500 hover:text-blue-700"
//                 onClick={() => {
//                   const gridApi = gridRef.current;

//                   if (gridApi) {
//                     gridApi.deselectAll();
//                   }

//                   setShowSelectionBar(false);

//                   setSelectAllRows(false);

//                   setSelectedRowCount(0);
//                 }}
//               />
//             </span>
//           </div>
//         )}
//       </div>

//       <div className="h-full w-full">
//         <AgGridReact<RowData>
//           theme={customQuartzTheme}
//           rowModelType="infinite"
//           cacheBlockSize={100}
//           pagination={true}
//           paginationPageSize={100}
//           suppressColumnVirtualisation={true}
//           autoSizeStrategy={{
//             type: "fitCellContents",
//             scaleUpToFitGridWidth: true,
//           }}
//           defaultColDef={{
//             resizable: false,
//             sortable: false,
//           }}
//           onGridReady={onGridReady}
//           onFilterChanged={updateFilteredRowCount}
//           enableCellTextSelection={true}
//           rowSelection={{
//             mode: "multiRow",
//             checkboxes: true,
//           }}
//           selectionColumnDef={{
//             pinned: "left",
//             width: 40,
//             headerComponent: selectAllHeader,
//           }}
//           components={{
//             LazySetFilter,
//           }}
//           context={{
//             entityId,
//             onSelectAllRows: handleSelectAllRows,
//           }}
//         />

//         {contextMenu && (
//           <RowContextMenu
//             x={contextMenu.x}
//             y={contextMenu.y}
//             onClose={() => setContextMenu(null)}
//             onExport={handleExport}
//           />
//         )}

//         {isExporting && (
//           <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
//             <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 shadow-lg">
//               <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary" />

//               <div className="flex flex-col">
//                 <span className="text-sm font-medium">Exporting data...</span>

//                 <span className="text-xs text-muted-foreground">
//                   Please wait while the file is being prepared
//                 </span>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

import { useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Link2, Settings2, X } from "lucide-react";
import { AgGridReact } from "ag-grid-react";
import type { FilterModel, GridApi, GridReadyEvent } from "ag-grid-community";
import { useDynamicTable } from "../hooks/useDynamicTable";
import { tableService } from "../services/tableService";
import { tableSettingService } from "@/features/table-settings/services/tableSettingService";
import LazySetFilter from "../components/LazySetFilter";
import { customQuartzTheme } from "../styles/agGridTheme";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ColumnVisibilityPanel from "./ColumnVisibilityPanel";
import type {
  ColumnItem,
  UserColumnSetting,
} from "../hooks/useColumnVisibilityPanel";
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
import { ComputedCellRenderer } from "../computed/computedRenderers";
import type { ComputedColumnDefinition } from "@/features/table-settings/types/computed-column.types";

type Props = {
  entityId: number;
  onReady?: () => void;
};

type RowData = Record<string, unknown>;

type TableColumn = Awaited<
  ReturnType<typeof tableService.getData>
>["columns"][number];

// Menampilkan icon relasi pada header kolom beserta tooltip nama relasinya.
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
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [savingColumnSettings, setSavingColumnSettings] = useState(false);
  const [userColumns, setUserColumns] = useState<ColumnItem[]>([]);
  const [defaultColumnVisibilitySetting, setDefaultColumnVisibilitySetting] =
    useState<ColumnItem[]>([]);
  const [showSelectionBar, setShowSelectionBar] = useState(false);
  const [selectAllRows, setSelectAllRows] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedRowCount, setSelectedRowCount] = useState(0);
  const [totalRowCount, setTotalRowCount] = useState(0);

  const { createDataSource, buildDefaultSortModel } = useDynamicTable();

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<GridApi<RowData> | null>(null);
  const initializingRef = useRef(true);
  const computedDefinitionsRef = useRef<ComputedColumnDefinition[]>([]);
  const relationHeaderRootsRef = useRef<Map<HTMLElement, Root>>(new Map());
  const relationColumnsRef = useRef<Map<string, string>>(new Map());
  const headerObserverRef = useRef<MutationObserver | null>(null);

  // Mengubah konfigurasi kolom backend menjadi format yang digunakan oleh ColumnVisibilityPanel.
  const toColumnItem = (column: TableColumn): ColumnItem => {
    const isComputed = Boolean(column.computed_code);

    return {
      column_id: Number(column.column_id),
      field_id: isComputed ? null : Number(column.field_id),
      field_key: column.field_key,
      field: isComputed
        ? `computed:${column.computed_code}`
        : column.field_name,
      label:
        column.field_label ?? column.label ?? column.computed_code ?? "Column",
      visible: Boolean(column.is_visible),
    };
  };

  // Menambahkan icon relasi ke header kolom yang memiliki field relation.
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

    relationHeaderRootsRef.current.forEach((root, headerCell) => {
      if (!headerCell.isConnected || !activeCells.has(headerCell)) {
        root.unmount();
        relationHeaderRootsRef.current.delete(headerCell);
      }
    });
  };

  // Memantau perubahan DOM AG Grid agar icon relasi tetap terpasang pada header.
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

  // Membersihkan observer dan React root icon relasi ketika component di-unmount.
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

  // Menutup panel column settings ketika user mengklik area di luar panel.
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

  // Menangkap klik kanan pada area AG Grid untuk menampilkan context menu custom.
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

  // Membuat konfigurasi kolom AG Grid berdasarkan metadata kolom dan computed column.
  const buildDynamicColumns = (
    columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
    entityIdValue: number,
  ) => {
    return columns
      .filter((column) => Boolean(column.is_visible))
      .map((column) => {
        const dataType = column.data_type as DataType;
        const fieldKey = column.field_key;
        const isComputedColumn = Boolean(column.computed_code);

        const computedDefinition = isComputedColumn
          ? computedDefinitionsRef.current.find(
              (definition) => definition.code === column.computed_code,
            )
          : undefined;

        return {
          field: fieldKey,
          colId: fieldKey,
          headerName: isComputedColumn
            ? (computedDefinition?.label ?? column.field_label)
            : column.field_label,
          filter: column.is_filterable ? "LazySetFilter" : false,
          filterParams: {
            context: {
              entityId: entityIdValue,
            },
          },
          sortable: false,
          width: column.width ?? undefined,
          pinned: column.freeze_enabled
            ? (column.freeze_type as "left" | "right")
            : undefined,
          cellStyle: {
            textAlign: isComputedColumn
              ? computedDefinition?.type === "calculation"
                ? "right"
                : computedDefinition?.type === "date"
                  ? "center"
                  : computedDefinition?.type === "button"
                    ? "center"
                    : computedDefinition?.type === "status"
                      ? "center"
                      : "left"
              : getDataFormat(dataType).align,
          },
          valueGetter: ({ data }: { data?: RowData }) => {
            if (isComputedColumn) {
              return null;
            }

            if (!data) {
              return undefined;
            }

            return data[fieldKey];
          },
          valueFormatter: ({ value }: { value: unknown }) => {
            if (isComputedColumn) {
              return "";
            }

            return formatValue(value, dataType);
          },
          cellRenderer: computedDefinition
            ? ({ data }: { data?: RowData }) => {
                return (
                  <ComputedCellRenderer
                    definition={computedDefinition}
                    row={data ?? {}}
                  />
                );
              }
            : undefined,
        };
      });
  };

  // Menerapkan kolom visible, urutan kolom, freeze, dan konfigurasi relation ke AG Grid.
  const applyColumns = (
    columns: Awaited<ReturnType<typeof tableService.getData>>["columns"],
    api: GridApi<RowData>,
  ) => {
    const visibleColumns = columns
      .filter((column) => Boolean(column.is_visible))
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

    const dynamicColumns = buildDynamicColumns(visibleColumns, entityId);

    api.setGridOption("columnDefs", dynamicColumns);

    api.applyColumnState({
      state: visibleColumns.map((column) => ({
        colId: column.field_key,
      })),
      applyOrder: true,
    });

    relationColumnsRef.current.clear();

    visibleColumns.forEach((column) => {
      const fieldKey = column.field_key;

      if (!fieldKey.includes(".")) {
        return;
      }

      const relationName = fieldKey.split(".")[0];
      relationColumnsRef.current.set(fieldKey, relationName);
    });
  };

  // Menggabungkan setting visibility dan order milik user dengan konfigurasi kolom default.
  const applyUserSettings = (
    columns: TableColumn[],
    userSettings: UserColumnSetting[],
  ): TableColumn[] => {
    const userSettingsMap = new Map(
      userSettings.map((setting) => [Number(setting.column_id), setting]),
    );

    return columns
      .map((column) => {
        const isComputed = Boolean(column.computed_code);
        const userSetting = userSettingsMap.get(Number(column.column_id));

        if (!isComputed && !column.is_visible_default) {
          return {
            ...column,
            is_visible: false,
            display_order: column.display_order ?? 0,
          };
        }

        if (!userSetting) {
          return {
            ...column,
            is_visible: Boolean(column.is_visible),
            display_order: column.display_order ?? 0,
          };
        }

        return {
          ...column,
          is_visible: userSetting.is_visible,
          display_order: userSetting.display_order,
        };
      })
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  };

  // Memuat data, computed column, default setting, user setting, filter, sort, dan datasource table.
  const loadTable = async () => {
    const api = gridRef.current;

    if (!api) {
      return;
    }

    try {
      initializingRef.current = true;

      const res = await tableService.getData({
        entityId,
        startRow: 0,
        endRow: 100,
        sortModel: [],
        filterModel: {},
      });

      const columns = res.columns;

      const computedDefinitions =
        await tableSettingService.getComputedColumns();
      computedDefinitionsRef.current = computedDefinitions;

      const defaultColumns = columns
        .filter((column) => {
          if (column.computed_code) {
            return true;
          }

          return Boolean(column.is_visible_default);
        })
        .map(toColumnItem);

      setDefaultColumnVisibilitySetting(defaultColumns);

      const initialColumns = columns
        .map((column) => {
          if (!column.computed_code && !column.is_visible_default) {
            return {
              ...column,
              is_visible: false,
            };
          }

          return {
            ...column,
            is_visible: Boolean(column.is_visible),
          };
        })
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

      applyColumns(initialColumns, api);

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

      const defaultFilterModel: FilterModel = {};

      for (const filter of res.defaultFilters || []) {
        defaultFilterModel[filter.field_name] = {
          filterType: "text",
          type: filter.operator === "equals" ? "equals" : "contains",
          filter: filter.value,
        };
      }

      api.setFilterModel(defaultFilterModel);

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

      const visibility = await visibilityPerUserService.getColumns(entityId);
      const userSettings = visibility.columns;
      const finalColumns = applyUserSettings(columns, userSettings);

      setUserColumns(
        finalColumns
          .filter((column) => {
            if (column.computed_code) {
              return true;
            }

            return Boolean(column.is_visible_default);
          })
          .map(toColumnItem),
      );

      applyColumns(finalColumns, api);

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

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          injectRelationHeaderIcons();
        });
      });

      initializingRef.current = false;
    } catch (error) {
      initializingRef.current = false;
      console.error("FAILED TO LOAD TABLE:", error);
      throw error;
    }
  };

  // Menangani inisialisasi AG Grid dan memuat seluruh konfigurasi table.
  const onGridReady = async (params: GridReadyEvent) => {
    try {
      gridRef.current = params.api;

      await loadTable();
      setupRelationHeaderObserver();

      params.api.addEventListener("selectionChanged", () => {
        const selected = params.api.getSelectedRows();
        setSelectedRowCount(selected.length);
      });

      onReady?.();
    } catch (error) {
      console.error("FAILED TO INITIALIZE TABLE:", error);
      toast.error("Failed to load table settings");
    }
  };

  // Mengambil filter model yang sedang aktif pada AG Grid.
  const getCurrentFilterModel = (): FilterModel => {
    const api = gridRef.current;

    if (!api) {
      return {};
    }

    return api.getFilterModel();
  };

  // Mengambil sort model yang sedang aktif pada AG Grid.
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

  // Mengekspor baris yang sedang dipilih user ke file CSV.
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

  // Mengambil seluruh data sesuai filter dan sort aktif lalu mengekspornya ke CSV.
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

  // Menentukan apakah export menggunakan baris terpilih atau seluruh hasil filter.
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

  // Mengambil jumlah row terbaru berdasarkan filter dan sort yang sedang aktif.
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

  // Menyiapkan selection bar dan mengambil jumlah total row berdasarkan filter aktif.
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

  // Menyimpan pengaturan visibility dan urutan kolom user ke backend lalu memuat ulang table.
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

  return (
    <div className="h-170 w-full">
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

        {contextMenu && (
          <RowContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onClose={() => setContextMenu(null)}
            onExport={handleExport}
          />
        )}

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
