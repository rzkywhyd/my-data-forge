// import {
//   Tooltip,
//   TooltipContent,
//   TooltipProvider,
//   TooltipTrigger,
// } from "@/components/ui/tooltip";

// import {
//   DndContext,
//   DragOverlay,
//   closestCenter,
//   PointerSensor,
//   useSensor,
//   useSensors,
// } from "@dnd-kit/core";

// import {
//   SortableContext,
//   useSortable,
//   verticalListSortingStrategy,
// } from "@dnd-kit/sortable";

// import { CSS } from "@dnd-kit/utilities";

// import { Search, GripVertical, Settings2, Loader2 } from "lucide-react";

// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Checkbox } from "@/components/ui/checkbox";

// import {
//   useColumnVisibilityPanel,
//   type ColumnItem,
//   type UserColumnSetting,
// } from "../hooks/useColumnVisibilityPanel";

// // =====================================================
// // TYPES
// // =====================================================

// type Props = {
//   columns: ColumnItem[];
//   defaultColumns: ColumnItem[];
//   onChange?: (columns: ColumnItem[]) => void;
//   onSave?: (settings: UserColumnSetting[]) => void;
//   onCancel?: () => void;
//   saving?: boolean;
// };

// // =====================================================
// // SORTABLE COLUMN ROW
// // =====================================================

// function SortableColumnRow({
//   column,
//   onToggle,
// }: {
//   column: ColumnItem;
//   onToggle: (field: string, checked: boolean) => void;
// }) {
//   const {
//     attributes,
//     listeners,
//     setNodeRef,
//     transform,
//     transition,
//     isDragging,
//   } = useSortable({
//     id: column.field,
//   });

//   const style: React.CSSProperties = {
//     transform: CSS.Transform.toString(transform),
//     transition,
//     zIndex: isDragging ? 50 : undefined,
//   };

//   return (
//     <div
//       ref={setNodeRef}
//       style={style}
//       className={`
//         group
//         flex
//         items-center
//         gap-1
//         rounded-md
//         px-2
//         py-0.5
//         transition-colors
//         ${
//           isDragging
//             ? "opacity-30"
//             : column.visible
//               ? "bg-white hover:bg-slate-100"
//               : "bg-slate-50"
//         }
//       `}
//     >
//       {/* DRAG HANDLE */}

//       <button
//         type="button"
//         {...attributes}
//         {...listeners}
//         className={`
//           flex
//           h-6
//           w-5
//           shrink-0
//           touch-none
//           cursor-grab
//           items-center
//           justify-center
//           active:cursor-grabbing
//           ${
//             column.visible
//               ? "text-slate-400 hover:text-slate-700"
//               : "text-slate-300 hover:text-slate-500"
//           }
//         `}
//         aria-label={`Move ${column.label}`}
//       >
//         <GripVertical className="h-4 w-4" />
//       </button>

//       {/* CHECKBOX */}

//       <Checkbox
//         checked={column.visible}
//         onCheckedChange={(checked) => onToggle(column.field, checked === true)}
//       />

//       {/* COLUMN NAME */}

//       <span
//         className={`
//           min-w-0
//           flex-1
//           break-words
//           whitespace-normal
//           text-xs
//           ${column.visible ? "text-slate-700" : "text-slate-400"}
//         `}
//       >
//         {column.label}
//       </span>

//       {/* SETTINGS */}

//       <Tooltip>
//         <TooltipTrigger asChild>
//           <Button
//             type="button"
//             variant="ghost"
//             size="icon"
//             className="
//               h-7
//               w-7
//               shrink-0
//               opacity-0
//               transition-opacity
//               group-hover:opacity-100
//             "
//           >
//             <Settings2 className="h-3.5 w-3.5" />
//           </Button>
//         </TooltipTrigger>

//         <TooltipContent>
//           <p>{`Settings for ${column.label}`}</p>
//         </TooltipContent>
//       </Tooltip>
//     </div>
//   );
// }

// // =====================================================
// // DRAG OVERLAY
// // =====================================================

// function DragColumnOverlay({ column }: { column: ColumnItem }) {
//   return (
//     <div
//       className="
//         flex
//         w-[304px]
//         items-center
//         gap-1
//         rounded-md
//         border
//         border-slate-200
//         bg-white
//         px-2
//         py-0.5
//         shadow-xl
//       "
//     >
//       <div
//         className="
//           flex
//           h-6
//           w-5
//           shrink-0
//           items-center
//           justify-center
//           text-slate-400
//         "
//       >
//         <GripVertical className="h-4 w-4" />
//       </div>

//       <Checkbox checked={column.visible} disabled />

//       <span
//         className={`
//           min-w-0
//           flex-1
//           truncate
//           text-xs
//           ${column.visible ? "text-slate-700" : "text-slate-400"}
//         `}
//       >
//         {column.label}
//       </span>

