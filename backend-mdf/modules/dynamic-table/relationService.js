// const db = require("../../config/db");

// async function getEntityRelations(entityId) {
//   const result = await db.query(
//     `
//       SELECT
//         r.relation_id,
//         r.relation_group_id,
//         r.from_entity_id,
//         fe.entity_name AS from_entity,
//         r.from_field,
//         r.to_entity_id,
//         te.entity_name AS to_entity,
//         r.to_field,
//         r.alias,
//         r.join_type
//       FROM mdf_entity_field_relations r
//       INNER JOIN mdf_entities fe
//         ON r.from_entity_id = fe.entity_id
//       INNER JOIN mdf_entities te
//         ON r.to_entity_id = te.entity_id
//       WHERE r.from_entity_id = $1
//       ORDER BY
//         r.relation_group_id,
//         r.relation_id
//     `,
//     [entityId],
//   );

//   return result.rows;
// }

// function groupEntityRelations(relations) {
//   const groups = new Map();

//   for (const relation of relations) {
//     const groupId = relation.relation_group_id;

//     if (!groups.has(groupId)) {
//       groups.set(groupId, {
//         relation_group_id: groupId,
//         from_entity_id: relation.from_entity_id,
//         from_entity: relation.from_entity,
//         to_entity_id: relation.to_entity_id,
//         to_entity: relation.to_entity,
//         alias: relation.alias,
//         join_type: relation.join_type,
//         conditions: [],
//       });
//     }

//     groups.get(groupId).conditions.push({
//       from_field: relation.from_field,
//       to_field: relation.to_field,
//     });
//   }

//   return Array.from(groups.values());
// }

// function buildRelationJoins(groups, baseTable) {
//   const joins = [];

//   for (const group of groups) {
//     const tableName = `mdf_${group.to_entity}`;
//     const alias = group.alias || group.to_entity;

//     const conditions = group.conditions.map((condition) => {
//       return `"${baseTable}"."${condition.from_field}" = "${alias}"."${condition.to_field}"`;
//     });

//     joins.push(
//       `${group.join_type} JOIN "${tableName}" AS "${alias}" ON ${conditions.join(" AND ")}`,
//     );
//   }

//   return joins.join(" ");
// }

// module.exports = {
//   getEntityRelations,
//   groupEntityRelations,
//   buildRelationJoins,
// };

const db = require("../../config/db");

/**
 * Get direct relations from one entity.
 */
async function getEntityRelations(entityId) {
  const result = await db.query(
    `
      SELECT
        r.relation_id,
        r.relation_group_id,
        r.from_entity_id,
        fe.entity_name AS from_entity,
        r.from_field,
        r.to_entity_id,
        te.entity_name AS to_entity,
        r.to_field,
        r.alias,
        r.join_type
      FROM mdf_entity_field_relations r
      INNER JOIN mdf_entities fe
        ON r.from_entity_id = fe.entity_id
      INNER JOIN mdf_entities te
        ON r.to_entity_id = te.entity_id
      WHERE r.from_entity_id = $1
      ORDER BY
        r.relation_group_id,
        r.relation_id
    `,
    [entityId],
  );

  return result.rows;
}

/**
 * Group relations by relation_group_id.
 *
 * Example:
 *
 * relation_group_id = 10
 *   personal.department_id -> department.id
 *   personal.company_id    -> department.company_id
 *
 * becomes one JOIN with multiple ON conditions.
 */
function groupEntityRelations(relations) {
  const groups = new Map();

  for (const relation of relations) {
    const groupId = relation.relation_group_id;

    if (!groups.has(groupId)) {
      groups.set(groupId, {
        relation_group_id: groupId,
        from_entity_id: relation.from_entity_id,
        from_entity: relation.from_entity,
        to_entity_id: relation.to_entity_id,
        to_entity: relation.to_entity,
        alias: relation.alias,
        join_type: relation.join_type,
        conditions: [],
      });
    }

    groups.get(groupId).conditions.push({
      from_field: relation.from_field,
      to_field: relation.to_field,
    });
  }

  return Array.from(groups.values());
}

/**
 * Build direct relation JOINs.
 *
 * This function is kept for compatibility with the existing code.
 */
