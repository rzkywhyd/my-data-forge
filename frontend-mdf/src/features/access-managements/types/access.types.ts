export type Permission = {
  id: number;
  key: string;
  description: string | null;
  resource: string;
  action: string;
};

export type Menu = {
  id: number;
  name: string;
  path: string;
  icon: string | null;
  parent_id: number | null;
  sort_order: number;
};

export type RolePermission = {
  menu_id: number;
  permission_id: number;
  allowed: boolean;
};

export type MenuAccess = {
  menu: Menu;
  permissions: Permission[];
  access: RolePermission[];
};

export type Role = {
  id: number;
  name: string;
};
