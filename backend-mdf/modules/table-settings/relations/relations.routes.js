const express = require("express");
const router = express.Router();

const auth = require("../../../middleware/auth");

const relationsController = require("./relations.controller");

router.get("/:entityId/list", relationsController.getEntityRelations);
router.put("/:relationId/update", auth, relationsController.updateRelation);
router.delete("/:relationId/delete", auth, relationsController.deleteRelation);
router.post("/save", auth, relationsController.createRelation);

module.exports = router;
