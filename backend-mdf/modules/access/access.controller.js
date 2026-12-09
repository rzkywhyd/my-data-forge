const accessService = require("./access.service");

// Mengambil effective access entity berdasarkan user yang sedang login.
const getEffectiveAccess = async (req, res) => {
  try {
    const userId = req.user.id;

    const access = await accessService.getEffectiveAccess(userId);

    return res.status(200).json({
      success: true,
      message: "Effective access retrieved successfully",
      data: access,
    });
  } catch (error) {
    console.error("GET EFFECTIVE ACCESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve effective access",
    });
  }
};

// Mengambil seluruh role.
const getRoles = async (req, res) => {
  try {
    const roles = await accessService.getRoles();

    return res.status(200).json({
      success: true,
      message: "Roles retrieved successfully",
      data: roles,
    });
  } catch (error) {
    console.error("GET ROLES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve roles",
    });
  }
};

// Mengambil menu dan permission berdasarkan role.
const getRoleMenuPermissions = async (req, res) => {
  try {
    const roleId = Number(req.params.roleId);

    if (!Number.isInteger(roleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role ID",
      });
    }

    const data = await accessService.getRoleMenuPermissions(roleId);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Role menu permissions retrieved successfully",
      data,
    });
  } catch (error) {
    console.error("GET ROLE MENU PERMISSIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve role menu permissions",
    });
  }
};

// Menyimpan permission menu berdasarkan role.
const updateRoleMenuPermissions = async (req, res) => {
  try {
    const roleId = Number(req.params.roleId);

    if (!Number.isInteger(roleId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role ID",
      });
    }

    const { permissions } = req.body;

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: "Permissions must be an array",
      });
    }

    const data = await accessService.updateRoleMenuPermissions(
      roleId,
      permissions,
    );

    return res.status(200).json({
      success: true,
      message: "Role menu permissions updated successfully",
      data,
    });
  } catch (error) {
    console.error("UPDATE ROLE MENU PERMISSIONS ERROR:", error);

    const statusCode = error.statusCode ?? 500;

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? "Failed to update role menu permissions"
          : error.message,
    });
  }
};

module.exports = {
  getEffectiveAccess,
  getRoles,
  getRoleMenuPermissions,
  updateRoleMenuPermissions,
};
