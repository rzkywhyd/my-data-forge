const express = require("express");
const router = express.Router();

const auth = require("../../middleware/auth");
const accessController = require("./access.controller");

// Existing: mengambil effective entity access user yang login.
router.get("/list", auth, accessController.getEffectiveAccess);

// Mengambil seluruh role.
router.get("/roles", auth, accessController.getRoles);

// Mengambil menu dan permission berdasarkan role.
router.get("/roles/:roleId", auth, accessController.getRoleMenuPermissions);

// Menyimpan perubahan permission menu berdasarkan role.
router.put(
  "/roles/:roleId/permissions",
  auth,
  accessController.updateRoleMenuPermissions,
);

module.exports = router;
