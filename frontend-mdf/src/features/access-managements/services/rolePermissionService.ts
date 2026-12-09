import api from "@/lib/api";

import type { MenuAccess, Role, RolePermission } from "../types/access.types";

const getRoles = async (): Promise<Role[]> => {
  const res = await api.get("/access/roles");

  return res.data.data;
};

const getRolePermissions = async (roleId: number): Promise<MenuAccess[]> => {
  const res = await api.get(`/access/roles/${roleId}`);

  return res.data.data.menus;
};

const saveRolePermissions = async (
  roleId: number,
  permissions: RolePermission[],
): Promise<void> => {
  await api.put(`/access/roles/${roleId}/permissions`, {
    permissions,
  });
};

export const rolePermissionService = {
  getRoles,
  getRolePermissions,
  saveRolePermissions,
};
