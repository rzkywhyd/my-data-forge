import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import type { MenuAccess, RolePermission } from "../types/access.types";

type RolePermissionGridProps = {
  menus: MenuAccess[];
  permissions: RolePermission[];
  onPermissionChange: (
    menuId: number,
    permissionId: number,
    allowed: boolean,
  ) => void;
};

type MenuNode = MenuAccess & {
  children: MenuNode[];
};

type MenuGroupProps = {
  node: MenuNode;
  permissions: RolePermission[];
  onPermissionChange: (
    menuId: number,
    permissionId: number,
    allowed: boolean,
  ) => void;
};

function buildMenuTree(menus: MenuAccess[]): MenuNode[] {
  const menuMap = new Map<number, MenuNode>();

  menus.forEach((menu) => {
    menuMap.set(menu.menu.id, {
      ...menu,
      children: [],
    });
  });

  const roots: MenuNode[] = [];

  menus.forEach((menu) => {
    const node = menuMap.get(menu.menu.id);

    if (!node) {
      return;
    }

    if (menu.menu.parent_id === null) {
      roots.push(node);
      return;
    }

    const parent = menuMap.get(menu.menu.parent_id);

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (nodes: MenuNode[]) => {
    nodes.sort((a, b) => a.menu.sort_order - b.menu.sort_order);

    nodes.forEach((node) => {
      sortNodes(node.children);
    });
  };

  sortNodes(roots);

  return roots;
}

function getPermissionValue(
  permissions: RolePermission[],
  menuId: number,
  permissionId: number,
): boolean {
  return (
    permissions.find(
      (permission) =>
        permission.menu_id === menuId &&
        permission.permission_id === permissionId,
    )?.allowed ?? false
  );
}

function filterMenuTree(nodes: MenuNode[], searchTerm: string): MenuNode[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();

  if (!normalizedSearch) {
    return nodes;
  }

  return nodes
    .map((node) => {
      const matchingChildren = filterMenuTree(node.children, normalizedSearch);

      const nodeMatches =
        node.menu.name.toLowerCase().includes(normalizedSearch) ||
        node.menu.path.toLowerCase().includes(normalizedSearch);

      if (nodeMatches) {
        return node;
      }

      if (matchingChildren.length > 0) {
        return {
          ...node,
          children: matchingChildren,
        };
      }

      return null;
    })
    .filter((node): node is MenuNode => node !== null);
}

function MenuPermissionRow({
  node,
  permissions,
  onPermissionChange,
}: MenuGroupProps) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-6 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{node.menu.name}</p>

        {node.menu.path && (
          <p className="truncate text-xs text-muted-foreground">
            {node.menu.path}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-5">
        {node.permissions.map((permission) => {
          const checked = getPermissionValue(
            permissions,
            node.menu.id,
            permission.id,
          );

          return (
            <label
              key={permission.id}
              className="flex cursor-pointer items-center gap-1.5"
            >
              <Checkbox
                checked={checked}
                onCheckedChange={(value) => {
                  onPermissionChange(
                    node.menu.id,
                    permission.id,
                    value === true,
                  );
                }}
                className="cursor-pointer"
              />

              <span className="text-xs font-medium capitalize">
                {permission.key}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function MenuGroup({ node, permissions, onPermissionChange }: MenuGroupProps) {
  const isParent = node.children.length > 0;
  const [expanded, setExpanded] = useState(true);

  if (!isParent) {
    return (
      <MenuPermissionRow
        node={node}
        permissions={permissions}
        onPermissionChange={onPermissionChange}
      />
    );
  }

  return (
    <div>
      <button
        type="button"
        className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-accent hover:text-accent-foreground"
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" />
        )}

        <span className="text-sm font-semibold">{node.menu.name}</span>

        <span className="text-xs text-muted-foreground">
          {node.children.length} {node.children.length === 1 ? "menu" : "menus"}
        </span>
      </button>

      {expanded && (
        <div className="ml-4 divide-y border-l">
          {node.children.map((child) => (
            <MenuGroup
              key={child.menu.id}
              node={child}
              permissions={permissions}
              onPermissionChange={onPermissionChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function RolePermissionGrid({
  menus,
  permissions,
  onPermissionChange,
}: RolePermissionGridProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const menuTree = useMemo(() => buildMenuTree(menus), [menus]);

  const filteredMenuTree = useMemo(
    () => filterMenuTree(menuTree, searchTerm),
    [menuTree, searchTerm],
  );

  const totalMenus = menus.filter((menu) => menu.permissions.length > 0).length;

  const enabledPermissions = permissions.filter(
    (permission) => permission.allowed,
  ).length;

  const totalPermissions = menus.reduce(
    (total, menu) => total + menu.permissions.length,
    0,
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search menu..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>
            {totalMenus} {totalMenus === 1 ? "menu" : "menus"}
          </span>

          <span>
            {enabledPermissions} / {totalPermissions} enabled
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {filteredMenuTree.length === 0 ? (
          <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed bg-card text-sm text-muted-foreground">
            No menus found.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Menu
              </span>

              <div className="flex items-center gap-5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Permissions
                </span>
              </div>
            </div>

            <div className="divide-y">
              {filteredMenuTree.map((node) => (
                <MenuGroup
                  key={node.menu.id}
                  node={node}
                  permissions={permissions}
                  onPermissionChange={onPermissionChange}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
