const db = require("../../config/db");

// Mengambil role yang dimiliki oleh user.
const getUserRole = async (userId) => {
  const query = `
    SELECT
      ur.role_id
    FROM
      mdf_user_roles ur
    WHERE
      ur.user_id = $1
  `;

  const result = await db.query(query, [userId]);

  return result.rows.length > 0 ? result.rows[0] : null;
};

// Mengambil access entity berdasarkan role.
const getRoleEntityAccess = async (roleId) => {
  const query = `
    SELECT
      ra.entity_id,
      ra.can_view,
      ra.can_create,
      ra.can_edit,
      ra.can_delete,
      ra.can_export
    FROM
      mdf_role_entity_access ra
    WHERE
      ra.role_id = $1
  `;

  const result = await db.query(query, [roleId]);

  return result.rows;
};

// Mengambil override access entity berdasarkan user.
const getUserEntityAccess = async (userId) => {
  const query = `
    SELECT
      ua.entity_id,
      ua.can_view,
      ua.can_create,
      ua.can_edit,
      ua.can_delete,
      ua.can_export
    FROM
      mdf_user_entity_access ua
    WHERE
      ua.user_id = $1
  `;

  const result = await db.query(query, [userId]);

  return result.rows;
};

// Menggabungkan role access dan user override menjadi effective access.
const getEffectiveAccess = async (userId) => {
  const userRole = await getUserRole(userId);

  if (!userRole) {
    return [];
  }

  const roleId = userRole.role_id;

  const roleAccess = await getRoleEntityAccess(roleId);
  const userAccess = await getUserEntityAccess(userId);

  const result = [];

  roleAccess.forEach((role) => {
    const user = userAccess.find(
      (access) => access.entity_id === role.entity_id,
    );

    result.push({
      entity_id: role.entity_id,
      can_view:
        user && user.can_view !== null
          ? user.can_view
          : (role.can_view ?? false),
      can_create:
        user && user.can_create !== null
          ? user.can_create
          : (role.can_create ?? false),
      can_edit:
        user && user.can_edit !== null
          ? user.can_edit
          : (role.can_edit ?? false),
      can_delete:
        user && user.can_delete !== null
          ? user.can_delete
          : (role.can_delete ?? false),
      can_export:
        user && user.can_export !== null
          ? user.can_export
          : (role.can_export ?? false),
    });
  });

  return result;
};

// Mengambil seluruh role untuk Access Management.
const getRoles = async () => {
  const query = `
    SELECT
      id,
      name
    FROM
      mdf_roles
    ORDER BY
      id
  `;

  const result = await db.query(query);

  return result.rows;
};

// Mengambil menu dan permission berdasarkan role.
const getRoleMenuPermissions = async (roleId) => {
  const roleQuery = `
    SELECT
      id,
      name
    FROM
      mdf_roles
    WHERE
      id = $1
  `;

  const roleResult = await db.query(roleQuery, [roleId]);

  if (roleResult.rows.length === 0) {
    return null;
  }

  const query = `
    SELECT
      m.id AS menu_id,
      m.name AS menu_name,
      m.path AS menu_path,
      m.icon AS menu_icon,
      m.parent_id,
      m.sort_order,
      p.id AS permission_id,
      p.key AS permission_key,
      p.description AS permission_description,
      COALESCE(rp.allowed, false) AS allowed
    FROM
      mdf_menus m
    CROSS JOIN
      mdf_permissions p
    LEFT JOIN
      mdf_role_permissions rp
        ON rp.menu_id = m.id
        AND rp.permission_id = p.id
        AND rp.role_id = $1
    WHERE
      m.is_active = true
      AND NOT EXISTS (
        SELECT 1
        FROM mdf_menus child
        WHERE
          child.parent_id = m.id
          AND child.is_active = true
      )
    ORDER BY
      m.sort_order,
      p.id
  `;

  const result = await db.query(query, [roleId]);

  const menuMap = new Map();

  result.rows.forEach((row) => {
    if (!menuMap.has(row.menu_id)) {
      menuMap.set(row.menu_id, {
        menu: {
          id: row.menu_id,
          name: row.menu_name,
          path: row.menu_path,
          icon: row.menu_icon,
          parent_id: row.parent_id,
          sort_order: row.sort_order,
        },
        permissions: [],
        access: [],
      });
    }

    const menu = menuMap.get(row.menu_id);

    menu.permissions.push({
      id: row.permission_id,
      key: row.permission_key,
      description: row.permission_description,
      resource: row.permission_resource,
      action: row.permission_action,
    });

    menu.access.push({
      menu_id: row.menu_id,
      permission_id: row.permission_id,
      allowed: row.allowed,
    });
  });

  return {
    role: roleResult.rows[0],
    menus: Array.from(menuMap.values()),
  };
};

// Menyimpan perubahan permission menu berdasarkan role.
const updateRoleMenuPermissions = async (roleId, permissions) => {
  if (!Array.isArray(permissions)) {
    const error = new Error("Permissions must be an array");
    error.statusCode = 400;
    throw error;
  }

  const roleQuery = `
    SELECT
      id
    FROM
      mdf_roles
    WHERE
      id = $1
  `;

  const roleResult = await db.query(roleQuery, [roleId]);

  if (roleResult.rows.length === 0) {
    const error = new Error("Role not found");
    error.statusCode = 404;
    throw error;
  }

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    for (const permission of permissions) {
      if (
        !Number.isInteger(permission.menu_id) ||
        !Number.isInteger(permission.permission_id) ||
        typeof permission.allowed !== "boolean"
      ) {
        continue;
      }

      const menuQuery = `
        SELECT
          m.id
        FROM
          mdf_menus m
        WHERE
          m.id = $1
          AND m.is_active = true
          AND NOT EXISTS (
            SELECT 1
            FROM mdf_menus child
            WHERE
              child.parent_id = m.id
              AND child.is_active = true
          )
      `;

      const menuResult = await client.query(menuQuery, [permission.menu_id]);

      if (menuResult.rows.length === 0) {
        continue;
      }

      const permissionQuery = `
        SELECT
          id
        FROM
          mdf_permissions
        WHERE
          id = $1
      `;

      const permissionResult = await client.query(permissionQuery, [
        permission.permission_id,
      ]);

      if (permissionResult.rows.length === 0) {
        continue;
      }

      const query = `
        INSERT INTO mdf_role_permissions
          (role_id, permission_id, allowed, menu_id)
        VALUES
          ($1, $2, $3, $4)
        ON CONFLICT (role_id, permission_id, menu_id)
        DO UPDATE SET
          allowed = EXCLUDED.allowed
      `;

      await client.query(query, [
        roleId,
        permission.permission_id,
        permission.allowed,
        permission.menu_id,
      ]);
    }

    await client.query("COMMIT");

    return permissions;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  getEffectiveAccess,
  getRoles,
  getRoleMenuPermissions,
  updateRoleMenuPermissions,
};
