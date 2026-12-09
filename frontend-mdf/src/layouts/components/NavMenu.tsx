// import React from "react";

// import type { MenuTree } from "./NavBar";

// import { ChevronRightIcon } from "@heroicons/react/24/outline";

// type Props = {
//   tree: MenuTree[];
//   openMenu: number | null;
//   setOpenMenu: (id: number | null) => void;
//   menuRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
//   isActive: (href: string) => boolean;
//   isParentActive: (item: MenuTree) => boolean;
//   isSystem?: boolean;
// };

// export default function NavMenu({
//   tree,
//   openMenu,
//   setOpenMenu,
//   menuRefs,
//   isActive,
//   isParentActive,
// }: Props) {
//   const [openChild, setOpenChild] = React.useState<number | null>(null);

//   return (
//     <div className="hidden space-x-2 sm:ml-6 sm:flex">
//       {tree.map((item) =>
//         item.children.length > 0 ? (
//           // DROPDOWN LEVEL 1
//           <div
//             key={item.menu_id}
//             ref={(el) => {
//               menuRefs.current[item.menu_id] = el;
//             }}
//             className="relative"
//           >
//             <button
//               onClick={() =>
//                 setOpenMenu(openMenu === item.menu_id ? null : item.menu_id)
//               }
//               className={`flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
//                 isParentActive(item)
//                   ? "bg-primary-foreground/20 text-primary-foreground shadow-md"
//                   : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
//               }`}
//             >
//               {item.menu_name}

//               <svg
//                 className={`h-4 w-4 transition-transform duration-200 ${
//                   openMenu === item.menu_id ? "rotate-180" : ""
//                 }`}
//                 fill="none"
//                 stroke="currentColor"
//                 strokeWidth="2"
//                 viewBox="0 0 24 24"
//               >
//                 <path d="M19 9l-7 7-7-7" />
//               </svg>
//             </button>

//             {openMenu === item.menu_id && (
//               <div
//                 className="
//                   absolute left-0 z-[9999] mt-3 w-60
//                   overflow-hidden rounded-xl
//                   bg-background/95
//                   shadow-2xl
//                   ring-1 ring-border
//                   backdrop-blur-xl
//                   animate-in fade-in
//                   slide-in-from-top-2
//                   duration-200

//                   before:absolute
//                   before:-top-2
//                   before:left-6
//                   before:block
//                   before:h-0
//                   before:w-0
//                   before:border-l-4
//                   before:border-r-4
//                   before:border-b-4
//                   before:border-l-transparent
//                   before:border-r-transparent
//                   before:border-b-background/95
//                   before:content-['']
//                 "
//               >
//                 {/* ITEMS LEVEL 2 */}
//                 <div className="space-y-1 p-1">
//                   {item.children.map((child) =>
//                     child.children.length > 0 ? (
//                       // LEVEL 2 WITH CHILDREN
//                       <div key={child.menu_id}>
//                         {/* HEADER TOGGLE */}
//                         <button
//                           onClick={(e) => {
//                             e.preventDefault();

//                             setOpenChild(
//                               openChild === child.menu_id
//                                 ? null
//                                 : child.menu_id,
//                             );
//                           }}
//                           className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
//                             isParentActive(child)
//                               ? "bg-accent text-accent-foreground"
//                               : "text-foreground hover:bg-accent hover:text-accent-foreground"
//                           }`}
//                         >
//                           <span>{child.menu_name}</span>

//                           <ChevronRightIcon
//                             className={`h-4 w-4 transition-transform duration-200 ${
//                               openChild === child.menu_id ? "rotate-90" : ""
//                             }`}
//                           />
//                         </button>

//                         {/* SUB MENU LEVEL 3 */}
//                         <div
//                           className={`overflow-hidden transition-all duration-300 ${
//                             openChild === child.menu_id
//                               ? "mt-1 max-h-96 opacity-100"
//                               : "max-h-0 opacity-0"
//                           }`}
//                         >
//                           <div className="ml-3 space-y-1 border-l border-border pl-3">
//                             {child.children.map((sub) => (
//                               <a
//                                 key={sub.menu_id}
//                                 href={sub.href}
//                                 className={`block rounded-md px-3 py-2 text-sm transition ${
//                                   isActive(sub.href)
//                                     ? "bg-primary text-primary-foreground shadow-sm"
//                                     : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
//                                 }`}
//                               >
//                                 {sub.menu_name}
//                               </a>
//                             ))}
//                           </div>
//                         </div>
//                       </div>
//                     ) : (
//                       // LEVEL 2 WITHOUT CHILD
//                       <a
//                         key={child.menu_id}
//                         href={child.href}
//                         className={`group flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
//                           isActive(child.href)
//                             ? "bg-primary text-primary-foreground shadow-md"
//                             : "text-foreground hover:bg-accent hover:text-accent-foreground"
//                         }`}
//                       >
//                         <span className="transition group-hover:translate-x-1">
//                           {child.menu_name}
//                         </span>

//                         <span className="text-xs opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">
//                           →
//                         </span>
//                       </a>
//                     ),
//                   )}
//                 </div>
//               </div>
//             )}
//           </div>
//         ) : (
//           // SINGLE MENU
//           <a
//             key={item.menu_id}
//             href={item.href}
//             className={`cursor-pointer rounded-md px-3 py-2 text-sm font-medium transition ${
//               isActive(item.href)
//                 ? "bg-primary-foreground/20 text-primary-foreground shadow-md"
//                 : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
//             }`}
//           >
//             {item.menu_name}
//           </a>
//         ),
//       )}
//     </div>
//   );
// }