//       <Button
//         type="button"
//         variant="ghost"
//         size="icon"
//         disabled
//         className="h-7 w-7 shrink-0"
//       >
//         <Settings2 className="h-3.5 w-3.5" />
//       </Button>
//     </div>
//   );
// }

// // =====================================================
// // MAIN COMPONENT
// // =====================================================

// export default function ColumnVisibilityPanel({
//   columns: initialColumns,
//   defaultColumns,
//   onChange,
//   onSave,
//   onCancel,
//   saving = false,
// }: Props) {
//   const {
//     columns,
//     search,
//     setSearch,

//     confirmAction,

//     activeColumn,
//     filteredColumns,

//     visibleCount,

//     toggleColumn,

//     handleDragStart,
//     handleDragEnd,
//     handleDragCancel,

//     requestSelectAll,
//     requestReset,

//     handleConfirmAction,
//     handleCancelConfirm,

//     handleCancel,
//     handleSave,
//   } = useColumnVisibilityPanel({
//     columns: initialColumns,
//     defaultColumns,
//     onChange,
//     onSave,
//     onCancel,
//   });

//   // ===================================================
//   // DND SENSOR
//   // ===================================================

//   const sensors = useSensors(
//     useSensor(PointerSensor, {
//       activationConstraint: {
//         distance: 5,
//       },
//     }),
//   );

//   // ===================================================
//   // RENDER
//   // ===================================================

//   return (
//     <TooltipProvider>
//       <div
//         className="
//           relative
//           w-80
//           overflow-hidden
//           rounded-lg
//           border-3
//           border-slate-300
//           bg-white
//           shadow-xl
//         "
//       >
//         {/* =================================================
//             NORMAL PANEL
//         ================================================= */}

//         <div className={confirmAction ? "pointer-events-none opacity-40" : ""}>
//           {/* =================================================
//               HEADER
//           ================================================= */}

//           <div className="border-b px-4 py-3">
//             <div className="mb-3 flex items-center justify-between">
//               <h3 className="text-sm font-semibold text-slate-800">
//                 Column Settings
//               </h3>

//               <span className="text-xs text-muted-foreground">
//                 {visibleCount}/{columns.length}
//               </span>
//             </div>

//             {/* SEARCH */}

//             <div className="relative">
//               <Search
//                 className="
//                   absolute
//                   left-2.5
//                   top-2.5
//                   h-4
//                   w-4
//                   text-muted-foreground
//                 "
//               />

//               <Input
//                 value={search}
//                 onChange={(event) => setSearch(event.target.value)}
//                 placeholder="Search columns..."
//                 className="
//                   h-8
//                   pl-8
//                   text-xs
//                 "
//               />
//             </div>
//           </div>

//           {/* =================================================
//               COLUMN LIST
//           ================================================= */}

//           <div
//             className="
//               max-h-[420px]
//               overflow-y-auto
//               p-2
//             "
//           >
//             <DndContext
//               sensors={sensors}
//               collisionDetection={closestCenter}
//               onDragStart={handleDragStart}
//               onDragCancel={handleDragCancel}
//               onDragEnd={handleDragEnd}
//             >
//               <SortableContext
//                 items={filteredColumns.map((column) => column.field)}
//                 strategy={verticalListSortingStrategy}
//               >
//                 {filteredColumns.map((column) => (
//                   <SortableColumnRow
//                     key={column.field}
//                     column={column}
//                     onToggle={toggleColumn}
//                   />
//                 ))}
//               </SortableContext>

//               {filteredColumns.length === 0 && (
//                 <div
//                   className="
//                     py-10
//                     text-center
//                     text-xs
//                     text-muted-foreground
//                   "
//                 >
//                   No columns found
//                 </div>
//               )}

//               <DragOverlay>
//                 {activeColumn ? (
//                   <DragColumnOverlay column={activeColumn} />
//                 ) : null}
//               </DragOverlay>
//             </DndContext>
//           </div>

//           {/* =================================================
//               FOOTER
//           ================================================= */}

//           <div className="border-t px-3 py-3">
//             {/* SELECT / RESET */}

//             <div className="mb-3 flex items-center justify-between">
//               <Button
//                 type="button"
//                 variant="ghost"
//                 size="sm"
//                 className="h-7 text-xs"
//                 onClick={requestSelectAll}
//               >
//                 Select All
//               </Button>

//               <Button
//                 type="button"
//                 variant="ghost"
//                 size="sm"
//                 className="h-7 text-xs"
//                 onClick={requestReset}
//               >
//                 Reset
//               </Button>
//             </div>

//             {/* CANCEL / SAVE */}

