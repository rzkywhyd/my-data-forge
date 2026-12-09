// import * as react from "@headlessui/react";

// import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

// import { useEffect, useRef, useState } from "react";

// import NavMenu from "./NavMenu";

// type NavMenu = {
//   menu_id: number;
//   menu_name: string;
//   href: string;
//   parent_id: number | null;
//   permissions: string[];
// };

// export type MenuTree = {
//   menu_id: number;
//   menu_name: string;
//   href: string;
//   children: MenuTree[];
// };

// type NavBarProps = {
//   navigation: NavMenu[];
//   sysNavigation?: NavMenu[];
// };

// export default function NavBar({ navigation, sysNavigation }: NavBarProps) {
//   const [openMenu, setOpenMenu] = useState<number | null>(null);

//   const pathname = window.location.pathname;

//   const isActive = (href: string) => pathname === href;

//   const isChildActive = (item: MenuTree) =>
//     item.children.some((child) => child.href === pathname);

//   const isParentActive = (item: MenuTree) =>
//     isActive(item.href) || isChildActive(item);

//   // Multi ref dropdown
//   const menuRefs = useRef<Record<number, HTMLDivElement | null>>({});

//   const getUserFromStorage = () => {
//     const user = localStorage.getItem("user");

//     return user ? JSON.parse(user) : null;
//   };

//   const getInitials = (name: string) => {
//     return name
//       .split(" ")
//       .map((n) => n[0])
//       .join("")
//       .toUpperCase();
//   };

//   const user = getUserFromStorage();

//   // Close when click outside
//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent) => {
//       const clickedInside = Object.values(menuRefs.current).some((ref) =>
//         ref?.contains(e.target as Node),
//       );

//       if (!clickedInside) {
//         setOpenMenu(null);
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);

//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   // Build tree
//   const buildTree = (
//     data: NavMenu[],
//     parentId: number | null = null,
//   ): MenuTree[] => {
//     return data
//       .filter((item) => (item.parent_id ?? null) === parentId)
//       .map((item) => ({
//         ...item,
//         children: buildTree(data, item.menu_id),
//       }));
//   };

//   const tree = buildTree(navigation);

//   const sysTree = sysNavigation ? buildTree(sysNavigation) : [];

//   // Mobile render
//   const renderMobile = (items: MenuTree[]) => {
//     return items.map((item) => {
//       if (item.children.length > 0) {
//         return (
//           <react.Disclosure key={item.menu_id} as="div">
//             {({ open }) => (
//               <>
//                 <react.DisclosureButton className="flex w-full cursor-pointer justify-between rounded-md px-3 py-2 text-base font-medium text-primary-foreground/80 transition hover:bg-primary-foreground/10 hover:text-primary-foreground">
//                   {item.menu_name}

//                   <span
//                     className={`transition-transform duration-200 ${
//                       open ? "rotate-180" : ""
//                     }`}
//                   >
//                     ▼
//                   </span>
//                 </react.DisclosureButton>

//                 <react.DisclosurePanel className="space-y-1 pl-5">
//                   {renderMobile(item.children)}
//                 </react.DisclosurePanel>
//               </>
//             )}
//           </react.Disclosure>
//         );
//       }

//       return (
//         <react.DisclosureButton
//           key={item.menu_id}
//           as="a"
//           href={item.href}
//           className="block cursor-pointer rounded-md px-3 py-2 text-sm text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
//         >
//           {item.menu_name}
//         </react.DisclosureButton>
//       );
//     });
//   };

//   return (
//     <react.Disclosure
//       as="nav"
//       className="sticky top-0 z-50 bg-primary shadow-md"
//     >
//       <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
//         <div className="relative flex h-16 items-center justify-between">
//           {/* MOBILE BUTTON */}
//           <div className="absolute inset-y-0 left-0 flex items-center sm:hidden">
//             <react.DisclosureButton className="cursor-pointer p-2 text-primary-foreground/70 hover:text-primary-foreground">
//               <Bars3Icon className="h-6 w-6 group-data-open:hidden" />

//               <XMarkIcon className="hidden h-6 w-6 group-data-open:block" />
//             </react.DisclosureButton>
//           </div>

//           {/* LOGO + DESKTOP MENU */}
//           <div className="flex flex-1 items-center justify-center sm:justify-start">
//             <img
//               src="https://tailwindcss.com/plus-assets/img/logos/mark.svg"
//               className="h-8 w-auto"
//               alt="logo"
//             />

//             <NavMenu
//               tree={tree}
//               openMenu={openMenu}
//               setOpenMenu={setOpenMenu}
//               menuRefs={menuRefs}
//               isActive={isActive}
//               isParentActive={isParentActive}
//               isSystem={false}
//             />
//           </div>

