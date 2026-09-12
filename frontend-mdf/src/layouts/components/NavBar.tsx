import * as react from "@headlessui/react";

import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

import { useEffect, useRef, useState } from "react";

import NavMenu from "./NavMenu";

type NavMenu = {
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

  // Multi ref dropdown
  const menuRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const getUserFromStorage = () => {
    const user = localStorage.getItem("user");

    return user ? JSON.parse(user) : null;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const user = getUserFromStorage();

  // Close when click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const clickedInside = Object.values(menuRefs.current).some((ref) =>
        ref?.contains(e.target as Node),
      );

      if (!clickedInside) {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Build tree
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

  // Mobile render
  const renderMobile = (items: MenuTree[]) => {
    return items.map((item) => {
      if (item.children.length > 0) {
        return (
          <react.Disclosure key={item.menu_id} as="div">
            {({ open }) => (
              <>
                <react.DisclosureButton className="flex w-full cursor-pointer justify-between rounded-md px-3 py-2 text-base font-medium text-primary-foreground/80 transition hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  {item.menu_name}

                  <span
                    className={`transition-transform duration-200 ${
                      open ? "rotate-180" : ""
                    }`}
                  >
                    ▼
                  </span>
                </react.DisclosureButton>

                <react.DisclosurePanel className="space-y-1 pl-5">
                  {renderMobile(item.children)}
                </react.DisclosurePanel>
              </>
            )}
          </react.Disclosure>
        );
      }

      return (
        <react.DisclosureButton
          key={item.menu_id}
          as="a"
          href={item.href}
          className="block cursor-pointer rounded-md px-3 py-2 text-sm text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          {item.menu_name}
        </react.DisclosureButton>
      );
    });
  };

  return (
    <react.Disclosure
      as="nav"
      className="sticky top-0 z-50 bg-primary shadow-md"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-16 items-center justify-between">
          {/* MOBILE BUTTON */}
          <div className="absolute inset-y-0 left-0 flex items-center sm:hidden">
            <react.DisclosureButton className="cursor-pointer p-2 text-primary-foreground/70 hover:text-primary-foreground">
              <Bars3Icon className="h-6 w-6 group-data-open:hidden" />

              <XMarkIcon className="hidden h-6 w-6 group-data-open:block" />
            </react.DisclosureButton>
          </div>

          {/* LOGO + DESKTOP MENU */}
          <div className="flex flex-1 items-center justify-center sm:justify-start">
            <img
              src="https://tailwindcss.com/plus-assets/img/logos/mark.svg"
              className="h-8 w-auto"
              alt="logo"
            />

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
          <div className="flex items-center gap-3">
            {/* SYSTEM MENU */}
            <div className="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-primary-foreground/10">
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

            {/* USER MENU */}
            <div className="flex items-center gap-2">
              <react.Menu as="div" className="relative">
                <react.MenuButton className="flex cursor-pointer items-center gap-2 rounded-full px-2 py-1 transition hover:bg-primary-foreground/10">
                  {/* AVATAR */}
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-semibold text-primary-foreground">
                    {user?.name ? getInitials(user.name) : "U"}
                  </div>

                  {/* NAME */}
                  <span className="hidden text-sm font-medium text-primary-foreground/90 sm:block">
                    {user?.name ?? "User"}
                  </span>
                </react.MenuButton>

                {/* DROPDOWN */}
                <react.MenuItems
                  className="
                    absolute right-0 mt-3 w-56 origin-top-right
                    rounded-xl bg-background/95
                    p-2 shadow-xl
                    ring-1 ring-border
                    backdrop-blur-xl
                    transition
                    data-closed:scale-95
                    data-closed:opacity-0
                    data-enter:duration-200
                    data-leave:duration-150
                  "
                >
                  {/* ACCOUNT INFO */}
                  <div className="px-3 py-2">
                    <p className="text-sm font-semibold text-foreground">
                      My Account
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>

                  <div className="my-1 border-t border-border" />

                  {/* PROFILE */}
                  <react.MenuItem>
                    {({ active }) => (
                      <a
                        href="#"
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                          active
                            ? "bg-accent text-accent-foreground shadow-md"
                            : "text-foreground"
                        }`}
                      >
                        Profile
                      </a>
                    )}
                  </react.MenuItem>

                  {/* SETTINGS */}
                  <react.MenuItem>
                    {({ active }) => (
                      <a
                        href="#"
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                          active
                            ? "bg-accent text-accent-foreground shadow-md"
                            : "text-foreground"
                        }`}
                      >
                        Settings
                      </a>
                    )}
                  </react.MenuItem>

                  <div className="my-1 border-t border-border" />

                  {/* LOGOUT */}
                  <react.MenuItem>
                    {({ active }) => (
                      <button
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                          active
                            ? "bg-destructive text-destructive-foreground shadow-md"
                            : "text-destructive"
                        }`}
                      >
                        Logout
                      </button>
                    )}
                  </react.MenuItem>
                </react.MenuItems>
              </react.Menu>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE MENU */}
      <react.DisclosurePanel className="space-y-1 px-2 pb-3 sm:hidden">
        {renderMobile(tree)}
      </react.DisclosurePanel>
    </react.Disclosure>
  );
}
