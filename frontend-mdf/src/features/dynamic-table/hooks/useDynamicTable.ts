// import { useState, useCallback, useRef } from "react";
// import type {
//   ColDef,
//   IDatasource,
//   IGetRowsParams,
//   SortModelItem,
//   FilterModel,
// } from "ag-grid-community";

// import { tableService } from "../services/tableService";

// type ColumnConfig = {
//   field_name: string;
//   field_key: string;
//   field_label: string;
//   display_order: number;
//   is_visible: number | boolean;
//   is_filterable: number | boolean;
//   width?: number;
//   freeze_enabled?: number;
//   freeze_type?: "left" | "right" | "";
//   sort_enabled?: number;
//   sort_type?: "asc" | "desc" | null;
// };

// type RowData = Record<string, unknown>;

// export type DefaultSortModel = SortModelItem[];

// export const useDynamicTable = () => {
//   const [columnDefs, setColumnDefs] = useState<ColDef<RowData>[]>([]);
//   const clearedFiltersRef = useRef<string[]>([]);
//   const clearedFiltersQueueRef = useRef<string[]>([]);

//   // =========================
//   // BUILD COLUMNS
//   // =========================
//   const createColumns = useCallback(
//     (cols: ColumnConfig[], entityId: number): ColDef<RowData>[] => {
//       return cols
//         .filter((c) => Boolean(c.is_visible))
//         .sort((a, b) => a.display_order - b.display_order)
//         .map((c, index) => ({
//           field: c.field_key,
//           headerName: c.field_label,

//           // Checkbox selection
//           checkboxSelection: index === 0,
//           headerCheckboxSelection: index === 0,

//           // 🔥 custom filter kamu
//           filter: c.is_filterable ? "LazySetFilter" : false,

//           filterParams: {
//             context: { entityId },
//           },

//           sortable: true,

//           width: c.width ?? undefined,

//           pinned:
//             c.freeze_enabled === 1
//               ? (c.freeze_type as "left" | "right")
//               : undefined,

//           resizable: false,
//           //   flex: c.width ? undefined : 1
//         }));
//     },
//     [],
//   );

//   // =========================
//   // DEFAULT SORT MODEL
//   // =========================
//   const buildDefaultSortModel = useCallback(
//     (cols: ColumnConfig[]): DefaultSortModel => {
//       return cols
//         .filter((c) => c.sort_enabled && c.sort_type)
//         .map((c) => ({
//           colId: c.field_key,
//           sort: c.sort_type as "asc" | "desc",
//         }));
//     },
//     [],
//   );

//   // =========================
//   // INIT COLUMNS
//   // =========================
//   const initColumns = useCallback(
//     async (entityId: number) => {
//       const res = await tableService.getData({
//         entityId,
//         startRow: 0,
//         endRow: 1,
//         sortModel: [],
//         filterModel: {} as FilterModel,
//       });

//       console.log("TABLE COLUMNS:", res.columns);

//       const cols: ColumnConfig[] = res.columns;

//       setColumnDefs(createColumns(cols, entityId));

//       return cols;
//     },
//     [createColumns],
//   );

//   const createDataSource = useCallback(
//     (
//       entityId: number,
//       defaultSortModel: DefaultSortModel,
//       onTotalChange?: (total: number) => void,
//     ): IDatasource => ({
//       getRows: async (params: IGetRowsParams) => {
//         try {
//           const cleared = [...clearedFiltersQueueRef.current];

//           clearedFiltersQueueRef.current = [];

//           params.api.setGridOption("loading", true);

//           const filterModel: FilterModel = params.filterModel ?? {};

//           const sortModel = params.sortModel?.length
//             ? params.sortModel
//             : defaultSortModel;

//           const res = await tableService.getData({
//             entityId,
//             startRow: params.startRow,
//             endRow: params.endRow,
//             sortModel,
//             filterModel,
//             clearedFilters: cleared,
//           });

//           // console.log("TABLE ROWS:", res.rows);

//           clearedFiltersRef.current = [];

//           params.api.setGridOption("loading", false);

//           // 🔥 Ambil total dari response backend
//           onTotalChange?.(res.total);

//           params.successCallback(res.rows, res.total);
//         } catch (err) {
//           console.error("DATASOURCE ERROR:", err);

//           params.api.setGridOption("loading", false);
//           params.failCallback();
//         }
//       },
//     }),
//     [],
//   );

//   // =========================
//   // RETURN
//   // =========================
//   return {
//     columnDefs,
//     initColumns,
//     createDataSource,
//     buildDefaultSortModel,
//   };
// };