//             <div className="flex gap-2">
//               <Button
//                 type="button"
//                 variant="outline"
//                 className="flex-1"
//                 onClick={handleCancel}
//               >
//                 Cancel
//               </Button>

//               <Button
//                 type="button"
//                 className="flex-1"
//                 onClick={handleSave}
//                 disabled={saving}
//               >
//                 {saving ? (
//                   <>
//                     <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                     Saving...
//                   </>
//                 ) : (
//                   "Save"
//                 )}
//               </Button>
//             </div>
//           </div>
//         </div>

//         {/* =================================================
//             INLINE CONFIRMATION
//         ================================================= */}

//         {confirmAction !== null && (
//           <div
//             className="
//               absolute
//               inset-0
//               z-50
//               flex
//               items-center
//               justify-center
//               bg-white/95
//               p-4
//             "
//           >
//             <div
//               className="
//                 w-full
//                 rounded-lg
//                 border
//                 border-slate-200
//                 bg-white
//                 p-4
//                 shadow-lg
//               "
//             >
//               {/* TITLE */}

//               <div className="mb-2">
//                 <h4 className="text-sm font-semibold text-slate-800">
//                   {confirmAction === "selectAll"
//                     ? "Select All Columns?"
//                     : "Reset Columns?"}
//                 </h4>
//               </div>

//               {/* DESCRIPTION */}

//               <p className="mb-4 text-xs leading-5 text-slate-500">
//                 {confirmAction === "selectAll"
//                   ? "Are you sure you want to make all columns visible?"
//                   : "Are you sure you want to reset the columns to their original settings?"}
//               </p>

//               {/* BUTTONS */}

//               <div className="flex justify-end gap-2">
//                 <Button
//                   type="button"
//                   variant="outline"
//                   size="sm"
//                   className="h-8 text-xs"
//                   onClick={handleCancelConfirm}
//                 >
//                   Cancel
//                 </Button>

