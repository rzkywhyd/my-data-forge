import api from "@/lib/api";

export type Entity = {
  entity_id: number | string;
  entity_name: string;
  entity_label: string;
};

export const entityService = {
  getEntityID: async (entityName: string): Promise<Entity> => {
    const res = await api.get("/entities");

    // console.log("HASIL:", res.data);

    const entities: Entity[] = res.data.data;

    const entity = entities.find((item) => item.entity_name === entityName);

    if (!entity) {
      throw new Error(`Entity "${entityName}" not found`);
    }

    // console.log("hasil2", entity);

    return entity;
  },
};
