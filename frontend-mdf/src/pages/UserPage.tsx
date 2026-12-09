import { useEffect, useState } from "react";
import DynamicTable from "@/features/dynamic-table/components/DynamicTable";
import { entityService } from "@/services/entities";
import { Skeleton } from "@/components/ui/skeleton";

export default function UserPage() {
  const ENTITY_NAME = "users";
  const [entityId, setEntityId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(false);

  useEffect(() => {
    const loadEntity = async () => {
      try {
        const entity = await entityService.getEntityID(ENTITY_NAME);
        if (!entity) {
          console.error(`Entity "${ENTITY_NAME}" not found`);
          return;
        }
        setEntityId(Number(entity.entity_id));
      } catch (error) {
        console.error("Failed to load entity:", error);
      } finally {
        setLoading(false);
      }
    };
    void loadEntity();
  }, []);

  if (loading) {
    return (
      <div className="p-4">
        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    );
  }

  if (!entityId) {
    return (
      <div className="p-4 text-red-500">Entity "{ENTITY_NAME}" not found.</div>
    );
  }

  return (
    <div className="relative h-full w-full p-4">
      {!tableReady && (
        <div className="absolute inset-0 z-50 p-4">
          <Skeleton className="h-[600px] w-full rounded-lg" />
        </div>
      )}

      <div
        className={
          tableReady
            ? "h-full w-full"
            : "pointer-events-none invisible h-full w-full"
        }
      >
        <DynamicTable
          entityId={entityId}
          onReady={() => {
            setTableReady(true);
          }}
        />
      </div>
    </div>
  );
}