import React from "react";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import type { MenuTree } from "./NavBar";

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
  isSystem = false,
}: Props) {
  const [openChild, setOpenChild] = React.useState<number | null>(null);

  return (
    <div
      className={`
        flex items-center gap-1
        ${isSystem ? "" : ""}
      `}
    >
      {tree.map((item) =>
        item.children.length > 0 ? (
          <div
            key={item.menu_id}
            ref={(element) => {
              menuRefs.current[item.menu_id] = element;
            }}
            className="relative"
          >
            {/* LEVEL 1 BUTTON */}
            <button
              type="button"
              onClick={() =>
                setOpenMenu(openMenu === item.menu_id ? null : item.menu_id)
              }
              className={`
                group flex cursor-pointer items-center gap-1.5
                rounded-xl px-3 py-2.5
                text-sm font-medium
                transition-all duration-150
                ${
                  isParentActive(item)
                    ? "bg-primary-foreground/15 text-primary-foreground shadow-sm"
                    : "text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                }
              `}
            >
              <span>{item.menu_name}</span>

              <ChevronDownIcon
                className={`
                  h-3.5 w-3.5
                  transition-transform duration-200
                  ${openMenu === item.menu_id ? "rotate-180" : ""}
                `}
              />
            </button>

            {/* LEVEL 2 DROPDOWN */}
            {openMenu === item.menu_id && (
              <div
                className="
                  absolute left-0 top-full z-[9999]
                  mt-2 w-64
                  overflow-hidden
                  rounded-2xl
                  border border-border/60
                  bg-background
                  shadow-2xl
                  ring-1 ring-black/5
                  animate-in fade-in
                  slide-in-from-top-2
                  duration-150
                "
              >
                {/* DROPDOWN HEADER */}
                <div className="border-b border-border/60 bg-muted/30 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {item.menu_name}
                  </p>
                </div>

                {/* ITEMS */}
                <div className="space-y-1 p-2">
                  {item.children.map((child) =>
                    child.children.length > 0 ? (
                      <div key={child.menu_id}>
                        {/* LEVEL 2 TOGGLE */}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();

                            setOpenChild(
                              openChild === child.menu_id
                                ? null
                                : child.menu_id,
                            );
                          }}
                          className={`
                            flex w-full cursor-pointer
                            items-center justify-between
                            rounded-xl
                            px-3 py-2.5
                            text-sm
                            transition
                            ${
                              isParentActive(child)
                                ? "bg-accent font-medium text-accent-foreground"
                                : "text-foreground hover:bg-accent hover:text-accent-foreground"
                            }
                          `}
                        >
                          <span>{child.menu_name}</span>

                          <ChevronRightIcon
                            className={`
                              h-4 w-4
                              transition-transform duration-200
                              ${openChild === child.menu_id ? "rotate-90" : ""}
                            `}
                          />
                        </button>

                        {/* LEVEL 3 */}
                        <div
                          className={`
                            grid transition-all duration-200
                            ${
                              openChild === child.menu_id
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0"
                            }
                          `}
                        >
                          <div className="overflow-hidden">
                            <div className="ml-3 mt-1 space-y-1 border-l border-border pl-3">
                              {child.children.map((sub) => (
                                <a
                                  key={sub.menu_id}
                                  href={sub.href}
                                  className={`
                                    group flex cursor-pointer
                                    items-center justify-between
                                    rounded-lg
                                    px-3 py-2
                                    text-sm
                                    transition
                                    ${
                                      isActive(sub.href)
                                        ? "bg-primary font-medium text-primary-foreground shadow-sm"
                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    }
                                  `}
                                >
                                  <span>{sub.menu_name}</span>

                                  <ChevronRightIcon
                                    className="
                                      h-3.5 w-3.5
                                      opacity-0
                                      transition-all
                                      group-hover:translate-x-0.5
                                      group-hover:opacity-100
                                    "
                                  />
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* LEVEL 2 WITHOUT CHILD */
                      <a
                        key={child.menu_id}
                        href={child.href}
                        className={`
                          group flex w-full cursor-pointer
                          items-center justify-between
                          rounded-xl
                          px-3 py-2.5
                          text-sm
                          transition
                          ${
                            isActive(child.href)
                              ? "bg-primary font-medium text-primary-foreground shadow-sm"
                              : "text-foreground hover:bg-accent hover:text-accent-foreground"
                          }
                        `}
                      >
                        <span>{child.menu_name}</span>

                        <ChevronRightIcon
                          className="
                            h-4 w-4
                            -translate-x-1
                            opacity-0
                            transition-all
                            group-hover:translate-x-0
                            group-hover:opacity-100
                          "
                        />
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* SINGLE MENU */
          <a
            key={item.menu_id}
            href={item.href}
            className={`
              cursor-pointer rounded-xl
              px-3 py-2.5
              text-sm font-medium
              transition-all duration-150
              ${
                isActive(item.href)
                  ? "bg-primary-foreground/15 text-primary-foreground shadow-sm"
                  : "text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              }
            `}
          >
            {item.menu_name}
          </a>
        ),
      )}
    </div>
  );
}
