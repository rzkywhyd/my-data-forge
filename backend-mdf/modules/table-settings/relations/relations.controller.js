const relationsService = require("./relations.service");

async function getEntityRelations(req, res) {
  try {
    const entityId = Number(req.params.entityId);

    if (!Number.isInteger(entityId) || entityId <= 0) {
      return res.status(400).json({
        message: "Invalid entity ID",
      });
    }

    const rows = await relationsService.getEntityRelations(entityId);

    // console.log("getEntityRelations result", rows);

    const relationMap = new Map();

    for (const row of rows) {
      const groupId = String(row.relation_group_id);

      if (!relationMap.has(groupId)) {
        relationMap.set(groupId, {
          id: groupId,
          name: row.alias || row.to_entity,
          relatedEntity: row.to_entity,
          joinType: row.join_type,
          enabled: true,

          // TAMBAHKAN INI
          from_entity_id: Number(row.from_entity_id),
          from_entity: row.from_entity,

          conditions: [],
        });
      }

      relationMap.get(groupId).conditions.push({
        id: String(row.relation_id),
        sourceField: row.from_field,
        targetField: row.to_field,
        operator: "=",
      });
    }

    const relations = Array.from(relationMap.values());

    return res.status(200).json(relations);
  } catch (error) {
    console.error("Error getting entity relations:", error);

    return res.status(500).json({
      message: "Failed to get entity relations",
    });
  }
}

const createRelation = async (req, res) => {
  try {
    const {
      root_entity_id,
      relation_group_id,
      from_entity_id,
      to_entity_id,
      alias,
      join_type,
      conditions,
    } = req.body;

    if (
      !relation_group_id ||
      !from_entity_id ||
      !to_entity_id ||
      !join_type ||
      !Array.isArray(conditions) ||
      conditions.length === 0
    ) {
      return res.status(400).json({
        message: "Required fields are missing",
      });
    }

    for (const condition of conditions) {
      if (!condition.from_field || !condition.to_field) {
        return res.status(400).json({
          message: "Relation condition fields are missing",
        });
      }
    }

    const relation = await relationsService.createRelation({
      root_entity_id,
      relation_group_id,
      from_entity_id,
      to_entity_id,
      alias: alias ?? null,
      join_type,
      conditions,
    });

    return res.status(201).json({
      success: true,
      data: relation,
    });
  } catch (error) {
    console.error("CREATE RELATION ERROR:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

const updateRelation = async (req, res) => {
  try {
    const { relationId } = req.params;

    const {
      root_entity_id,
      from_entity_id,
      to_entity_id,
      alias,
      join_type,
      conditions,
    } = req.body;

    if (!relationId) {
      return res.status(400).json({
        message: "Relation ID is required",
      });
    }

    if (
      !from_entity_id ||
      !to_entity_id ||
      !join_type ||
      !Array.isArray(conditions) ||
      conditions.length === 0
    ) {
      return res.status(400).json({
        message: "Required relation fields are missing",
      });
    }

    for (const condition of conditions) {
      if (!condition.from_field || !condition.to_field) {
        return res.status(400).json({
          message: "Relation condition fields are missing",
        });
      }
    }

    const updatedRelation = await relationsService.updateRelation(relationId, {
      root_entity_id,
      from_entity_id,
      to_entity_id,
      alias: alias ?? null,
      join_type,
      conditions,
    });

    if (!updatedRelation) {
      return res.status(404).json({
        message: "Relation not found",
      });
    }

    return res.status(200).json({
      message: "Relation updated successfully",
      data: updatedRelation,
    });
  } catch (error) {
    console.error("UPDATE RELATION ERROR:", error);

    return res.status(500).json({
      message: "Failed to update relation",
      error: error.message,
    });
  }
};

/**
 * DELETE RELATION
 */
const deleteRelation = async (req, res) => {
  try {
    const relationId = Number(req.params.relationId);

    if (!Number.isInteger(relationId) || relationId <= 0) {
      return res.status(400).json({
        message: "Invalid relation ID",
      });
    }

    await relationsService.deleteRelation(relationId);

    return res.status(200).json({
      success: true,
      message: "Relation deleted successfully",
    });
  } catch (error) {
    console.error("DELETE RELATION ERROR:", error);

    return res.status(500).json({
      message: "Failed to delete relation",
    });
  }
};

module.exports = {
  getEntityRelations,
  createRelation,
  updateRelation,
  deleteRelation,
};
