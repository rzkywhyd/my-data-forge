// import { useEffect, useState } from "react";

// import DynamicTable from "@/features/dynamic-table/components/DynamicTable";
// import { entityService } from "@/services/entities";
// import { Skeleton } from "@/components/ui/skeleton";

// export default function PersonalPage() {
//   const ENTITY_NAME = "personals";

//   const [entityId, setEntityId] = useState<number | null>(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const loadEntity = async () => {
//       try {
//         const entity = await entityService.getEntityID(ENTITY_NAME);

//         if (!entity) {
//           console.error(`Entity "${ENTITY_NAME}" not found`);
//           return;
//         }

//         setEntityId(Number(entity.entity_id));
//       } catch (error) {
//         console.error("Failed to load entity:", error);
//       } finally {
//         setLoading(false);
//       }
//     };

//     void loadEntity();
//   }, []);

//   // Hanya loading untuk proses mencari entityId
//   if (loading) {
//     return (
//       <div className="p-4">
//         <Skeleton className="h-[600px] w-full rounded-lg" />
//       </div>
//     );
//   }

//   // Entity tidak ditemukan
//   if (!entityId) {
//     return (
//       <div className="p-4 text-red-500">Entity "{ENTITY_NAME}" not found.</div>
//     );
//   }

//   return (
//     <div className="p-4 space-y-4">
//       <DynamicTable entityId={entityId} />
//     </div>
//   );
// }

import { useEffect, useState } from "react";

import DynamicTable from "@/features/dynamic-table/components/DynamicTable";

import { entityService } from "@/services/entities";

import { Skeleton } from "@/components/ui/skeleton";

export default function PersonalPage() {
  const ENTITY_NAME = "personals";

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

  // ============================================================
  // LOADING ENTITY
  // ============================================================

  if (loading) {
    return (
      <div className="p-4">
        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    );
  }

  // ============================================================
  // ENTITY NOT FOUND
  // ============================================================

  if (!entityId) {
    return (
      <div className="p-4 text-red-500">Entity "{ENTITY_NAME}" not found.</div>
    );
  }

  // ============================================================
  // PAGE
  // ============================================================

  return (
    <div className="relative h-full w-full p-4">
      {/* ========================================================
          LOADING OVERLAY
          ======================================================== */}

      {!tableReady && (
        <div className="absolute inset-0 z-50 p-4">
          <Skeleton className="h-[600px] w-full rounded-lg" />
        </div>
      )}

      {/* ========================================================
          PAGE CONTENT

          Tetap dirender agar DynamicTable bisa melakukan
          initialization, tetapi tidak terlihat sampai ready.
          ======================================================== */}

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