//                 <Button
//                   type="button"
//                   size="sm"
//                   className="h-8 text-xs"
//                   onClick={handleConfirmAction}
//                 >
//                   Confirm
//                 </Button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </TooltipProvider>
//   );
// }

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import { Search, GripVertical, Settings2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

import {
  useColumnVisibilityPanel,
  type ColumnItem,
  type UserColumnSetting,
} from "../hooks/useColumnVisibilityPanel";

// =====================================================
// TYPES
// =====================================================

type Props = {
  columns: ColumnItem[];
  defaultColumns: ColumnItem[];
  onChange?: (columns: ColumnItem[]) => void;
  onSave?: (settings: UserColumnSetting[]) => void;
  onCancel?: () => void;
  saving?: boolean;
};

// =====================================================
// SORTABLE COLUMN ROW
// =====================================================

function SortableColumnRow({
  column,
  onToggle,
}: {
  column: ColumnItem;
  onToggle: (fieldKey: string, checked: boolean) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.field_key,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  const isComputed = column.field.startsWith("computed:");

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        group
        flex
        items-center
        gap-1
        rounded-md
        px-2
        py-0.5
        transition-colors
        ${
          isDragging
            ? "opacity-30"
            : column.visible
              ? "bg-white hover:bg-slate-100"
              : "bg-slate-50"
        }
      `}
    >
      {/* DRAG HANDLE */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className={`
          flex
          h-6
          w-5
          shrink-0
          touch-none
          cursor-grab
          items-center
          justify-center
          active:cursor-grabbing
          ${
            column.visible
              ? "text-slate-400 hover:text-slate-700"
              : "text-slate-300 hover:text-slate-500"
          }
        `}
        aria-label={`Move ${column.label}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* CHECKBOX */}
      <Checkbox
        checked={column.visible}
        onCheckedChange={(checked) =>
          onToggle(column.field_key, checked === true)
        }
      />

      {/* COLUMN NAME */}
      <span
        className={`
          min-w-0
          flex-1
          break-words
          whitespace-normal
          text-xs
          ${column.visible ? "text-slate-700" : "text-slate-400"}
        `}
      >
        {column.label}

        {isComputed && (
          <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-medium text-indigo-600">
            Computed
          </span>
        )}
      </span>

      {/* SETTINGS */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="
              h-7
              w-7
              shrink-0
              cursor-pointer
              opacity-0
              transition-opacity
              group-hover:opacity-100
            "
          >
            <Settings2 className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>

        <TooltipContent>
          <p>{`Settings for ${column.label}`}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

// =====================================================
// DRAG OVERLAY
// =====================================================

function DragColumnOverlay({ column }: { column: ColumnItem }) {
  const isComputed = column.field.startsWith("computed:");

  return (
    <div
      className="
        flex
        w-[304px]
        items-center
        gap-1
        rounded-md
        border
        border-slate-200
        bg-white
        px-2
        py-0.5
        shadow-xl
      "
    >
      <div
        className="
          flex
          h-6
          w-5
          shrink-0
          items-center
          justify-center
          text-slate-400
        "
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <Checkbox checked={column.visible} disabled />

      <span
        className={`
          min-w-0
          flex-1
          truncate
          text-xs
          ${column.visible ? "text-slate-700" : "text-slate-400"}
        `}
      >
        {column.label}

        {isComputed && (
          <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-medium text-indigo-600">
            Computed
          </span>
        )}
      </span>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled
        className="h-7 w-7 shrink-0"
      >
        <Settings2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ColumnVisibilityPanel({
  columns: initialColumns,
  defaultColumns,
  onChange,
  onSave,
  onCancel,
  saving = false,
}: Props) {
  const {
    columns,
    search,
    setSearch,
    confirmAction,
    activeColumn,
    filteredColumns,
    visibleCount,
    toggleColumn,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    requestSelectAll,
    requestReset,
    handleConfirmAction,
    handleCancelConfirm,
    handleCancel,
    handleSave,
  } = useColumnVisibilityPanel({
    columns: initialColumns,
    defaultColumns,
    onChange,
    onSave,
    onCancel,
  });

  // ===================================================
  // DND SENSOR
  // ===================================================

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  );

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <TooltipProvider>
      <div
        className="
          relative
          w-80
          overflow-hidden
          rounded-lg
          border-3
          border-slate-300
          bg-white
          shadow-xl
        "
      >
        {/* =================================================
            NORMAL PANEL
        ================================================= */}

        <div className={confirmAction ? "pointer-events-none opacity-40" : ""}>
          {/* =================================================
              HEADER
          ================================================= */}

          <div className="border-b px-4 py-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                Column Settings
              </h3>

              <span className="text-xs text-muted-foreground">
                {visibleCount}/{columns.length}
              </span>
            </div>

            {/* SEARCH */}

            <div className="relative">
              <Search
                className="
                  absolute
                  left-2.5
                  top-2.5
                  h-4
                  w-4
                  text-muted-foreground
                "
              />

              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search columns..."
                className="
                  h-8
                  pl-8
                  text-xs
                "
              />
            </div>
          </div>

          {/* =================================================
              COLUMN LIST
          ================================================= */}

          <div
            className="
              max-h-[420px]
              overflow-y-auto
              p-2
            "
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragCancel={handleDragCancel}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={filteredColumns.map((column) => column.field_key)}
                strategy={verticalListSortingStrategy}
              >
                {filteredColumns.map((column) => (
                  <SortableColumnRow
                    key={column.field_key}
                    column={column}
                    onToggle={toggleColumn}
                  />
                ))}
              </SortableContext>

              {filteredColumns.length === 0 && (
                <div
                  className="
                    py-10
                    text-center
                    text-xs
                    text-muted-foreground
                  "
                >
                  No columns found
                </div>
              )}

              <DragOverlay>
                {activeColumn ? (
                  <DragColumnOverlay column={activeColumn} />
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="border-t px-3 py-3">
            {/* SELECT / RESET */}

            <div className="mb-3 flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 cursor-pointer text-xs"
                onClick={requestSelectAll}
              >
                Select All
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 cursor-pointer text-xs"
                onClick={requestReset}
              >
                Reset
              </Button>
            </div>

            {/* CANCEL / SAVE */}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 cursor-pointer"
                onClick={handleCancel}
              >
                Cancel
              </Button>

              <Button
                type="button"
                className="flex-1 cursor-pointer"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* =================================================
            INLINE CONFIRMATION
        ================================================= */}

        {confirmAction !== null && (
          <div
            className="
              absolute
              inset-0
              z-50
              flex
              items-center
              justify-center
              bg-white/95
              p-4
            "
          >
            <div
              className="
                w-full
                rounded-lg
                border
                border-slate-200
                bg-white
                p-4
                shadow-lg
              "
            >
              {/* TITLE */}

              <div className="mb-2">
                <h4 className="text-sm font-semibold text-slate-800">
                  {confirmAction === "selectAll"
                    ? "Select All Columns?"
                    : "Reset Columns?"}
                </h4>
              </div>

              {/* DESCRIPTION */}

              <p className="mb-4 text-xs leading-5 text-slate-500">
                {confirmAction === "selectAll"
                  ? "Are you sure you want to make all columns visible?"
                  : "Are you sure you want to reset the columns to their original settings?"}
              </p>

              {/* BUTTONS */}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 cursor-pointer text-xs"
                  onClick={handleCancelConfirm}
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  size="sm"
                  className="h-8 cursor-pointer text-xs"
                  onClick={handleConfirmAction}
                >
                  Confirm
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