//           {/* RIGHT SIDE */}
//           <div className="flex items-center gap-3">
//             {/* SYSTEM MENU */}
//             <div className="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-primary-foreground/10">
//               <NavMenu
//                 tree={sysTree}
//                 openMenu={openMenu}
//                 setOpenMenu={setOpenMenu}
//                 menuRefs={menuRefs}
//                 isActive={isActive}
//                 isParentActive={isParentActive}
//                 isSystem={true}
//               />
//             </div>

//             {/* USER MENU */}
//             <div className="flex items-center gap-2">
//               <react.Menu as="div" className="relative">
//                 <react.MenuButton className="flex cursor-pointer items-center gap-2 rounded-full px-2 py-1 transition hover:bg-primary-foreground/10">
//                   {/* AVATAR */}
//                   <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-semibold text-primary-foreground">
//                     {user?.name ? getInitials(user.name) : "U"}
//                   </div>

//                   {/* NAME */}
//                   <span className="hidden text-sm font-medium text-primary-foreground/90 sm:block">
//                     {user?.name ?? "User"}
//                   </span>
//                 </react.MenuButton>

//                 {/* DROPDOWN */}
//                 <react.MenuItems
//                   className="
//                     absolute right-0 mt-3 w-56 origin-top-right
//                     rounded-xl bg-background/95
//                     p-2 shadow-xl
//                     ring-1 ring-border
//                     backdrop-blur-xl
//                     transition
//                     data-closed:scale-95
//                     data-closed:opacity-0
//                     data-enter:duration-200
//                     data-leave:duration-150
//                   "
//                 >
//                   {/* ACCOUNT INFO */}
//                   <div className="px-3 py-2">
//                     <p className="text-sm font-semibold text-foreground">
//                       My Account
//                     </p>

//                     <p className="text-xs text-muted-foreground">
//                       {user?.email}
//                     </p>
//                   </div>

//                   <div className="my-1 border-t border-border" />

//                   {/* PROFILE */}
//                   <react.MenuItem>
//                     {({ active }) => (
//                       <a
//                         href="#"
//                         className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
//                           active
//                             ? "bg-accent text-accent-foreground shadow-md"
//                             : "text-foreground"
//                         }`}
//                       >
//                         Profile
//                       </a>
//                     )}
//                   </react.MenuItem>

//                   {/* SETTINGS */}
//                   <react.MenuItem>
//                     {({ active }) => (
//                       <a
//                         href="#"
//                         className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
//                           active
//                             ? "bg-accent text-accent-foreground shadow-md"
//                             : "text-foreground"
//                         }`}
//                       >
//                         Settings
//                       </a>
//                     )}
//                   </react.MenuItem>

//                   <div className="my-1 border-t border-border" />

//                   {/* LOGOUT */}
//                   <react.MenuItem>
//                     {({ active }) => (
//                       <button
//                         className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
//                           active
//                             ? "bg-destructive text-destructive-foreground shadow-md"
//                             : "text-destructive"
//                         }`}
//                       >
//                         Logout
//                       </button>
//                     )}
//                   </react.MenuItem>
//                 </react.MenuItems>
//               </react.Menu>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* MOBILE MENU */}
//       <react.DisclosurePanel className="space-y-1 px-2 pb-3 sm:hidden">
//         {renderMobile(tree)}
//       </react.DisclosurePanel>
//     </react.Disclosure>
//   );
// }

