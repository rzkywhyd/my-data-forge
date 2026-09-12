import { useState } from "react";

import GeneralTab from "./GeneralTab";
import FiltersTab from "./FiltersTab";
import ColumnsTab from "./ColumnsTab";
import RelationsTab from "./RelationsTab";

import type { TableSetting } from "../types/table-setting.types";

type TabKey = "general" | "filters" | "columns" | "relations";

type Props = {
  config: TableSetting;
  setConfig: React.Dispatch<React.SetStateAction<TableSetting>>;
  entityId?: number;
};

const tabs: { id: TabKey; label: string }[] = [
  { id: "columns", label: "Columns" },
  { id: "filters", label: "Filters" },
  { id: "general", label: "General" },
  { id: "relations", label: "Relations" },
];

export default function FancyTabs({ config, setConfig }: Props) {
  const [active, setActive] = useState<TabKey>("columns");

  return (
    <div className="relative min-h-full">
      {/* TAB HEADER */}
      <div className="sticky top-0 z-30 flex gap-1 border-b bg-gray-50 p-1 shadow-sm">
        {tabs.map((tab) => {
          const isActive = active === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActive(tab.id)}
              className={`
                relative rounded-lg px-4 py-2 text-sm font-medium
                transition-all
                ${
                  isActive
                    ? "bg-white text-blue-600 shadow"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                }
              `}
            >
              {tab.label}

              {isActive && (
                <span className="absolute -bottom-[2px] left-3 right-3 h-0.5 rounded-full bg-blue-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      <div className="p-5">
        {active === "general" && (
          <GeneralTab config={config} setConfig={setConfig} />
        )}

        {active === "filters" && (
          <FiltersTab config={config} setConfig={setConfig} />
        )}

        {active === "columns" && (
          <ColumnsTab config={config} setConfig={setConfig} />
        )}

        {active === "relations" && (
          <RelationsTab config={config} setConfig={setConfig} />
        )}
      </div>
    </div>
  );
}
