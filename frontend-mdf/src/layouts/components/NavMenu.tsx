import React from "react";

import type { MenuTree } from "./NavBar";

import { ChevronRightIcon } from "@heroicons/react/24/outline";

type Props = {
  tree: MenuTree[];
  openMenu: number | null;
  setOpenMenu: (id: number | null) => void;
  menuRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
  isActive: (href: string) => boolean;
  isParentActive: (item: MenuTree) => boolean;
  isSystem?: boolean;
};

export default function NavMenu({
  tree,
  openMenu,
  setOpenMenu,
  menuRefs,
  isActive,
  isParentActive,
}: Props) {
  const [openChild, setOpenChild] = React.useState<number | null>(null);

  return (
    <div className="hidden space-x-2 sm:ml-6 sm:flex">
      {tree.map((item) =>
        item.children.length > 0 ? (
          // DROPDOWN LEVEL 1
          <div
            key={item.menu_id}
            ref={(el) => {
              menuRefs.current[item.menu_id] = el;
            }}
            className="relative"
          >
            <button
              onClick={() =>
                setOpenMenu(openMenu === item.menu_id ? null : item.menu_id)
              }
              className={`flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                isParentActive(item)
                  ? "bg-primary-foreground/20 text-primary-foreground shadow-md"
                  : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              }`}
            >
              {item.menu_name}

              <svg
                className={`h-4 w-4 transition-transform duration-200 ${
                  openMenu === item.menu_id ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {openMenu === item.menu_id && (
              <div
                className="
                  absolute left-0 z-[9999] mt-3 w-60
                  overflow-hidden rounded-xl
                  bg-background/95
                  shadow-2xl
                  ring-1 ring-border
                  backdrop-blur-xl
                  animate-in fade-in
                  slide-in-from-top-2
                  duration-200

                  before:absolute
                  before:-top-2
                  before:left-6
                  before:block
                  before:h-0
                  before:w-0
                  before:border-l-4
                  before:border-r-4
                  before:border-b-4
                  before:border-l-transparent
                  before:border-r-transparent
                  before:border-b-background/95
                  before:content-['']
                "
              >
                {/* ITEMS LEVEL 2 */}
                <div className="space-y-1 p-1">
                  {item.children.map((child) =>
                    child.children.length > 0 ? (
                      // LEVEL 2 WITH CHILDREN
                      <div key={child.menu_id}>
                        {/* HEADER TOGGLE */}
                        <button
                          onClick={(e) => {
                            e.preventDefault();

                            setOpenChild(
                              openChild === child.menu_id
                                ? null
                                : child.menu_id,
                            );
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                            isParentActive(child)
                              ? "bg-accent text-accent-foreground"
                              : "text-foreground hover:bg-accent hover:text-accent-foreground"
                          }`}
                        >
                          <span>{child.menu_name}</span>

                          <ChevronRightIcon
                            className={`h-4 w-4 transition-transform duration-200 ${
                              openChild === child.menu_id ? "rotate-90" : ""
                            }`}
                          />
                        </button>

                        {/* SUB MENU LEVEL 3 */}
                        <div
                          className={`overflow-hidden transition-all duration-300 ${
                            openChild === child.menu_id
                              ? "mt-1 max-h-96 opacity-100"
                              : "max-h-0 opacity-0"
                          }`}
                        >
                          <div className="ml-3 space-y-1 border-l border-border pl-3">
                            {child.children.map((sub) => (
                              <a
                                key={sub.menu_id}
                                href={sub.href}
                                className={`block rounded-md px-3 py-2 text-sm transition ${
                                  isActive(sub.href)
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                }`}
                              >
                                {sub.menu_name}
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      // LEVEL 2 WITHOUT CHILD
                      <a
                        key={child.menu_id}
                        href={child.href}
                        className={`group flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                          isActive(child.href)
                            ? "bg-primary text-primary-foreground shadow-md"
                            : "text-foreground hover:bg-accent hover:text-accent-foreground"
                        }`}
                      >
                        <span className="transition group-hover:translate-x-1">
                          {child.menu_name}
                        </span>

                        <span className="text-xs opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">
                          →
                        </span>
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          // SINGLE MENU
          <a
            key={item.menu_id}
            href={item.href}
            className={`cursor-pointer rounded-md px-3 py-2 text-sm font-medium transition ${
              isActive(item.href)
                ? "bg-primary-foreground/20 text-primary-foreground shadow-md"
                : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            }`}
          >
            {item.menu_name}
          </a>
        ),
      )}
    </div>
  );
}
