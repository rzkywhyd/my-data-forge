import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  GitBranch,
  MoreHorizontal,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

import { tableSettingService } from "../services/tableSettingService";
import { entityService } from "../services/entityService";

import type { Entity } from "../types/entity.types";
import type {
  TableSetting,
  RelationConfig,
  RelationJoinType,
  RelationCondition,
  EntityField,
} from "../types/table-setting.types";

type RelationsTabProps = {
  config: TableSetting;
  setConfig: Dispatch<SetStateAction<TableSetting>>;
};

type RelationEditorValue = RelationConfig & {
  sourceEntityId: number;
};

type RelationApiData = RelationConfig & {
  from_entity_id: number;
};

export default function RelationsTab({ config, setConfig }: RelationsTabProps) {
  const entityId = Number(config.entityId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRelation, setEditingRelation] =
    useState<RelationEditorValue | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [loading, setLoading] = useState(false);
  const [relationSourceMap, setRelationSourceMap] = useState(
    new Map<string, number>(),
  );

  useEffect(() => {
    const loadEntities = async () => {
      try {
        setLoadingEntities(true);
        setEntities(await entityService.list());
      } catch (error) {
        console.error("Failed to load entities:", error);
      } finally {
        setLoadingEntities(false);
      }
    };

    loadEntities();
  }, []);

  const applyRelations = (data: RelationApiData[]) => {
    const sourceMap = new Map<string, number>();

    const relations = data.map((relation): RelationConfig => {
      const sourceEntityId = Number(relation.from_entity_id);

      if (sourceEntityId > 0) {
        sourceMap.set(relation.id, sourceEntityId);
      }

      return {
        id: relation.id,
        name: relation.name,
        relatedEntity: relation.relatedEntity,
        joinType: relation.joinType,
        enabled: relation.enabled,
        conditions: relation.conditions,
      };
    });

    setConfig((prev) => ({ ...prev, relations }));
    setRelationSourceMap(sourceMap);
  };

  const loadRelations = async () => {
    if (!entityId) return;

    try {
      setLoading(true);
      const data = await tableSettingService.getRelations(entityId);
      applyRelations(data as RelationApiData[]);
    } catch (error) {
      console.error("Failed to load relations:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRelations();
  }, [entityId]);

  const reloadRelations = async () => {
    const data = await tableSettingService.getRelations(entityId);
    applyRelations(data as RelationApiData[]);
  };

  const handleAdd = () => {
    setEditingRelation(null);
    setDialogKey((prev) => prev + 1);
    setDialogOpen(true);
  };

  const handleEdit = (relation: RelationConfig) => {
    const sourceEntityId = relationSourceMap.get(relation.id);
    const sourceEntity = entities.find(
      (entity) => Number(entity.entity_id) === sourceEntityId,
    );

    if (!sourceEntity) {
      toast.error("Source entity not found");
      return;
    }

    setEditingRelation({
      ...relation,
      sourceEntityId: Number(sourceEntity.entity_id),
    });
    setDialogOpen(true);
  };

  const handleDelete = async (relationId: string) => {
    try {
      await tableSettingService.deleteRelation(relationId);

      setConfig((prev) => ({
        ...prev,
        relations: prev.relations.filter(
          (relation) => relation.id !== relationId,
        ),
      }));

      setRelationSourceMap((prev) => {
        const next = new Map(prev);
        next.delete(relationId);
        return next;
      });

      toast.success("Relation deleted successfully");
    } catch (error) {
      console.error("Failed to delete relation:", error);
      toast.error("Failed to delete relation");
    }
  };

  const handleToggle = (relationId: string) => {
    setConfig((prev) => ({
      ...prev,
      relations: prev.relations.map((relation) =>
        relation.id === relationId
          ? { ...relation, enabled: !relation.enabled }
          : relation,
      ),
    }));
  };

  const handleSaveRelation = async (relation: RelationEditorValue) => {
    try {
      const source = entities.find(
        (entity) => Number(entity.entity_id) === relation.sourceEntityId,
      );
      const target = entities.find(
        (entity) => entity.entity_name === relation.relatedEntity,
      );

      if (!source) {
        toast.error("Source entity not found");
        return;
      }

      if (!target) {
        toast.error("Related entity not found");
        return;
      }

      if (!relation.conditions.length) {
        toast.error("Relation condition is required");
        return;
      }

      if (Number(source.entity_id) === Number(target.entity_id)) {
        toast.error("Source entity and related entity cannot be the same");
        return;
      }

      const payload = {
        root_entity_id: entityId,
        from_entity_id: Number(source.entity_id),
        to_entity_id: Number(target.entity_id),
        alias: relation.name.trim() || null,
        join_type: relation.joinType,
        conditions: relation.conditions.map((condition) => ({
          from_field: condition.sourceField,
          to_field: condition.targetField,
          operator: condition.operator,
        })),
      };

      if (editingRelation) {
        await tableSettingService.updateRelation(editingRelation.id, payload);
        toast.success("Relation updated successfully");
      } else {
        await tableSettingService.createRelation({
          ...payload,
          relation_group_id: Date.now(),
        });
        toast.success("Relation created successfully");
      }

      await reloadRelations();
      setDialogOpen(false);
      setEditingRelation(null);
    } catch (error) {
      console.error("Failed to save relation:", error);
      toast.error(
        editingRelation
          ? "Failed to update relation"
          : "Failed to create relation",
      );
    }
  };

  return (
    <>
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Relations</h3>
            {config.relations.length > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {config.relations.length}
              </Badge>
            )}
          </div>

          <Button
            size="sm"
            onClick={handleAdd}
            disabled={loading || loadingEntities}
            className="h-8"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Relation
          </Button>
        </div>

        <Separator />

        {loading ? (
          <div className="flex min-h-[160px] items-center justify-center rounded-md border">
            <p className="text-xs text-muted-foreground">
              Loading relations...
            </p>
          </div>
        ) : config.relations.length === 0 ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center rounded-md border border-dashed text-center">
            <GitBranch className="mb-2 h-5 w-5 text-muted-foreground" />
            <p className="text-sm font-medium">No relations configured</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Connect this entity with another entity.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 h-8"
              onClick={handleAdd}
              disabled={loadingEntities}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Relation
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {config.relations.map((relation) => {
              const sourceId = relationSourceMap.get(relation.id);
              const source = entities.find(
                (entity) => Number(entity.entity_id) === sourceId,
              );

              return (
                <RelationCard
                  key={relation.id}
                  relation={relation}
                  sourceEntityName={source?.entity_name ?? "-"}
                  onEdit={() => handleEdit(relation)}
                  onDelete={() => handleDelete(relation.id)}
                  onToggle={() => handleToggle(relation.id)}
                />
              );
            })}
          </div>
        )}
      </div>

      <RelationDialog
        key={editingRelation?.id ?? `new-${dialogKey}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        relation={editingRelation}
        entities={entities}
        loadingEntities={loadingEntities}
        onSave={handleSaveRelation}
      />
    </>
  );
}

type RelationCardProps = {
  relation: RelationConfig;
  sourceEntityName: string;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
};

function RelationCard({
  relation,
  sourceEntityName,
  onEdit,
  onDelete,
  // onToggle,
}: RelationCardProps) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <GitBranch className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-medium">
                {relation.name}
              </span>
              <Badge
                variant={relation.enabled ? "default" : "destructive"}
                className="h-5 shrink-0 px-1.5 text-[10px]"
              >
                {relation.enabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Relation actions</span>
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              {/* <DropdownMenuItem onClick={onToggle}>
                {relation.enabled ? "Disable" : "Enable"}
              </DropdownMenuItem> */}
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-2 flex items-center gap-2 text-xs">
          <Badge variant="outline" className="font-normal">
            {sourceEntityName}
          </Badge>
          <span className="text-muted-foreground">→</span>
          <Badge variant="outline" className="font-normal">
            {relation.relatedEntity}
          </Badge>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
          <span>
            Join:{" "}
            <span className="font-medium text-foreground">
              {relation.joinType} JOIN
            </span>
          </span>
          <span>
            Conditions:{" "}
            <span className="font-medium text-foreground">
              {relation.conditions.length}
            </span>
          </span>
        </div>

        <div className="mt-3 overflow-hidden rounded-md border">
          <div className="grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] gap-2 bg-muted/40 px-3 py-1.5">
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Source
            </span>
            <span />
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Target
            </span>
          </div>

          <div className="divide-y">
            {relation.conditions.map(
              (condition) => (
                console.log(condition),
                (
                  <div
                    key={condition.id}
                    className="grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] items-center gap-2 px-3 py-2"
                  >
                    <code className="truncate text-xs">
                      {condition.sourceField}
                    </code>
                    <span className="text-center text-xs font-medium text-muted-foreground">
                      {condition.operator}
                    </span>
                    <code className="truncate text-xs">
                      {condition.targetField}
                    </code>
                  </div>
                )
              ),
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

type RelationDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  relation: RelationEditorValue | null;
  entities: Entity[];
  loadingEntities: boolean;
  onSave: (relation: RelationEditorValue) => void;
};

function RelationDialog({
  open,
  onOpenChange,
  relation,
  entities,
  loadingEntities,
  onSave,
}: RelationDialogProps) {
  const [name, setName] = useState(relation?.name ?? "");
  const [sourceEntityId, setSourceEntityId] = useState(
    relation?.sourceEntityId ?? 0,
  );
  const [relatedEntity, setRelatedEntity] = useState(
    relation?.relatedEntity ?? "",
  );
  const [joinType, setJoinType] = useState<RelationJoinType>(
    relation?.joinType ?? "LEFT",
  );
  const [conditions, setConditions] = useState<RelationCondition[]>(
    relation?.conditions.map((condition) => ({ ...condition })) ?? [],
  );

  const [sourceEntityError, setSourceEntityError] = useState("");
  const [relatedEntityError, setRelatedEntityError] = useState("");
  const [sourceFields, setSourceFields] = useState<EntityField[]>([]);
  const [targetFields, setTargetFields] = useState<EntityField[]>([]);
  const [loadingSourceFields, setLoadingSourceFields] = useState(false);
  const [loadingTargetFields, setLoadingTargetFields] = useState(false);

  const selectedSourceEntity = entities.find(
    (entity) => Number(entity.entity_id) === sourceEntityId,
  );
  const selectedTargetEntity = entities.find(
    (entity) => entity.entity_name === relatedEntity,
  );

  useEffect(() => {
    if (!selectedSourceEntity) {
      setSourceFields([]);
      return;
    }

    const load = async () => {
      try {
        setLoadingSourceFields(true);
        setSourceFields(
          await entityService.getFields(Number(selectedSourceEntity.entity_id)),
        );
      } catch (error) {
        console.error("Failed to load source fields:", error);
        setSourceFields([]);
      } finally {
        setLoadingSourceFields(false);
      }
    };

    load();
  }, [selectedSourceEntity]);

  useEffect(() => {
    if (!selectedTargetEntity) {
      setTargetFields([]);
      return;
    }

    const load = async () => {
      try {
        setLoadingTargetFields(true);
        setTargetFields(
          await entityService.getFields(Number(selectedTargetEntity.entity_id)),
        );
      } catch (error) {
        console.error("Failed to load target fields:", error);
        setTargetFields([]);
      } finally {
        setLoadingTargetFields(false);
      }
    };

    load();
  }, [selectedTargetEntity]);

  const addCondition = () =>
    setConditions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sourceField: "",
        targetField: "",
        operator: "=",
      },
    ]);

  const updateCondition = (
    id: string,
    key: keyof RelationCondition,
    value: string,
  ) =>
    setConditions((prev) =>
      prev.map((condition) =>
        condition.id === id ? { ...condition, [key]: value } : condition,
      ),
    );

  const removeCondition = (id: string) =>
    setConditions((prev) => prev.filter((condition) => condition.id !== id));

  const handleSourceEntityChange = (value: string) => {
    const id = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
      setSourceEntityError("Invalid source entity.");
      return;
    }

    if (id === Number(selectedTargetEntity?.entity_id)) {
      setSourceEntityError(
        "Source entity and related entity cannot be the same.",
      );
      return;
    }

    setSourceEntityError("");
    setSourceEntityId(id);
    setConditions([]);
  };

  const handleRelatedEntityChange = (value: string) => {
    const target = entities.find((entity) => entity.entity_name === value);

    if (!target) {
      setRelatedEntityError("Related entity not found.");
      return;
    }

    if (Number(target.entity_id) === sourceEntityId) {
      setRelatedEntityError(
        "Source entity and related entity cannot be the same.",
      );
      return;
    }

    setRelatedEntityError("");
    setRelatedEntity(value);
    setConditions([]);
  };

  const handleSave = () => {
    const source = entities.find(
      (entity) => Number(entity.entity_id) === sourceEntityId,
    );

    const invalid =
      !name.trim() ||
      !sourceEntityId ||
      !relatedEntity ||
      !conditions.length ||
      conditions.some(
        (condition) => !condition.sourceField || !condition.targetField,
      ) ||
      !source ||
      !selectedTargetEntity ||
      sourceEntityId === Number(selectedTargetEntity?.entity_id);

    if (invalid) return;

    onSave({
      id: relation?.id ?? crypto.randomUUID(),
      name: name.trim(),
      sourceEntityId,
      relatedEntity,
      joinType,
      enabled: relation?.enabled ?? true,
      conditions,
    });
  };

  const canSave =
    Boolean(name.trim()) &&
    Boolean(sourceEntityId) &&
    Boolean(relatedEntity) &&
    !sourceEntityError &&
    !relatedEntityError &&
    Boolean(selectedSourceEntity) &&
    Boolean(selectedTargetEntity) &&
    sourceEntityId !== Number(selectedTargetEntity?.entity_id) &&
    conditions.length > 0 &&
    conditions.every(
      (condition) =>
        Boolean(condition.sourceField) && Boolean(condition.targetField),
    );

  const sourceOptions = entities
    .filter(
      (entity) =>
        Number(entity.entity_id) !== Number(selectedTargetEntity?.entity_id),
    )
    .map((entity) => ({
      value: String(entity.entity_id),
      label: entity.entity_name,
    }));

  const targetOptions = entities
    .filter((entity) => Number(entity.entity_id) !== sourceEntityId)
    .map((entity) => ({
      value: entity.entity_name,
      label: entity.entity_name,
    }));

  const joinOptions = [
    { value: "LEFT", label: "LEFT JOIN" },
    { value: "INNER", label: "INNER JOIN" },
    { value: "RIGHT", label: "RIGHT JOIN" },
    { value: "FULL OUTER", label: "FULL OUTER JOIN" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader className="space-y-2">
          <DialogTitle>
            {relation ? "Edit Relation" : "Add Relation"}
          </DialogTitle>
          <DialogDescription>
            Configure the relationship between two entities.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <label htmlFor="relation-name" className="text-sm font-medium">
              Relation Name
            </label>
            <Input
              id="relation-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Department"
              className="h-9"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Source Entity</label>
              <SearchableSelect
                value={sourceEntityId ? String(sourceEntityId) : ""}
                onValueChange={handleSourceEntityChange}
                options={sourceOptions}
                placeholder="Select source entity"
                searchPlaceholder="Search source entity..."
                emptyText="No source entity found."
                loading={loadingEntities}
                error={Boolean(sourceEntityError)}
              />
              <div className="min-h-5">
                {sourceEntityError && (
                  <div className="flex items-start gap-1.5 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{sourceEntityError}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Related Entity</label>
              <SearchableSelect
                value={relatedEntity}
                onValueChange={handleRelatedEntityChange}
                options={targetOptions}
                placeholder="Select entity"
                searchPlaceholder="Search entity..."
                emptyText="No entity found."
                loading={loadingEntities}
                error={Boolean(relatedEntityError)}
              />
              <div className="min-h-5">
                {relatedEntityError && (
                  <div className="flex items-start gap-1.5 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{relatedEntityError}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Join Type</label>
            <SearchableSelect
              value={joinType}
              onValueChange={(value) => setJoinType(value as RelationJoinType)}
              options={joinOptions}
              placeholder="Select join type"
              searchPlaceholder="Search join type..."
              emptyText="No join type found."
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Join Conditions</p>
                <p className="text-xs text-muted-foreground">
                  Match fields from the source entity with fields from the
                  related entity.
                </p>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={addCondition}
                disabled={!selectedSourceEntity || !selectedTargetEntity}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Condition
              </Button>
            </div>

            {!conditions.length ? (
              <div className="rounded-md border border-dashed px-6 py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {!selectedSourceEntity || !selectedTargetEntity
                    ? "Select source and related entity to add join conditions."
                    : "No join conditions added."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {conditions.map((condition, index) => (
                  <div key={condition.id} className="rounded-md border p-4">
                    <div className="mb-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-muted text-xs font-medium">
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium">
                          Condition {index + 1}
                        </span>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-muted-foreground hover:text-destructive"
                        onClick={() => removeCondition(condition.id)}
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_72px_minmax(0,1fr)] sm:items-end">
                      <div className="min-w-0 space-y-2">
                        <label className="text-xs font-medium">
                          Source Field
                        </label>
                        <SearchableSelect
                          value={condition.sourceField}
                          onValueChange={(value) =>
                            updateCondition(condition.id, "sourceField", value)
                          }
                          options={sourceFields.map((field) => ({
                            value: field.field_name,
                            label: field.field_label,
                          }))}
                          placeholder="Select field"
                          searchPlaceholder="Search source field..."
                          emptyText="No source field found."
                          loading={loadingSourceFields}
                          disabled={
                            !selectedSourceEntity || loadingSourceFields
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-medium">Operator</label>
                        <SearchableSelect
                          value={condition.operator}
                          onValueChange={(value) =>
                            updateCondition(condition.id, "operator", value)
                          }
                          options={[{ value: "=", label: "=" }]}
                          placeholder="Select"
                          searchPlaceholder="Search operator..."
                          emptyText="No operator found."
                        />
                      </div>

                      <div className="min-w-0 space-y-2">
                        <label className="text-xs font-medium">
                          Target Field
                        </label>
                        <SearchableSelect
                          value={condition.targetField}
                          onValueChange={(value) =>
                            updateCondition(condition.id, "targetField", value)
                          }
                          options={targetFields.map((field) => ({
                            value: field.field_name,
                            label: field.field_label,
                          }))}
                          placeholder="Select field"
                          searchPlaceholder="Search target field..."
                          emptyText="No target field found."
                          loading={loadingTargetFields}
                          disabled={
                            !selectedTargetEntity || loadingTargetFields
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={!canSave} onClick={handleSave}>
            {relation ? "Save Changes" : "Add Relation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