function buildRelationJoins(groups, baseTable) {
  const joins = [];

  for (const group of groups) {
    const tableName = `mdf_${group.to_entity}`;
    const alias = group.alias || group.to_entity;

    const conditions = group.conditions.map((condition) => {
      return `"${baseTable}"."${condition.from_field}" = "${alias}"."${condition.to_field}"`;
    });

    joins.push(
      `${group.join_type} JOIN "${tableName}" AS "${alias}" ON ${conditions.join(
        " AND ",
      )}`,
    );
  }

  return joins.join(" ");
}

/**
 * Get all relation paths starting from the main entity.
 *
 * Example:
 *
 * personal
 *   -> department
 *   -> department.company
 *
 * Result:
 *
 * personal.department
 * personal.department.company
 */
async function getRelationGraph(entityId) {
  const graph = [];

  const visited = new Set();

  async function walk(currentEntityId, currentPath, parentAlias) {
    const relations = await getEntityRelations(currentEntityId);

    for (const relation of relations) {
      const relationKey = `${currentEntityId}:${relation.relation_id}`;

      /**
       * Prevent circular relations.
       */
      if (visited.has(relationKey)) {
        continue;
      }

      visited.add(relationKey);

      const relationName = relation.alias || relation.to_entity;

      const path = currentPath
        ? `${currentPath}.${relationName}`
        : relationName;

      /**
       * Alias must be unique inside one SQL query.
       *
       * Example:
       *
       * department
       * department_company
       * department_company_country
       */
      const alias = path.replace(/[^a-zA-Z0-9_]/g, "_");

      const tableName = `mdf_${relation.to_entity}`;

      const node = {
        relation_id: relation.relation_id,
        relation_group_id: relation.relation_group_id,

        from_entity_id: relation.from_entity_id,
        from_entity: relation.from_entity,

        to_entity_id: relation.to_entity_id,
        to_entity: relation.to_entity,

        relation_name: relationName,

        path,

        alias,

        table_name: tableName,

        parent_alias: parentAlias,

        from_field: relation.from_field,
        to_field: relation.to_field,

        join_type: relation.join_type || "LEFT",
      };

      graph.push(node);

      /**
       * Continue traversing from the related entity.
       *
       * This is what turns direct relations into a relation graph.
       */
      await walk(relation.to_entity_id, path, alias);
    }
  }

  await walk(entityId, "", null);

  return graph;
}

/**
 * Build JOIN SQL from relation graph.
 *
 * Example:
 *
 * FROM "mdf_personal"
 *
 * LEFT JOIN "mdf_department" AS "department"
 *   ON "mdf_personal"."department_id" = "department"."id"
 *
 * LEFT JOIN "mdf_company" AS "department_company"
 *   ON "department"."company_id" = "department_company"."id"
 */
function buildRelationGraphJoins(graph, baseTable) {
  const joins = [];

  const grouped = new Map();

  for (const relation of graph) {
    const key = [
      relation.alias,
      relation.table_name,
      relation.parent_alias || baseTable,
      relation.join_type,
    ].join("|");

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...relation,
        conditions: [],
      });
    }

    grouped.get(key).conditions.push({
      from_field: relation.from_field,
      to_field: relation.to_field,
    });
  }

  for (const relation of grouped.values()) {
    const leftAlias = relation.parent_alias || baseTable;

    const conditions = relation.conditions.map((condition) => {
      return `"${leftAlias}"."${condition.from_field}" = "${relation.alias}"."${condition.to_field}"`;
    });

    joins.push(
      `${relation.join_type} JOIN "${relation.table_name}" AS "${relation.alias}" ON ${conditions.join(
        " AND ",
      )}`,
    );
  }

  return joins.join(" ");
}

/**
 * Find relation node by path.
 *
 * Example:
 *
 * getRelationByPath(graph, "department.company")
 */
function getRelationByPath(graph, path) {
  return graph.find((relation) => relation.path === path) || null;
}

module.exports = {
  getEntityRelations,
  groupEntityRelations,
  buildRelationJoins,

  getRelationGraph,
  buildRelationGraphJoins,
  getRelationByPath,
};
