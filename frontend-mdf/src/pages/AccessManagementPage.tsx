import { useEffect, useState } from "react";

import { Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import RolePermissionGrid from "../features/access-managements/components/RolePermissionGrid";
import { rolePermissionService } from "../features/access-managements/services/rolePermissionService";
import type {
  MenuAccess,
  Role,
  RolePermission,
} from "../features/access-managements/types/access.types";

export default function AccessManagementPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [menus, setMenus] = useState<MenuAccess[]>([]);
  const [pendingPermissions, setPendingPermissions] = useState<
    RolePermission[]
  >([]);

  const [loadingRoles, setLoadingRoles] = useState(true);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadRoles = async () => {
      try {
        setLoadingRoles(true);

        const data = await rolePermissionService.getRoles();

        setRoles(data);

        if (data.length > 0) {
          setSelectedRoleId(data[0].id);
        }
      } catch (error) {
        console.error("FAILED LOAD ROLES:", error);
        toast.error("Failed to load roles");
      } finally {
        setLoadingRoles(false);
      }
    };

    loadRoles();
  }, []);

  useEffect(() => {
    if (selectedRoleId === null) {
      setMenus([]);
      setPendingPermissions([]);
      return;
    }

    const loadPermissions = async () => {
      try {
        setLoadingPermissions(true);

        const data =
          await rolePermissionService.getRolePermissions(selectedRoleId);

        setMenus(data);
        setPendingPermissions(data.flatMap((item) => item.access));
      } catch (error) {
        console.error("FAILED LOAD ROLE PERMISSIONS:", error);

        setMenus([]);
        setPendingPermissions([]);

        toast.error("Failed to load role permissions");
      } finally {
        setLoadingPermissions(false);
      }
    };

    loadPermissions();
  }, [selectedRoleId]);

  const handlePermissionChange = (
    menuId: number,
    permissionId: number,
    allowed: boolean,
  ) => {
    setPendingPermissions((currentPermissions) => {
      const existingIndex = currentPermissions.findIndex(
        (permission) =>
          permission.menu_id === menuId &&
          permission.permission_id === permissionId,
      );

      if (existingIndex === -1) {
        return [
          ...currentPermissions,
          {
            menu_id: menuId,
            permission_id: permissionId,
            allowed,
          },
        ];
      }

      return currentPermissions.map((permission, index) =>
        index === existingIndex
          ? {
              ...permission,
              allowed,
            }
          : permission,
      );
    });
  };

  const handleRoleChange = (value: string) => {
    setSelectedRoleId(Number(value));
  };

  const handleSave = async () => {
    if (selectedRoleId === null) {
      return;
    }

    try {
      setSaving(true);

      await rolePermissionService.saveRolePermissions(
        selectedRoleId,
        pendingPermissions,
      );

      toast.success("Access permissions saved");
    } catch (error) {
      console.error("FAILED SAVE ROLE PERMISSIONS:", error);
      toast.error("Failed to save access permissions");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Access Management
          </h1>

          <p className="text-sm text-muted-foreground">
            Manage menu permissions for each role.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={selectedRoleId?.toString() ?? ""}
            onValueChange={handleRoleChange}
            disabled={loadingRoles || saving}
          >
            <SelectTrigger className="w-[220px] cursor-pointer">
              <SelectValue placeholder="Select role" />
            </SelectTrigger>

            <SelectContent>
              {roles.map((role) => (
                <SelectItem
                  key={role.id}
                  value={role.id.toString()}
                  className="cursor-pointer"
                >
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={handleSave}
            disabled={selectedRoleId === null || loadingPermissions || saving}
            className="cursor-pointer"
          >
            <Save className="mr-2 h-4 w-4" />

            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {loadingRoles ? (
          <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            Loading roles...
          </div>
        ) : roles.length === 0 ? (
          <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            No roles found.
          </div>
        ) : loadingPermissions ? (
          <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            Loading permissions...
          </div>
        ) : (
          <RolePermissionGrid
            menus={menus}
            permissions={pendingPermissions}
            onPermissionChange={handlePermissionChange}
          />
        )}
      </div>
    </div>
  );
}
