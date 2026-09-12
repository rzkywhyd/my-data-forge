import { useEffect, useState } from "react";

import FancyTabs from "@/features/table-settings/components/FancyTabs";
import CreateEntityModal from "@/features/table-settings/components/CreateEntityModal";
import { SyncSchemaButton } from "@/features/table-settings/components/SyncSchemaButton";

import { entityService } from "@/features/table-settings/services/entityService";
import { tableSettingService } from "@/features/table-settings/services/tableSettingService";

import type { Entity } from "@/features/table-settings/types/entity.types";

import type {
  EntityField,
  TableColumn,
  TableSetting,
  FilterRule,
  ColumnConfig,
  SaveTableSettingPayload,
} from "@/features/table-settings/types/table-setting.types";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { Save, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

type DbFilter = {
  filter_type: "default" | "fixed";
  field_name: string;
  operator: string;
  value: string | number | boolean | null;
};

type RelationApi = {
  id: string;
  name: string;
  relatedEntity: string;
  joinType: string;
  enabled: boolean;
  from_entity_id: number;
  from_entity?: string;
  conditions: {
    id: string;
    sourceField: string;
    targetField: string;
    operator: "=";
  }[];
};

export default function TableSettings() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);

  const [saving, setSaving] = useState(false);

  const [config, setConfig] = useState<TableSetting>({
    entityId: "",
    menu_name: "User Management",

    pagination: {
      pageSize: 100,
      pageSizeOptions: [25, 50, 100, 200],
    },

    filters: {
      default: [],
      fixed: [],
    },

    columns: [],

    relations: [],

    actions: ["edit", "delete"],

    theme: "default",
  });

  /**
   * ======================
   * LOAD ENTITIES
   * ======================
   */
  useEffect(() => {
    const load = async () => {
      try {
        const data = await entityService.list();

        setEntities(data);
      } catch (err) {
        console.error("FAILED LOAD ENTITIES:", err);

        toast.error("Failed to load entities");
      }
    };

    load();
  }, []);

  /**
   * ======================
   * LOAD CONFIG
   * ======================
   */
  useEffect(() => {
    if (!selectedEntity) return;

    const load = async () => {
      try {
        const [fieldsRes, colsRes, filtersRes, generalsRes, relationsRes] =
          await Promise.all([
            entityService.getFields(selectedEntity.entity_id),
            tableSettingService.getColumns(selectedEntity.entity_id),
            tableSettingService.getFilters(selectedEntity.entity_id),
            tableSettingService.getGenerals(selectedEntity.entity_id),
            tableSettingService.getRelations(selectedEntity.entity_id),
          ]);

        const fields = fieldsRes as EntityField[];

        const cols: TableColumn[] = Array.isArray(colsRes?.data)
          ? colsRes.data
          : colsRes;

        const filters: DbFilter[] = Array.isArray(filtersRes?.data)
          ? filtersRes.data
          : [];

        const relations: RelationApi[] = Array.isArray(relationsRes?.data)
          ? relationsRes.data
          : Array.isArray(relationsRes)
            ? relationsRes
            : [];

        const general = generalsRes?.data;

        /**
         * ======================
         * GENERAL
         * ======================
         */
        if (general) {
          setConfig((prev) => ({
            ...prev,

            menu_name: general.menu_name ?? prev.menu_name,

            theme: general.theme ?? prev.theme,

            pagination: {
              pageSize: general.page_size ?? prev.pagination.pageSize,

              pageSizeOptions:
                general.page_size_options ?? prev.pagination.pageSizeOptions,
            },
          }));
        }

        /**
         * ======================
         * MERGE ROOT COLUMNS
         * ======================
         */
        const merged: ColumnConfig[] = fields.map((field, index) => {
          const saved = cols.find(
            (column) => Number(column.field_id) === Number(field.field_id),
          );

          return {
            field_id: field.field_id,

            key: field.field_name,

            label: saved?.label ?? field.field_label,

            visible:
              saved?.is_visible !== undefined
                ? Number(saved.is_visible) === 1
                : Number(field.is_visible_default) === 1,

            order: saved?.display_order ?? field.display_order ?? index + 1,

            sort_enabled: saved?.sort_enabled ?? false,

            sort_type: saved?.sort_type ?? null,

            freeze_enabled: saved?.freeze_enabled ?? false,

            freeze_type: saved?.freeze_type ?? null,
            computed_code: saved?.computed_code ?? null,
          };
        });

        /**
         * ======================
         * LOAD RELATION COLUMNS
         * ======================
         */
        const relatedEntityNames = [
          ...new Set(
            relations
              .filter((relation) => relation.enabled)
              .map((relation) => relation.relatedEntity)
              .filter(Boolean),
          ),
        ];

        const relatedEntityColumns: ColumnConfig[] = [];

        let nextOrder = merged.length + 1;

        for (const relatedEntityName of relatedEntityNames) {
          const relatedEntity = entities.find(
            (entity) => entity.entity_name === relatedEntityName,
          );

          if (!relatedEntity) continue;

          const relatedFieldsRes = await entityService.getFields(
            relatedEntity.entity_id,
          );

          const relatedFields = relatedFieldsRes as EntityField[];

          for (const field of relatedFields) {
            const alreadyExists = merged.some(
              (column) => Number(column.field_id) === Number(field.field_id),
            );

            if (alreadyExists) continue;

            const saved = cols.find(
              (column) => Number(column.field_id) === Number(field.field_id),
            );

            relatedEntityColumns.push({
              field_id: field.field_id,

              key: `${relatedEntityName}.${field.field_name}`,

              label: `${relatedEntityName} - ${field.field_label}`,

              // Kalau sudah pernah disetting admin,
              // gunakan setting admin.
              // Kalau belum pernah, default OFF.
              visible:
                saved?.is_visible !== undefined
                  ? Number(saved.is_visible) === 1
                  : false,

              // order: nextOrder++,
              order: saved?.display_order ?? nextOrder++,
              sort_enabled: saved?.sort_enabled ?? false,

              sort_type: saved?.sort_type ?? null,

              freeze_enabled: saved?.freeze_enabled ?? false,

              freeze_type: saved?.freeze_type ?? null,
            });
          }
        }

        const computedColumns: ColumnConfig[] = cols
          .filter(
            (column) =>
              column.computed_code !== null &&
              column.computed_code !== undefined &&
              column.computed_code !== "",
          )
          .map((column, index) => {
            return {
              field_id: null,
              key: `computed:${column.computed_code}`,
              label: column.label ?? column.computed_code ?? "Computed",
              visible:
                column.is_visible !== undefined
                  ? Number(column.is_visible) === 1
                  : true,
              order:
                column.display_order ??
                merged.length + relatedEntityColumns.length + index + 1,
              sort_enabled: column.sort_enabled ?? false,
              sort_type: column.sort_type ?? null,
              freeze_enabled: column.freeze_enabled ?? false,
              freeze_type: column.freeze_type ?? null,
              computed_code: column.computed_code,
            };
          });

        /**
         * ======================
         * FINAL COLUMNS
         * ======================
         */
        const finalColumns = [
          ...merged,
          ...relatedEntityColumns,
          ...computedColumns,
        ];

        // console.log("=== RELATED ENTITY COLUMNS ===");
        // console.table(
        //   relatedEntityColumns.map((column) => ({
        //     field_id: column.field_id,
        //     key: column.key,
        //     order: column.order,
        //     visible: column.visible,
        //   })),
        // );

        /**
         * ======================
         * GROUP FILTERS
         * ======================
         */
        const grouped: {
          default: FilterRule[];
          fixed: FilterRule[];
        } = {
          default: [],
          fixed: [],
        };

        filters.forEach((filter) => {
          const rule: FilterRule = {
            key: filter.field_name,

            operator: filter.operator as FilterRule["operator"],

            value: filter.value,
          };

          if (filter.filter_type === "fixed") {
            grouped.fixed.push(rule);
          } else {
            grouped.default.push(rule);
          }
        });

        /**
         * ======================
         * SET CONFIG
         * ======================
         */
        setConfig((prev) => ({
          ...prev,

          entityId: String(selectedEntity.entity_id),

          columns: finalColumns,

          filters: grouped,

          relations: relations.map((relation) => ({
            id: relation.id,

            name: relation.name,

            relatedEntity: relation.relatedEntity,

            joinType:
              relation.joinType as TableSetting["relations"][number]["joinType"],

            enabled: relation.enabled,

            conditions: relation.conditions,
          })),
        }));
      } catch (err) {
        console.error("FAILED LOAD CONFIG:", err);

        toast.error("Failed to load table settings");
      }
    };

    load();
  }, [selectedEntity, entities]);

  /**
   * ======================
   * SELECT ENTITY
   * ======================
   */
  const handleSelectEntity = (entityId: number) => {
    const found =
      entities.find((entity) => Number(entity.entity_id) === entityId) ?? null;

    setSelectedEntity(found);
  };

  /**
   * ======================
   * BUILD PAYLOAD
   * ======================
   */
  const buildPayload = (): SaveTableSettingPayload | null => {
    if (!selectedEntity) return null;

    return {
      entity_id: selectedEntity.entity_id,

      menu_name: config.menu_name,

      theme: config.theme,

      page_size: config.pagination.pageSize,

      columns: config.columns.map((column) => ({
        field_id: column.field_id,

        visible: column.visible,

        display_order: column.order,

        sort_enabled: column.sort_enabled,

        sort_type: column.sort_type,

        freeze_enabled: column.freeze_enabled,

        freeze_type: column.freeze_type,

        computed_code: column.computed_code ?? null,
      })),

      filters: [
        ...config.filters.default.map((filter) => ({
          filter_type: "default" as const,

          field_name: filter.key,

          operator: filter.operator,

          value: filter.value,
        })),

        ...config.filters.fixed.map((filter) => ({
          filter_type: "fixed" as const,

          field_name: filter.key,

          operator: filter.operator,

          value: filter.value,
        })),
      ],
    };
  };

  /**
   * ======================
   * SAVE
   * ======================
   */
  const handleSave = async () => {
    const payload = buildPayload();

    if (!payload) {
      toast.error("Please select an entity first.");

      return;
    }

    try {
      setSaving(true);

      console.log("FINAL PAYLOAD:", payload);

      await tableSettingService.saveConfig(payload);

      toast.success("Table settings saved successfully.");
    } catch (err) {
      console.error("FAILED SAVE TABLE SETTINGS:", err);

      toast.error("Failed to save table settings.");
    } finally {
      setSaving(false);
    }
  };

  /**
   * ======================
   * RENDER
   * ======================
   */
  return (
    <div className="fixed inset-x-0 bottom-0 top-16 flex flex-col overflow-hidden bg-muted/40">
      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <div className="mx-auto h-full w-full max-w-[1800px] p-6 pb-4">
          <div className="grid h-full min-h-0 grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            {/* ======================
                LEFT - TABLE SETTINGS
                ====================== */}
            <Card className="h-fit self-start">
              <CardHeader>
                <CardTitle>Table Settings</CardTitle>
              </CardHeader>

              <Separator />

              <CardContent className="space-y-5 pt-0">
                {/* ENTITY */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Entity</label>

                  <Select
                    value={selectedEntity?.entity_id?.toString() ?? ""}
                    onValueChange={(value) => handleSelectEntity(Number(value))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Entity" />
                    </SelectTrigger>

                    <SelectContent>
                      {entities.map((entity) => (
                        <SelectItem
                          key={entity.entity_id}
                          value={entity.entity_id.toString()}
                        >
                          {entity.entity_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* ENTITY INFORMATION */}
                {selectedEntity && (
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Entity</p>

                        <p className="text-sm font-medium">
                          {selectedEntity.entity_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          Entity ID
                        </p>

                        <p className="font-mono text-xs">
                          {selectedEntity.entity_id}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ACTIONS */}
                <div className="flex flex-col gap-2">
                  <SyncSchemaButton entityId={selectedEntity?.entity_id} />

                  <CreateEntityModal
                    onSuccess={(newEntity) => {
                      setEntities((prev) => [...prev, newEntity]);

                      setSelectedEntity(newEntity);
                    }}
                  />
                </div>

                <Separator />

                {/* MENU NAME */}
                <div className="space-y-2">
                  <label htmlFor="menu-name" className="text-sm font-medium">
                    Menu Name
                  </label>

                  <Input
                    id="menu-name"
                    value={config.menu_name}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        menu_name: event.target.value,
                      }))
                    }
                    placeholder="Enter menu name"
                  />

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Name displayed for this table in the application menu.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* ======================
                RIGHT - CONFIGURATION
                ====================== */}
            <Card
              className={cn(
                "flex min-h-0 min-w-0 flex-col overflow-hidden transition-all duration-200",
                !selectedEntity &&
                  "pointer-events-none opacity-50 grayscale select-none",
              )}
            >
              <CardHeader className="shrink-0 border-b">
                <CardTitle>Configuration</CardTitle>
              </CardHeader>

              {/* ONLY CONFIGURATION CONTENT SCROLLS */}
              <CardContent className="min-h-0 flex-1 overflow-y-auto p-0">
                <FancyTabs
                  config={config}
                  setConfig={setConfig}
                  entityId={selectedEntity?.entity_id}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* ======================
          SAVE BAR
          ====================== */}
      <div className="shrink-0 border-t bg-background px-6 py-4">
        <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between">
          <div>
            <p className="text-sm font-medium">Save Table Setting</p>

            <p className="text-xs text-muted-foreground">
              Save all changes made to this table configuration.
            </p>
          </div>

          <Button onClick={handleSave} disabled={!selectedEntity || saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