import { useState, useCallback, useRef } from "react";

import type {
  ColDef,
  IDatasource,
  IGetRowsParams,
  SortModelItem,
  FilterModel,
} from "ag-grid-community";

import { tableService } from "../services/tableService";

type ColumnConfig = {
  field_name: string;
  field_key: string;
  field_label: string;
  display_order: number;
  is_visible: number | boolean;
  is_filterable: number | boolean;
  width?: number;
  freeze_enabled?: number;
  freeze_type?: "left" | "right" | "";
  sort_enabled?: number;
  sort_type?: "asc" | "desc" | null;
};

type RowData = Record<string, unknown>;

export type DefaultSortModel = SortModelItem[];

type InitialData = {
  rows: RowData[];
  total: number;
};

export const useDynamicTable = () => {
  const [columnDefs, setColumnDefs] = useState<ColDef<RowData>[]>([]);

  const clearedFiltersRef = useRef<string[]>([]);
  const clearedFiltersQueueRef = useRef<string[]>([]);

  const createColumns = useCallback(
    (cols: ColumnConfig[], entityId: number): ColDef<RowData>[] => {
      return cols
        .filter((c) => Boolean(c.is_visible))
        .sort((a, b) => a.display_order - b.display_order)
        .map((c, index) => ({
          field: c.field_key,
          headerName: c.field_label,
          checkboxSelection: index === 0,
          headerCheckboxSelection: index === 0,
          filter: c.is_filterable ? "LazySetFilter" : false,
          filterParams: {
            context: {
              entityId,
            },
          },
          sortable: true,
          width: c.width ?? undefined,
          pinned:
            c.freeze_enabled === 1
              ? (c.freeze_type as "left" | "right")
              : undefined,
          resizable: false,
        }));
    },
    [],
  );

  const buildDefaultSortModel = useCallback(
    (cols: ColumnConfig[]): DefaultSortModel => {
      return cols
        .filter((c) => Boolean(c.sort_enabled) && Boolean(c.sort_type))
        .map((c) => ({
          colId: c.field_key,
          sort: c.sort_type as "asc" | "desc",
        }));
    },
    [],
  );

  const initColumns = useCallback(
    async (entityId: number) => {
      const res = await tableService.getData({
        entityId,
        startRow: 0,
        endRow: 1,
        sortModel: [],
        filterModel: {} as FilterModel,
      });

      console.log("TABLE COLUMNS:", res.columns);

      const cols: ColumnConfig[] = res.columns;

      setColumnDefs(createColumns(cols, entityId));

      return cols;
    },
    [createColumns],
  );

  const createDataSource = useCallback(
    (
      entityId: number,
      defaultSortModel: DefaultSortModel,
      onTotalChange?: (total: number) => void,
      initialData?: InitialData,
    ): IDatasource => {
      let initialDataConsumed = false;

      return {
        getRows: async (params: IGetRowsParams) => {
          try {
            /*
             * ==================================================
             * INITIAL REQUEST
             * ==================================================
             *
             * Request pertama sudah dilakukan oleh loadTable().
             *
             * Jangan request API lagi.
             *
             * Langsung gunakan rows yang sudah didapat.
             */
            if (initialData && !initialDataConsumed) {
              initialDataConsumed = true;

              onTotalChange?.(initialData.total);

              params.api.setGridOption("loading", false);

              params.successCallback(initialData.rows, initialData.total);

              return;
            }

            /*
             * ==================================================
             * REQUEST BERIKUTNYA
             * ==================================================
             */

            const cleared = [...clearedFiltersQueueRef.current];

            clearedFiltersQueueRef.current = [];

            params.api.setGridOption("loading", true);

            const filterModel: FilterModel = params.filterModel ?? {};

            const sortModel = params.sortModel?.length
              ? params.sortModel
              : defaultSortModel;

            const res = await tableService.getData({
              entityId,
              startRow: params.startRow,
              endRow: params.endRow,
              sortModel,
              filterModel,
              clearedFilters: cleared,
            });

            clearedFiltersRef.current = [];

            params.api.setGridOption("loading", false);

            onTotalChange?.(res.total);

            params.successCallback(res.rows, res.total);
          } catch (error) {
            console.error("DATASOURCE ERROR:", error);

            params.api.setGridOption("loading", false);

            params.failCallback();
          }
        },
      };
    },
    [],
  );

  return {
    columnDefs,
    initColumns,
    createDataSource,
    buildDefaultSortModel,
  };
};
