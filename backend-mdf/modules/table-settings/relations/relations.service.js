const db = require("../../../config/db");

async function getEntityRelations(entityId) {
  const result = await db.query(
    `
    SELECT
      r.relation_id,
      r.relation_group_id,
      r.root_entity_id,
      r.from_entity_id,
      r.to_entity_id,
      r.from_field,
      r.to_field,
      r.alias,
      r.join_type,

      fe.entity_name AS from_entity,
      te.entity_name AS to_entity

    FROM mdf_entity_field_relations r

    JOIN mdf_entities fe
      ON fe.entity_id = r.from_entity_id

    JOIN mdf_entities te
      ON te.entity_id = r.to_entity_id

    WHERE r.root_entity_id = $1

    ORDER BY
      r.relation_group_id,
      r.relation_id
  `,
    [entityId],
  );

  return result.rows;
}

const createRelation = async ({
  root_entity_id,
  relation_group_id,
  from_entity_id,
  to_entity_id,
  alias,
  join_type,
  conditions,
}) => {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const results = [];

    for (const condition of conditions) {
      const { rows } = await client.query(
        `
          INSERT INTO mdf_entity_field_relations (
            root_entity_id,
            relation_group_id,
            from_entity_id,
            from_field,
            to_entity_id,
            to_field,
            alias,
            join_type
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING *
        `,
        [
          root_entity_id,
          relation_group_id,
          from_entity_id,
          condition.from_field,
          to_entity_id,
          condition.to_field,
          alias,
          join_type,
        ],
      );

      results.push(rows[0]);
    }

    await client.query("COMMIT");

    return results;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const updateRelation = async (relationId, data) => {
  const {
    root_entity_id,
    from_entity_id,
    to_entity_id,
    alias,
    join_type,
    conditions,
  } = data;

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Hapus semua condition lama dalam relation group
    await client.query(
      `
        DELETE FROM mdf_entity_field_relations
        WHERE relation_group_id = $1
      `,
      [relationId],
    );

    const results = [];

    // Insert ulang seluruh condition
    for (const condition of conditions) {
      const { rows } = await client.query(
        `
          INSERT INTO mdf_entity_field_relations (
            root_entity_id,
            relation_group_id,
            from_entity_id,
            from_field,
            to_entity_id,
            to_field,
            alias,
            join_type
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING *
        `,
        [
          root_entity_id,
          relationId,
          from_entity_id,
          condition.from_field,
          to_entity_id,
          condition.to_field,
          alias,
          join_type,
        ],
      );

      results.push(rows[0]);
    }

    await client.query("COMMIT");

    return results;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/**
 * DELETE RELATION GROUP
 *
 * Menghapus semua relation yang memiliki
 * relation_group_id yang sama.
 */
const deleteRelation = async (relationGroupId) => {
  const { rows } = await db.query(
    `
      DELETE FROM mdf_entity_field_relations
      WHERE relation_group_id = $1
      RETURNING *
    `,
    [relationGroupId],
  );

  return rows;
};

module.exports = {
  getEntityRelations,
  createRelation,
  updateRelation,
  deleteRelation,
};
