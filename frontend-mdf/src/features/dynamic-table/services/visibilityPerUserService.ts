import api from "@/lib/api";

import type { UserColumnSetting } from "../hooks/useColumnVisibilityPanel";

export type ColumnConfig = {
  column_id: number;
  field_id: number;
  field_name: string;
  display_name: string;
  default_visible: boolean;
  default_order: number;
  is_visible?: boolean;
  display_order?: number;
};

export type VisibilityPerUserResponse = {
  columns: UserColumnSetting[];
};

export const visibilityPerUserService = {
  getColumns: async (entityId: number): Promise<VisibilityPerUserResponse> => {
    const res = await api.get(
      `/dynamic-table/${entityId}/column_visibility_by_user`,
    );

    return res.data;
  },

  saveColumns: async (entityId: number, settings: UserColumnSetting[]) => {
    const res = await api.post(
      `/dynamic-table/${entityId}/save_column_visibility_by_user`,
      {
        columns: settings,
      },
    );

    return res.data;
  },
};
