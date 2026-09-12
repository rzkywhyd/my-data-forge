import api from "@/lib/api";

import type { SaveTableSettingPayload } from "../types/table-setting.types";
import type { ComputedColumnDefinition } from "../types/computed-column.types";

export const tableSettingService = {
  async getFilters(entityId: number) {
    const res = await api.get(`/table-setting/${entityId}/filters`);
    return res.data;
  },

  async getColumns(entityId: number) {
    const res = await api.get(`/table-setting/${entityId}/columns`);
    return res.data.data;
  },

  async getGenerals(entityId: number) {
    const res = await api.get(`/table-setting/${entityId}/generals`);
    return res.data;
  },

  async getRelations(entityId: number) {
    const res = await api.get(`/table-setting/relations/${entityId}/list`);
    return res.data;
  },

  async createRelation(data: {
    root_entity_id: number;
    relation_group_id: number;
    from_entity_id: number;
    to_entity_id: number;
    alias: string | null;
    join_type: string;
    conditions: {
      from_field: string;
      to_field: string;
      operator: string;
    }[];
  }) {
    const res = await api.post("/table-setting/relations/save", data);

    return res.data;
  },

  async updateRelation(
    relationId: string,
    payload: {
      root_entity_id: number;
      from_entity_id: number;
      to_entity_id: number;
      alias: string | null;
      join_type: string;
      conditions: {
        from_field: string;
        to_field: string;
        operator: string;
      }[];
    },
  ) {
    const res = await api.put(
      `/table-setting/relations/${relationId}/update`,
      payload,
    );

    return res.data;
  },

  async deleteRelation(relationId: string) {
    const res = await api.delete(
      `/table-setting/relations/${relationId}/delete`,
    );

    return res.data;
  },

  async getComputedColumns(): Promise<ComputedColumnDefinition[]> {
    const res = await api.get<{
      message: string;
      data: ComputedColumnDefinition[];
    }>("/table-setting/computed-columns");
    return res.data.data;
  },

  async saveConfig(data: SaveTableSettingPayload) {
    const res = await api.post("/table-setting/save", data);
    return res.data;
  },
};