import * as react from "@headlessui/react";
import {
  Bars3Icon,
  BellIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  Squares2X2Icon,
  UserCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";

import NavMenu from "./NavMenu";

export type NavMenu = {
  menu_id: number;
  menu_name: string;
  href: string;
  parent_id: number | null;
  permissions: string[];
};

export type MenuTree = {
  menu_id: number;
  menu_name: string;
  href: string;
  children: MenuTree[];
};

type UserData = {
  name?: string;
  email?: string;
};

type NavBarProps = {
  navigation: NavMenu[];
  sysNavigation?: NavMenu[];
};

export default function NavBar({ navigation, sysNavigation }: NavBarProps) {
  const [openMenu, setOpenMenu] = useState<number | null>(null);

  const pathname = window.location.pathname;

  const isActive = (href: string) => pathname === href;

  const isChildActive = (item: MenuTree) =>
    item.children.some((child) => child.href === pathname);

  const isParentActive = (item: MenuTree) =>
    isActive(item.href) || isChildActive(item);

  const menuRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const getUserFromStorage = (): UserData | null => {
    const user = localStorage.getItem("user");

    if (!user) {
      return null;
    }

    try {
      return JSON.parse(user) as UserData;
    } catch {
      return null;
    }
  };

  const getInitials = (name: string) => {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const user = getUserFromStorage();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      const clickedInside = Object.values(menuRefs.current).some((ref) =>
        ref?.contains(target),
      );

      if (!clickedInside) {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const buildTree = (
    data: NavMenu[],
    parentId: number | null = null,
  ): MenuTree[] => {
    return data
      .filter((item) => (item.parent_id ?? null) === parentId)
      .map((item) => ({
        ...item,
        children: buildTree(data, item.menu_id),
      }));
  };

  const tree = buildTree(navigation);
  const sysTree = sysNavigation ? buildTree(sysNavigation) : [];

  const renderMobile = (items: MenuTree[]) => {
    return items.map((item) => {
      if (item.children.length > 0) {
        return (
          <react.Disclosure key={item.menu_id} as="div">
            {({ open }) => (
              <>
                <react.DisclosureButton
                  className={`
                    flex w-full cursor-pointer items-center justify-between
                    rounded-xl px-3 py-2.5
                    text-sm font-medium
                    text-primary-foreground/85
                    transition
                    hover:bg-primary-foreground/10
                    hover:text-primary-foreground
                  `}
                >
                  <span>{item.menu_name}</span>

                  <ChevronDownIcon
                    className={`
                      h-4 w-4 transition-transform duration-200
                      ${open ? "rotate-180" : ""}
                    `}
                  />
                </react.DisclosureButton>

                <react.DisclosurePanel className="mt-1 space-y-1 pl-3">
                  {renderMobile(item.children)}
                </react.DisclosurePanel>
              </>
            )}
          </react.Disclosure>
        );
      }

      return (
        <a
          key={item.menu_id}
          href={item.href}
          className={`
            block cursor-pointer rounded-xl px-3 py-2.5
            text-sm transition
            ${
              isActive(item.href)
                ? "bg-primary-foreground/15 font-semibold text-primary-foreground"
                : "text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            }
          `}
        >
          {item.menu_name}
        </a>
      );
    });
  };

  return (
    <react.Disclosure
      as="nav"
      className="
        sticky top-0 z-50
        border-b border-border/60
        bg-primary
        shadow-sm
      "
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-[68px] items-center">
          {/* MOBILE BUTTON */}
          <div className="absolute inset-y-0 left-0 flex items-center lg:hidden">
            <react.DisclosureButton
              className="
                group cursor-pointer rounded-xl p-2
                text-primary-foreground/80
                transition
                hover:bg-primary-foreground/10
                hover:text-primary-foreground
              "
            >
              <Bars3Icon className="block h-6 w-6 group-data-open:hidden" />
              <XMarkIcon className="hidden h-6 w-6 group-data-open:block" />
            </react.DisclosureButton>
          </div>

          {/* BRAND */}
          <div className="flex shrink-0 items-center pl-11 lg:pl-0">
            <a
              href="/"
              className="group flex cursor-pointer items-center gap-3"
            >
              <div
                className="
                  flex h-9 w-9 items-center justify-center
                  rounded-xl
                  bg-primary-foreground/15
                  ring-1 ring-primary-foreground/10
                  transition
                  group-hover:bg-primary-foreground/20
                "
              >
                <Squares2X2Icon className="h-5 w-5 text-primary-foreground" />
              </div>

              <div className="hidden sm:block">
                <div className="text-sm font-bold tracking-wide text-primary-foreground">
                  MDF
                </div>

                <div className="text-[10px] font-medium tracking-[0.12em] text-primary-foreground/55">
                  MY DATA FORGE
                </div>
              </div>
            </a>
          </div>

          {/* DESKTOP NAVIGATION */}
          <div className="ml-6 hidden min-w-0 flex-1 lg:block">
            <NavMenu
              tree={tree}
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
              menuRefs={menuRefs}
              isActive={isActive}
              isParentActive={isParentActive}
              isSystem={false}
            />
          </div>

          {/* RIGHT SIDE */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* SYSTEM MENU */}
            {sysTree.length > 0 && (
              <div className="hidden lg:block">
                <NavMenu
                  tree={sysTree}
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  menuRefs={menuRefs}
                  isActive={isActive}
                  isParentActive={isParentActive}
                  isSystem={true}
                />
              </div>
            )}

            {/* NOTIFICATION */}
            <button
              type="button"
              className="
                relative hidden cursor-pointer rounded-xl p-2
                text-primary-foreground/70
                transition
                hover:bg-primary-foreground/10
                hover:text-primary-foreground
                sm:block
              "
              aria-label="Notifications"
            >
              <BellIcon className="h-5 w-5" />

              <span
                className="
                  absolute right-1.5 top-1.5
                  h-1.5 w-1.5 rounded-full
                  bg-primary-foreground
                "
              />
            </button>

            {/* DIVIDER */}
            <div className="mx-1 hidden h-7 w-px bg-primary-foreground/15 sm:block" />

            {/* USER MENU */}
            <react.Menu as="div" className="relative">
              <react.MenuButton
                className="
                  flex cursor-pointer items-center gap-2
                  rounded-xl px-2 py-1.5
                  transition
                  hover:bg-primary-foreground/10
                "
              >
                {/* AVATAR */}
                <div
                  className="
                    flex h-9 w-9 shrink-0 items-center justify-center
                    rounded-xl
                    bg-primary-foreground/15
                    text-xs font-bold
                    text-primary-foreground
                    ring-1 ring-primary-foreground/10
                  "
                >
                  {user?.name ? getInitials(user.name) : "U"}
                </div>

                {/* USER INFO */}
                <div className="hidden text-left md:block">
                  <p className="max-w-32 truncate text-xs font-semibold text-primary-foreground">
                    {user?.name ?? "User"}
                  </p>

                  <p className="max-w-32 truncate text-[10px] text-primary-foreground/55">
                    {user?.email ?? "Account"}
                  </p>
                </div>

                <ChevronDownIcon className="hidden h-4 w-4 text-primary-foreground/60 md:block" />
              </react.MenuButton>

              {/* USER DROPDOWN */}
              <react.MenuItems
                className="
                  absolute right-0 mt-3 w-64 origin-top-right
                  overflow-hidden
                  rounded-2xl
                  border border-border/60
                  bg-background
                  shadow-2xl
                  ring-1 ring-black/5
                  focus:outline-none
                  data-closed:scale-95
                  data-closed:opacity-0
                  data-enter:duration-200
                  data-leave:duration-150
                "
              >
                {/* ACCOUNT HEADER */}
                <div className="bg-muted/40 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="
                        flex h-11 w-11 shrink-0 items-center justify-center
                        rounded-xl
                        bg-primary
                        text-sm font-bold
                        text-primary-foreground
                      "
                    >
                      {user?.name ? getInitials(user.name) : "U"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {user?.name ?? "User"}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {user?.email ?? "No email"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-2">
                  {/* PROFILE */}
                  <react.MenuItem>
                    {({ active }) => (
                      <a
                        href="#"
                        className={`
                          flex cursor-pointer items-center gap-3
                          rounded-xl px-3 py-2.5
                          text-sm transition
                          ${
                            active
                              ? "bg-accent text-accent-foreground"
                              : "text-foreground"
                          }
                        `}
                      >
                        <UserCircleIcon className="h-5 w-5 text-muted-foreground" />
                        <span>Profile</span>
                      </a>
                    )}
                  </react.MenuItem>

                  {/* SETTINGS */}
                  <react.MenuItem>
                    {({ active }) => (
                      <a
                        href="#"
                        className={`
                          flex cursor-pointer items-center gap-3
                          rounded-xl px-3 py-2.5
                          text-sm transition
                          ${
                            active
                              ? "bg-accent text-accent-foreground"
                              : "text-foreground"
                          }
                        `}
                      >
                        <Cog6ToothIcon className="h-5 w-5 text-muted-foreground" />
                        <span>Settings</span>
                      </a>
                    )}
                  </react.MenuItem>
                </div>

                <div className="border-t border-border/60" />

                {/* LOGOUT */}
                <div className="p-2">
                  <react.MenuItem>
                    {({ active }) => (
                      <button
                        type="button"
                        className={`
                          flex w-full cursor-pointer items-center gap-3
                          rounded-xl px-3 py-2.5
                          text-left text-sm transition
                          ${
                            active
                              ? "bg-destructive text-destructive-foreground"
                              : "text-destructive"
                          }
                        `}
                      >
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6A2.25 2.25 0 0 0 5.25 5.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M18 8.25 21.75 12 18 15.75M21.75 12H9"
                          />
                        </svg>

                        <span>Logout</span>
                      </button>
                    )}
                  </react.MenuItem>
                </div>
              </react.MenuItems>
            </react.Menu>
          </div>
        </div>
      </div>

      {/* MOBILE MENU */}
      <react.DisclosurePanel
        className="
          border-t border-primary-foreground/10
          bg-primary
          px-3 pb-4 pt-2
          lg:hidden
        "
      >
        <div className="space-y-1">{renderMobile(tree)}</div>

        {sysTree.length > 0 && (
          <>
            <div className="my-3 border-t border-primary-foreground/10" />

            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-primary-foreground/40">
              System
            </div>

            <div className="space-y-1">{renderMobile(sysTree)}</div>
          </>
        )}
      </react.DisclosurePanel>
    </react.Disclosure>
  );
}
