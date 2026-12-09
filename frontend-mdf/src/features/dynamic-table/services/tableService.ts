import api from "@/lib/api";

import type { SortModelItem, FilterModel } from "ag-grid-community";

type ColumnConfig = {
  column_id: number;
  field_id: number | null;
  field_name: string;
  field_key: string;
  field_label: string;
  label: string;
  data_type: string;
  display_order: number;
  is_visible: number | boolean;
  is_visible_default: number | boolean;
  is_filterable: number | boolean;
  width?: number;
  freeze_enabled?: number;
  freeze_type?: "left" | "right" | "";
  sort_enabled?: number;
  sort_type?: "asc" | "desc" | null;
  computed_code?: string | null;
};

type DefaultFilter = {
  field_name: string;
  operator: string;
  value: string;
  filter_type: string;
};

export type EntityDataResponse<T = Record<string, unknown>> = {
  columns: ColumnConfig[];
  rows: T[];
  total: number;
  defaultFilters?: DefaultFilter[];
};

export type EntityDataPayload = {
  entityId: number;
  startRow: number;
  endRow: number;
  sortModel: SortModelItem[];
  filterModel: FilterModel;
  clearedFilters?: string[];
};

export const tableService = {
  getData: async <T = Record<string, unknown>>(
    payload: EntityDataPayload,
  ): Promise<EntityDataResponse<T>> => {
    const res = await api.post("/dynamic-table", payload);

    return res.data;
  },
};
