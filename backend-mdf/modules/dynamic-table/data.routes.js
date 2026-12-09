// const express = require("express");
// const router = express.Router();
// const db = require("../../config/db");
// const auth = require("../../middleware/auth");

// const {
//   applyFixedFilters,
//   applyDefaultFilters,
//   applyUserFilters,
//   applyOperator,
//   addParam,
//   toAllowedSet,
//   buildUserFilterMap,
//   safeField,
// } = require("./filterEngine");

// const {
//   getRelationGraph,
//   buildRelationGraphJoins,
// } = require("./relationService");

// // ============================================================
// // HELPERS
// // ============================================================

// /**
//  * Validasi identifier PostgreSQL.
//  *
//  * Hanya mengizinkan:
//  * - huruf
//  * - angka
//  * - underscore
//  */
// function sanitizeIdentifier(value) {
//   if (typeof value !== "string") {
//     return null;
//   }

//   const cleaned = value.replace(/[^a-zA-Z0-9_]/g, "");

//   return cleaned || null;
// }

// /**
//  * Quote PostgreSQL identifier.
//  */
// function quoteIdentifier(value) {
//   const safe = sanitizeIdentifier(value);

//   if (!safe) {
//     return null;
//   }

//   return `"${safe}"`;
// }

// // ============================================================
// // GET DB FILTERS
// // ============================================================

// async function getDbFilters(entityId) {
//   const result = await db.query(
//     `
//       SELECT
//         field_name,
//         operator,
//         value,
//         filter_type
//       FROM mdf_entity_filters
//       WHERE entity_id = $1
//         AND is_active = true
//     `,
//     [entityId],
//   );

//   return result.rows;
// }

// // ============================================================
// // GET ALLOWED FIELDS
// // ============================================================

// async function getAllowedFields(entityId) {
//   const result = await db.query(
//     `
//       SELECT
//         f.field_name
//       FROM mdf_entity_table_columns c
//       INNER JOIN mdf_entity_fields f
//         ON f.field_id = c.field_id
//       WHERE c.entity_id = $1
//         AND f.entity_id = $1
//     `,
//     [entityId],
//   );

//   return new Set(result.rows.map((row) => row.field_name));
// }

// // ============================================================
// // GET ENTITY TABLE
// // ============================================================

// async function getEntityTable(entityId) {
//   const result = await db.query(
//     `
//       SELECT
//         table_name
//       FROM mdf_entities
//       WHERE entity_id = $1
//       LIMIT 1
//     `,
//     [entityId],
//   );

//   if (result.rows.length === 0) {
//     return null;
//   }

//   return sanitizeIdentifier(result.rows[0].table_name);
// }

// // ============================================================
// // RELATION COLUMN RESOLVER
// // ============================================================

// /**
//  * Membuat map entity_id -> relation.
//  *
//  * Contoh:
//  *
//  * entity 3 -> Departments
//  * entity 1 -> Departments.Users
//  *
//  * Catatan:
//  * Saat ini satu entity target diasumsikan memiliki satu path
//  * dalam relation graph.
//  */
// function buildRelationByEntityId(relationGraph) {
//   const relationByEntityId = new Map();

//   for (const relation of relationGraph) {
//     const entityId = Number(relation.to_entity_id);

//     if (!relationByEntityId.has(entityId)) {
//       relationByEntityId.set(entityId, relation);
//     }
//   }

//   return relationByEntityId;
// }

// /**
//  * Resolve sebuah column ke SQL expression.
//  *
//  * Main:
//  *   id
//  *   name
//  *
//  * Relation:
//  *   Departments.id
//  *   Departments.name
//  *
//  * Nested relation:
//  *   Departments.Users.name
//  */
// function resolveColumnExpression(
//   column,
//   entityId,
//   quotedTableName,
//   relationByEntityId,
// ) {
//   const quotedField = quoteIdentifier(column.field_name);

//   if (!quotedField) {
//     return null;
//   }

//   const fieldEntityId = Number(column.field_entity_id);

//   // ----------------------------------------------------------
//   // MAIN ENTITY
//   // ----------------------------------------------------------

//   if (fieldEntityId === Number(entityId)) {
//     return {
//       expression: `${quotedTableName}.${quotedField}`,
//       key: column.field_name,
//       isRelation: false,
//       relation: null,
//     };
//   }

//   // ----------------------------------------------------------
//   // RELATION ENTITY
//   // ----------------------------------------------------------

//   const relation = relationByEntityId.get(fieldEntityId);

//   if (!relation) {
//     console.warn("Relation tidak ditemukan untuk field:", {
//       field_id: column.field_id,
//       field_name: column.field_name,
//       field_entity_id: fieldEntityId,
//     });

//     return null;
//   }

//   const quotedAlias = quoteIdentifier(relation.alias);

//   if (!quotedAlias) {
//     return null;
//   }

//   const key = `${relation.path}.${column.field_name}`;

//   return {
//     expression: `${quotedAlias}.${quotedField}`,
//     key,
//     isRelation: true,
//     relation,
//   };
// }

// // ============================================================
// // MAIN DATA API
// // ============================================================

// // router.post("/", auth, async (req, res) => {
// //   try {
// //     const {
// //       entityId,
// //       startRow = 0,
// //       endRow = 100,
// //       sortModel = [],
// //       filterModel = {},
// //     } = req.body;

// //     // ========================================================
// //     // VALIDATION
// //     // ========================================================

// //     if (!entityId) {
// //       return res.status(400).json({
// //         message: "entityId wajib diisi",
// //       });
// //     }

// //     const parsedStartRow = Number(startRow);
// //     const parsedEndRow = Number(endRow);

// //     const safeStartRow =
// //       Number.isFinite(parsedStartRow) && parsedStartRow >= 0
// //         ? Math.floor(parsedStartRow)
// //         : 0;

// //     const safeEndRow =
// //       Number.isFinite(parsedEndRow) && parsedEndRow > safeStartRow
// //         ? Math.floor(parsedEndRow)
// //         : safeStartRow + 100;

// //     const limit = Math.min(safeEndRow - safeStartRow, 500);

// //     // ========================================================
// //     // TABLE
// //     // ========================================================

// //     const tableName = await getEntityTable(entityId);

// //     if (!tableName) {
// //       return res.status(404).json({
// //         message: "Entity not found",
// //       });
// //     }

// //     const quotedTableName = quoteIdentifier(tableName);

// //     if (!quotedTableName) {
// //       return res.status(400).json({
// //         message: "Invalid table name",
// //       });
// //     }

// //     // ========================================================
// //     // RELATIONS
// //     // ========================================================

// //     const relationGraph = await getRelationGraph(entityId);

// //     const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

// //     // console.log("=== RELATION GRAPH ===");
// //     // console.dir(relationGraph, {
// //     //   depth: null,
// //     // });

// //     // console.log("=== RELATION SQL ===");
// //     // console.log(relationSQL);

// //     // console.log("=== RELATION FIELD MAP ===");

// //     // for (const relation of relationGraph) {
// //     //   console.log({
// //     //     path: relation.path,
// //     //     alias: relation.alias,
// //     //     table: relation.table_name,
// //     //     parentAlias: relation.parent_alias,
// //     //   });
// //     // }

// //     // ========================================================
// //     // COLUMNS
// //     // ========================================================

// //     const columnsResult = await db.query(
// //       `
// //         SELECT
// //           c.*,
// //           f.field_id,
// //           f.entity_id AS field_entity_id,
// //           f.field_name,
// //           f.field_label,
// //           f.is_sortable,
// //           f.is_filterable,
// //           f.is_visible_default,
// //           e.entity_name AS field_entity_name,
// //           isc.data_type
// //         FROM mdf_entity_table_columns c

// //         INNER JOIN mdf_entity_fields f
// //           ON f.field_id = c.field_id

// //         INNER JOIN mdf_entities e
// //           ON e.entity_id = f.entity_id

// //         LEFT JOIN information_schema.columns isc
// //           ON isc.table_name = (
// //             SELECT table_name
// //             FROM mdf_entities
// //             WHERE entity_id = f.entity_id
// //             LIMIT 1
// //           )
// //           AND isc.column_name = f.field_name

// //         WHERE c.entity_id = $1

// //         ORDER BY c.display_order ASC
// //       `,
// //       [entityId],
// //     );

// //     const safeColumns = columnsResult.rows;

// //     // console.log("=== SAFE COLUMNS ===");

// //     // console.table(
// //     //   safeColumns.map((column) => ({
// //     //     field_id: column.field_id,
// //     //     setting_entity_id: column.entity_id,
// //     //     field_entity_id: column.field_entity_id,
// //     //     field_entity_name: column.field_entity_name,
// //     //     field_name: column.field_name,
// //     //     field_label: column.field_label,
// //     //     display_order: column.display_order,
// //     //     is_visible: column.is_visible,
// //     //   })),
// //     // );

// //     if (safeColumns.length === 0) {
// //       return res.status(200).json({
// //         columns: [],
// //         rows: [],
// //         total: 0,
// //         defaultFilters: [],
// //       });
// //     }

// //     // ========================================================
// //     // RELATION MAP
// //     // ========================================================

// //     const relationByEntityId = buildRelationByEntityId(relationGraph);

// //     // ========================================================
// //     // COLUMN DEFINITIONS
// //     // ========================================================

// //     const resolvedColumns = safeColumns
// //       .map((column) =>
// //         resolveColumnExpression(
// //           column,
// //           entityId,
// //           quotedTableName,
// //           relationByEntityId,
// //         ),
// //       )
// //       .filter((column) => column !== null);

// //     const responseColumns = safeColumns.map((column) => {
// //       const resolved = resolveColumnExpression(
// //         column,
// //         entityId,
// //         quotedTableName,
// //         relationByEntityId,
// //       );

// //       return {
// //         ...column,
// //         field_key: resolved?.key ?? column.field_name,
// //       };
// //     });

// //     // console.log("=== RESOLVED COLUMNS ===");

// //     // console.table(
// //     //   resolvedColumns.map((column) => ({
// //     //     key: column.key,
// //     //     expression: column.expression,
// //     //     isRelation: column.isRelation,
// //     //     relationPath: column.relation?.path ?? null,
// //     //   })),
// //     // );

// //     // ========================================================
// //     // SELECT COLUMNS
// //     // ========================================================

// //     const columnList = resolvedColumns
// //       .map((column) => {
// //         if (!column.isRelation) {
// //           return column.expression;
// //         }

// //         return `${column.expression} AS "${column.key}"`;
// //       })
// //       .join(", ");

// //     // ========================================================
// //     // ALLOWED MAIN FIELDS
// //     // ========================================================

// //     const allowed = new Set(
// //       safeColumns
// //         .filter((column) => Number(column.field_entity_id) === Number(entityId))
// //         .map((column) => column.field_name),
// //     );

// //     // ========================================================
// //     // FILTER CONFIG
// //     // ========================================================

// //     const dbFilters = await getDbFilters(entityId);

// //     const where = [];
// //     const params = [];

// //     const userFilterMap = new Set(Object.keys(filterModel || {}));

// //     // ========================================================
// //     // FIXED FILTER
// //     // ========================================================

// //     applyFixedFilters(dbFilters, allowed, where, params);

// //     // ========================================================
// //     // DEFAULT FILTER
// //     // ========================================================

// //     applyDefaultFilters(dbFilters, allowed, userFilterMap, where, params);

// //     // ========================================================
// //     // USER FILTER
// //     // ========================================================

// //     applyUserFilters(filterModel, allowed, where, params);

// //     // ========================================================
// //     // WHERE
// //     // ========================================================

// //     const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

// //     // ========================================================
// //     // SORT
// //     // ========================================================

// //     let orderSQL = "";

// //     if (Array.isArray(sortModel) && sortModel.length > 0) {
// //       const sortParts = sortModel
// //         .filter(
// //           (sort) =>
// //             sort && typeof sort.colId === "string" && allowed.has(sort.colId),
// //         )
// //         .map((sort) => {
// //           const column = quoteIdentifier(sort.colId);

// //           if (!column) {
// //             return null;
// //           }

// //           const direction = sort.sort === "asc" ? "ASC" : "DESC";

// //           return `${quotedTableName}.${column} ${direction}`;
// //         })
// //         .filter((part) => part !== null);

// //       if (sortParts.length > 0) {
// //         orderSQL = `ORDER BY ${sortParts.join(", ")}`;
// //       }
// //     }

// //     // ========================================================
// //     // DEFAULT SORT
// //     // ========================================================

// //     if (!orderSQL) {
// //       orderSQL = "ORDER BY 1";
// //     }

// //     // ========================================================
// //     // PAGINATION PARAMETERS
// //     // ========================================================

// //     const limitPlaceholder = `$${params.length + 1}`;

// //     const offsetPlaceholder = `$${params.length + 2}`;

// //     const dataParams = [...params, limit, safeStartRow];

// //     // ========================================================
// //     // DATA QUERY
// //     // ========================================================

// //     const dataSQL = `
// //       SELECT ${columnList}

// //       FROM ${quotedTableName}

// //       ${relationSQL}

// //       ${whereSQL}

// //       ${orderSQL}

// //       LIMIT ${limitPlaceholder}
// //       OFFSET ${offsetPlaceholder}
// //     `;

// //     console.log("DATA SQL:", dataSQL);
// //     console.log("DATA PARAMS:", dataParams);

// //     const rowsResult = await db.query(dataSQL, dataParams);

// //     // ========================================================
// //     // FIRST ROW DEBUG
// //     // ========================================================

// //     // console.log("=== FIRST ROW ===");

// //     console.dir(rowsResult.rows[0], {
// //       depth: null,
// //     });

// //     // ========================================================
// //     // COUNT QUERY
// //     // ========================================================

// //     const countSQL = `
// //       SELECT COUNT(*) AS total

// //       FROM ${quotedTableName}

// //       ${relationSQL}

// //       ${whereSQL}
// //     `;

// //     const countResult = await db.query(countSQL, params);

// //     const total = Number(countResult.rows[0]?.total || 0);

// //     // ========================================================
// //     // RESPONSE
// //     // ========================================================

// //     return res.status(200).json({
// //       columns: responseColumns,
// //       rows: rowsResult.rows,
// //       total,
// //       defaultFilters: dbFilters.filter(
// //         (filter) => filter.filter_type === "default",
// //       ),
// //     });
// //   } catch (error) {
// //     console.error("API ERROR:", error);

// //     return res.status(500).json({
// //       message: "Query error",
// //     });
// //   }
// // });

// // function addParam(params, value) {
// //   params.push(value);
// //   return `$${params.length}`;
// // }

// router.post("/", auth, async (req, res) => {
//   try {
//     const {
//       entityId,
//       startRow = 0,
//       endRow = 100,
//       sortModel = [],
//       filterModel = {},
//     } = req.body;

//     // ========================================================
//     // VALIDATION
//     // ========================================================

//     if (!entityId) {
//       return res.status(400).json({
//         message: "entityId wajib diisi",
//       });
//     }

//     const parsedStartRow = Number(startRow);
//     const parsedEndRow = Number(endRow);

//     const safeStartRow =
//       Number.isFinite(parsedStartRow) && parsedStartRow >= 0
//         ? Math.floor(parsedStartRow)
//         : 0;

//     const safeEndRow =
//       Number.isFinite(parsedEndRow) && parsedEndRow > safeStartRow
//         ? Math.floor(parsedEndRow)
//         : safeStartRow + 100;

//     const limit = Math.min(safeEndRow - safeStartRow, 500);

//     // ========================================================
//     // TABLE
//     // ========================================================

//     const tableName = await getEntityTable(entityId);

//     if (!tableName) {
//       return res.status(404).json({
//         message: "Entity not found",
//       });
//     }

//     const quotedTableName = quoteIdentifier(tableName);

//     if (!quotedTableName) {
//       return res.status(400).json({
//         message: "Invalid table name",
//       });
//     }

//     // ========================================================
//     // RELATIONS
//     // ========================================================

//     const relationGraph = await getRelationGraph(entityId);

//     const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

//     const relationByEntityId = buildRelationByEntityId(relationGraph);

//     // ========================================================
//     // COLUMNS
//     // ========================================================

//     const columnsResult = await db.query(
//       `
//         SELECT
//           c.*,
//           f.field_id,
//           f.entity_id AS field_entity_id,
//           f.field_name,
//           f.field_label,
//           f.is_sortable,
//           f.is_filterable,
//           f.is_visible_default,
//           e.entity_name AS field_entity_name,
//           isc.data_type
//         FROM mdf_entity_table_columns c

//         INNER JOIN mdf_entity_fields f
//           ON f.field_id = c.field_id

//         INNER JOIN mdf_entities e
//           ON e.entity_id = f.entity_id

//         LEFT JOIN information_schema.columns isc
//           ON isc.table_name = (
//             SELECT table_name
//             FROM mdf_entities
//             WHERE entity_id = f.entity_id
//             LIMIT 1
//           )
//           AND isc.column_name = f.field_name

//         WHERE c.entity_id = $1

//         ORDER BY c.display_order ASC
//       `,
//       [entityId],
//     );

//     const safeColumns = columnsResult.rows;

//     if (safeColumns.length === 0) {
//       return res.status(200).json({
//         columns: [],
//         rows: [],
//         total: 0,
//         defaultFilters: [],
//       });
//     }

//     // ========================================================
//     // RELATION MAP
//     // ========================================================

//     const relationMap = buildRelationByEntityId(relationGraph);

//     // ========================================================
//     // COLUMN DEFINITIONS
//     // ========================================================

//     const resolvedColumns = safeColumns
//       .map((column) =>
//         resolveColumnExpression(column, entityId, quotedTableName, relationMap),
//       )
//       .filter((column) => column !== null);

//     // ========================================================
//     // RESOLVED COLUMN MAP
//     //
//     // IMPORTANT:
//     // Ini yang dipakai untuk FILTER dan SORT.
//     //
//     // Contoh:
//     //
//     // employee_code
//     //   -> "mdf_personal"."employee_code"
//     //
//     // Departments.manager_name
//     //   -> "Departments"."manager_name"
//     // ========================================================

//     const resolvedColumnMap = new Map();

//     for (const column of resolvedColumns) {
//       resolvedColumnMap.set(column.key, column);
//     }

//     // ========================================================
//     // RESPONSE COLUMNS
//     // ========================================================

//     const responseColumns = safeColumns.map((column) => {
//       const resolved = resolveColumnExpression(
//         column,
//         entityId,
//         quotedTableName,
//         relationMap,
//       );

//       return {
//         ...column,
//         field_key: resolved?.key ?? column.field_name,
//       };
//     });

//     // ========================================================
//     // DEBUG RESOLVED COLUMNS
//     // ========================================================

//     console.log("=== RESOLVED COLUMN MAP ===");

//     for (const [key, column] of resolvedColumnMap.entries()) {
//       console.log({
//         key,
//         expression: column.expression,
//         isRelation: column.isRelation,
//         relationPath: column.relation?.path ?? null,
//       });
//     }

//     // ========================================================
//     // SELECT COLUMNS
//     // ========================================================

//     const columnList = resolvedColumns
//       .map((column) => {
//         if (!column.isRelation) {
//           return column.expression;
//         }

//         return `${column.expression} AS "${column.key}"`;
//       })
//       .join(", ");

//     // ========================================================
//     // ALLOWED MAIN FIELDS
//     //
//     // Tetap dipakai untuk fixed/default filter
//     // yang memang hanya berasal dari konfigurasi entity utama.
//     // ========================================================

//     const allowed = new Set(
//       safeColumns
//         .filter((column) => Number(column.field_entity_id) === Number(entityId))
//         .map((column) => column.field_name),
//     );

//     // ========================================================
//     // FILTER CONFIG
//     // ========================================================

//     const dbFilters = await getDbFilters(entityId);

//     const where = [];
//     const params = [];

//     const userFilterMap = new Set(Object.keys(filterModel || {}));

//     // ========================================================
//     // FIXED FILTER
//     // ========================================================

//     applyFixedFilters(dbFilters, allowed, where, params);

//     // ========================================================
//     // DEFAULT FILTER
//     // ========================================================

//     applyDefaultFilters(dbFilters, allowed, userFilterMap, where, params);

//     // ========================================================
//     // USER FILTER
//     //
//     // IMPORTANT:
//     // Jangan menggunakan `allowed` di sini.
//     //
//     // `allowed` hanya berisi main field.
//     //
//     // User filter bisa:
//     //
//     // employee_code
//     // Departments.manager_name
//     // Departments.location
//     // dll.
//     //
//     // Kita resolve berdasarkan resolvedColumnMap.
//     // ========================================================

//     if (filterModel && typeof filterModel === "object") {
//       for (const [field, filter] of Object.entries(filterModel)) {
//         const resolvedColumn = resolvedColumnMap.get(field);

//         if (!resolvedColumn) {
//           console.warn("USER FILTER FIELD NOT FOUND:", field);

//           continue;
//         }

//         if (!filter) {
//           continue;
//         }

//         // ----------------------------------------------------
//         // Apply filter langsung menggunakan expression
//         // hasil resolveColumnExpression().
//         //
//         // Karena applyOperator() sekarang menggunakan
//         // safeField(field), kita harus memastikan relation
//         // expression bisa digunakan.
//         // ----------------------------------------------------

//         const originalField = field;

//         // Main field:
//         // applyOperator() tetap aman menggunakan field asli.
//         //
//         // Relation field:
//         // kita gunakan expression yang sudah tervalidasi
//         // oleh resolvedColumnMap.
//         if (resolvedColumn.isRelation) {
//           const filterExpression = resolvedColumn.expression;

//           // ==================================================
//           // TEXT FILTER
//           // ==================================================

//           if (filter.filterType === "text") {
//             const value = filter.filter;

//             if (value !== undefined && value !== null && value !== "") {
//               switch (filter.type) {
//                 case "contains": {
//                   const placeholder = addParam(params, `%${value}%`);

//                   where.push(`${filterExpression}::text LIKE ${placeholder}`);

//                   break;
//                 }

//                 case "equals": {
//                   const placeholder = addParam(params, value);

//                   where.push(`${filterExpression}::text = ${placeholder}`);

//                   break;
//                 }

//                 case "notEqual": {
//                   const placeholder = addParam(params, value);

//                   where.push(`${filterExpression}::text != ${placeholder}`);

//                   break;
//                 }

//                 case "startsWith": {
//                   const placeholder = addParam(params, `${value}%`);

//                   where.push(`${filterExpression}::text LIKE ${placeholder}`);

//                   break;
//                 }

//                 case "endsWith": {
//                   const placeholder = addParam(params, `%${value}`);

//                   where.push(`${filterExpression}::text LIKE ${placeholder}`);

//                   break;
//                 }

//                 case "blank": {
//                   where.push(
//                     `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
//                   );

//                   break;
//                 }

//                 case "notBlank": {
//                   where.push(
//                     `(${filterExpression} IS NOT NULL AND ${filterExpression}::text != '')`,
//                   );

//                   break;
//                 }

//                 default:
//                   break;
//               }
//             } else if (filter.type === "blank") {
//               where.push(
//                 `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
//               );
//             } else if (filter.type === "notBlank") {
//               where.push(
//                 `(${filterExpression} IS NOT NULL AND ${filterExpression}::text != '')`,
//               );
//             }
//           }

//           // ==================================================
//           // SET FILTER
//           // ==================================================

//           if (filter.filterType === "set") {
//             if (!Array.isArray(filter.values) || filter.values.length === 0) {
//               continue;
//             }

//             const blankSelected = filter.values.some(
//               (value) => value === "(Blank)",
//             );

//             const normalValues = filter.values.filter(
//               (value) =>
//                 value !== "(Blank)" && value !== null && value !== undefined,
//             );

//             const conditions = [];

//             if (blankSelected) {
//               conditions.push(
//                 `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
//               );
//             }

//             if (normalValues.length > 0) {
//               const placeholders = normalValues.map((value) =>
//                 addParam(params, value),
//               );

//               conditions.push(
//                 `${filterExpression}::text IN (${placeholders.join(", ")})`,
//               );
//             }

//             if (conditions.length > 0) {
//               where.push(`(${conditions.join(" OR ")})`);
//             }
//           }

//           // ==================================================
//           // NUMBER FILTER
//           // ==================================================

//           if (filter.filterType === "number") {
//             let value = filter.filter;

//             if (value === "" || value === null || value === undefined) {
//               continue;
//             }

//             value = Number(value);

//             if (Number.isNaN(value)) {
//               continue;
//             }

//             switch (filter.type) {
//               case "equals": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} = ${placeholder}`);

//                 break;
//               }

//               case "notEqual": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} != ${placeholder}`);

//                 break;
//               }

//               case "greaterThan": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} > ${placeholder}`);

//                 break;
//               }

//               case "greaterThanOrEqual": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} >= ${placeholder}`);

//                 break;
//               }

//               case "lessThan": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} < ${placeholder}`);

//                 break;
//               }

//               case "lessThanOrEqual": {
//                 const placeholder = addParam(params, value);

//                 where.push(`${filterExpression} <= ${placeholder}`);

//                 break;
//               }

//               case "inRange": {
//                 let to = filter.filterTo;

//                 if (to === "" || to === null || to === undefined) {
//                   continue;
//                 }

//                 to = Number(to);

//                 if (Number.isNaN(to)) {
//                   continue;
//                 }

//                 const fromPlaceholder = addParam(params, value);

//                 const toPlaceholder = addParam(params, to);

//                 where.push(
//                   `${filterExpression} BETWEEN ${fromPlaceholder} AND ${toPlaceholder}`,
//                 );

//                 break;
//               }

//               default:
//                 break;
//             }
//           }

//           // ==================================================
//           // DATE FILTER
//           // ==================================================

//           if (filter.filterType === "date") {
//             const value = filter.dateFrom;

//             if (!value) {
//               continue;
//             }

//             switch (filter.type) {
//               case "equals": {
//                 const placeholder = addParam(params, value);

//                 where.push(`DATE(${filterExpression}) = ${placeholder}`);

//                 break;
//               }

//               case "lessThan": {
//                 const placeholder = addParam(params, value);

//                 where.push(`DATE(${filterExpression}) < ${placeholder}`);

//                 break;
//               }

//               case "greaterThan": {
//                 const placeholder = addParam(params, value);

//                 where.push(`DATE(${filterExpression}) > ${placeholder}`);

//                 break;
//               }

//               case "inRange": {
//                 if (!filter.dateTo) {
//                   continue;
//                 }

//                 const fromPlaceholder = addParam(params, filter.dateFrom);

//                 const toPlaceholder = addParam(params, filter.dateTo);

//                 where.push(
//                   `DATE(${filterExpression}) BETWEEN ${fromPlaceholder} AND ${toPlaceholder}`,
//                 );

//                 break;
//               }

//               default:
//                 break;
//             }
//           }

//           continue;
//         }

//         // ====================================================
//         // MAIN FIELD
//         //
//         // Untuk main field tetap gunakan function lama.
//         // ====================================================

//         applyOperator(originalField, filter, where, params);
//       }
//     }

//     // ========================================================
//     // WHERE
//     // ========================================================

//     const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

//     // ========================================================
//     // SORT
//     // ========================================================

//     let orderSQL = "";

//     if (Array.isArray(sortModel) && sortModel.length > 0) {
//       const sortParts = sortModel
//         .filter((sort) => sort && typeof sort.colId === "string")
//         .map((sort) => {
//           const resolvedColumn = resolvedColumnMap.get(sort.colId);

//           if (!resolvedColumn) {
//             console.warn("SORT FIELD NOT FOUND:", sort.colId);

//             return null;
//           }

//           const direction = sort.sort === "asc" ? "ASC" : "DESC";

//           return `${resolvedColumn.expression} ${direction}`;
//         })
//         .filter((part) => part !== null);

//       if (sortParts.length > 0) {
//         orderSQL = `ORDER BY ${sortParts.join(", ")}`;
//       }
//     }

//     // ========================================================
//     // DEFAULT SORT
//     // ========================================================

//     if (!orderSQL) {
//       orderSQL = "ORDER BY 1";
//     }

//     // ========================================================
//     // PAGINATION PARAMETERS
//     // ========================================================

//     const limitPlaceholder = `$${params.length + 1}`;

//     const offsetPlaceholder = `$${params.length + 2}`;

//     const dataParams = [...params, limit, safeStartRow];

//     // ========================================================
//     // DEBUG FILTER / SORT
//     // ========================================================

//     console.log("=== DYNAMIC TABLE REQUEST ===");

//     console.log({
//       entityId,
//       startRow: safeStartRow,
//       endRow: safeEndRow,
//       sortModel,
//       filterModel,
//     });

//     console.log("WHERE ARRAY:", where);

//     console.log("WHERE SQL:", whereSQL);

//     console.log("ORDER SQL:", orderSQL);

//     console.log("PARAMS:", params);

//     // ========================================================
//     // DATA QUERY
//     // ========================================================

//     const dataSQL = `
//       SELECT ${columnList}

//       FROM ${quotedTableName}

//       ${relationSQL}

//       ${whereSQL}

//       ${orderSQL}

//       LIMIT ${limitPlaceholder}
//       OFFSET ${offsetPlaceholder}
//     `;

//     console.log("DATA SQL:", dataSQL);

//     console.log("DATA PARAMS:", dataParams);

//     const rowsResult = await db.query(dataSQL, dataParams);

//     // ========================================================
//     // FIRST ROW DEBUG
//     // ========================================================

//     console.dir(rowsResult.rows[0], {
//       depth: null,
//     });

//     // ========================================================
//     // COUNT QUERY
//     // ========================================================

//     const countSQL = `
//       SELECT COUNT(*) AS total

//       FROM ${quotedTableName}

//       ${relationSQL}

//       ${whereSQL}
//     `;

//     const countResult = await db.query(countSQL, params);

//     const total = Number(countResult.rows[0]?.total || 0);

//     // ========================================================
//     // RESPONSE
//     // ========================================================

//     return res.status(200).json({
//       columns: responseColumns,
//       rows: rowsResult.rows,
//       total,
//       defaultFilters: dbFilters.filter(
//         (filter) => filter.filter_type === "default",
//       ),
//     });
//   } catch (error) {
//     console.error("API ERROR:", error);

//     return res.status(500).json({
//       message: "Query error",
//     });
//   }
// });

// // ============================================================
// // DISTINCT API
// // ============================================================

// // router.post("/distinct", auth, async (req, res) => {
// //   try {
// //     const {
// //       entityId,
// //       field,
// //       currentField,
// //       filterModel = {},
// //       search = "",
// //       clearedFilters = [],
// //     } = req.body;

// //     // ======================================================
// //     // VALIDATE FIELD
// //     // ======================================================

// //     if (!field || typeof field !== "string") {
// //       return res.status(400).json({
// //         error: "Invalid field",
// //       });
// //     }

// //     // ======================================================
// //     // TABLE
// //     // ======================================================

// //     const tableName = await getEntityTable(entityId);

// //     if (!tableName) {
// //       return res.status(404).json({
// //         error: "Entity not found",
// //       });
// //     }

// //     const quotedTableName = quoteIdentifier(tableName);

// //     if (!quotedTableName) {
// //       return res.status(400).json({
// //         error: "Invalid database identifier",
// //       });
// //     }

// //     // ======================================================
// //     // RELATION GRAPH
// //     // ======================================================

// //     const relationGraph = await getRelationGraph(entityId);

// //     const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

// //     const relationByEntityId = buildRelationByEntityId(relationGraph);

// //     // ======================================================
// //     // FIND COLUMN
// //     // ======================================================

// //     const columnsResult = await db.query(
// //       `
// //         SELECT
// //           c.*,
// //           f.field_id,
// //           f.entity_id AS field_entity_id,
// //           f.field_name,
// //           f.field_label,
// //           f.is_sortable,
// //           f.is_filterable,
// //           f.is_visible_default,
// //           e.entity_name AS field_entity_name
// //         FROM mdf_entity_table_columns c
// //         INNER JOIN mdf_entity_fields f
// //           ON f.field_id = c.field_id
// //         INNER JOIN mdf_entities e
// //           ON e.entity_id = f.entity_id
// //         WHERE c.entity_id = $1
// //       `,
// //       [entityId],
// //     );

// //     const column = columnsResult.rows.find((item) => {
// //       // ====================================================
// //       // MAIN COLUMN
// //       // ====================================================

// //       if (
// //         Number(item.field_entity_id) === Number(entityId) &&
// //         item.field_name === field
// //       ) {
// //         return true;
// //       }

// //       // ====================================================
// //       // RELATION COLUMN
// //       // ====================================================

// //       const relation = relationByEntityId.get(Number(item.field_entity_id));

// //       if (!relation) {
// //         return false;
// //       }

// //       return `${relation.path}.${item.field_name}` === field;
// //     });

// //     if (!column) {
// //       return res.status(400).json({
// //         error: "Field is not allowed",
// //       });
// //     }

// //     // ======================================================
// //     // RESOLVE DISTINCT COLUMN
// //     // ======================================================

// //     const resolvedColumn = resolveColumnExpression(
// //       column,
// //       entityId,
// //       quotedTableName,
// //       relationByEntityId,
// //     );

// //     if (!resolvedColumn) {
// //       return res.status(400).json({
// //         error: "Unable to resolve field",
// //       });
// //     }

// //     // ======================================================
// //     // ALLOWED MAIN FIELDS
// //     // ======================================================

// //     const allowed = await getAllowedFields(entityId);

// //     // ======================================================
// //     // DB FILTERS
// //     // ======================================================

// //     const dbFilters = await getDbFilters(entityId);

// //     const where = [];
// //     const params = [];

// //     const userFilterMap = new Set(Object.keys(filterModel || {}));

// //     // ======================================================
// //     // FIXED FILTER
// //     // ======================================================

// //     applyFixedFilters(dbFilters, allowed, where, params);

// //     // ======================================================
// //     // DEFAULT FILTER
// //     // ======================================================

// //     applyDefaultFilters(
// //       dbFilters,
// //       allowed,
// //       userFilterMap,
// //       where,
// //       params,
// //       currentField || null,
// //     );

// //     // ======================================================
// //     // USER FILTER
// //     // ======================================================

// //     applyUserFilters(filterModel, allowed, where, params, currentField || null);

// //     // ======================================================
// //     // SEARCH
// //     // ======================================================

// //     if (typeof search === "string" && search.trim()) {
// //       const searchPlaceholder = `$${params.length + 1}`;

// //       where.push(
// //         `${resolvedColumn.expression}::text ILIKE ${searchPlaceholder}`,
// //       );

// //       params.push(`%${search.trim()}%`);
// //     }

// //     // ======================================================
// //     // WHERE
// //     // ======================================================

// //     const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

// //     // ======================================================
// //     // DISTINCT
// //     //
// //     // NULL dan empty string dianggap sebagai BLANK.
// //     //
// //     // __BLANK__ adalah nilai khusus yang dikirim
// //     // ke frontend untuk ditampilkan sebagai "(Blank)".
// //     // ======================================================

// //     const sql = `
// //       SELECT DISTINCT
// //         CASE
// //           WHEN ${resolvedColumn.expression} IS NULL
// //             OR ${resolvedColumn.expression}::text = ''
// //           THEN '(Blank)'
// //           ELSE ${resolvedColumn.expression}::text
// //         END AS value
// //       FROM ${quotedTableName}
// //       ${relationSQL}
// //       ${whereSQL}
// //       ORDER BY value ASC
// //       LIMIT 100
// //     `;

// //     // ======================================================
// //     // DEBUG
// //     // ======================================================

// //     console.log("DISTINCT REQUEST:", {
// //       entityId,
// //       field,
// //       currentField,
// //       filterModel,
// //       search,
// //       clearedFilters,
// //     });

// //     console.log("DISTINCT RESOLVED COLUMN:", resolvedColumn);

// //     console.log("DISTINCT SQL:", sql);

// //     console.log("DISTINCT PARAMS:", params);

// //     // ======================================================
// //     // EXECUTE
// //     // ======================================================

// //     const result = await db.query(sql, params);

// //     // ======================================================
// //     // RESPONSE
// //     // ======================================================

// //     const values = result.rows.map((row) => row.value);

// //     return res.status(200).json(values);
// //   } catch (error) {
// //     console.error("DISTINCT ERROR:", error);

// //     return res.status(500).json({
// //       error: "Internal Server Error",
// //     });
// //   }
// // });

// // router.post("/distinct", auth, async (req, res) => {
// //   try {
// //     const {
// //       entityId,
// //       field,
// //       currentField,
// //       filterModel = {},
// //       search = "",
// //       clearedFilters = [],
// //     } = req.body;

// //     console.log("DISTINCT REQUEST:", {
// //       entityId,
// //       field,
// //       currentField,
// //       filterModel,
// //       search,
// //       clearedFilters,
// //     });
// //     // ======================================================
// //     // VALIDATE FIELD
// //     // ======================================================

// //     if (!field || typeof field !== "string") {
// //       return res.status(400).json({
// //         error: "Invalid field",
// //       });
// //     }

// //     // ======================================================
// //     // TABLE
// //     // ======================================================

// //     const tableName = await getEntityTable(entityId);

// //     if (!tableName) {
// //       return res.status(404).json({
// //         error: "Entity not found",
// //       });
// //     }

// //     const quotedTableName = quoteIdentifier(tableName);

// //     if (!quotedTableName) {
// //       return res.status(400).json({
// //         error: "Invalid database identifier",
// //       });
// //     }

// //     // ======================================================
// //     // RELATION GRAPH
// //     // ======================================================

// //     const relationGraph = await getRelationGraph(entityId);

// //     const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

// //     const relationByEntityId = buildRelationByEntityId(relationGraph);

// //     // ======================================================
// //     // FIND COLUMN
// //     // ======================================================

// //     const columnsResult = await db.query(
// //       `
// //         SELECT
// //           c.*,
// //           f.field_id,
// //           f.entity_id AS field_entity_id,
// //           f.field_name,
// //           f.field_label,
// //           f.is_sortable,
// //           f.is_filterable,
// //           f.is_visible_default,
// //           e.entity_name AS field_entity_name
// //         FROM mdf_entity_table_columns c
// //         INNER JOIN mdf_entity_fields f
// //           ON f.field_id = c.field_id
// //         INNER JOIN mdf_entities e
// //           ON e.entity_id = f.entity_id
// //         WHERE c.entity_id = $1
// //       `,
// //       [entityId],
// //     );

// //     const column = columnsResult.rows.find((item) => {
// //       // ====================================================
// //       // MAIN COLUMN
// //       // ====================================================

// //       if (
// //         Number(item.field_entity_id) === Number(entityId) &&
// //         item.field_name === field
// //       ) {
// //         return true;
// //       }

// //       // ====================================================
// //       // RELATION COLUMN
// //       // ====================================================

// //       const relation = relationByEntityId.get(Number(item.field_entity_id));

// //       if (!relation) {
// //         return false;
// //       }

// //       return `${relation.path}.${item.field_name}` === field;
// //     });

// //     if (!column) {
// //       return res.status(400).json({
// //         error: "Field is not allowed",
// //       });
// //     }

// //     // ======================================================
// //     // RESOLVE DISTINCT COLUMN
// //     // ======================================================

// //     const resolvedColumn = resolveColumnExpression(
// //       column,
// //       entityId,
// //       quotedTableName,
// //       relationByEntityId,
// //     );

// //     if (!resolvedColumn) {
// //       return res.status(400).json({
// //         error: "Unable to resolve field",
// //       });
// //     }

// //     // ======================================================
// //     // ALLOWED MAIN FIELDS
// //     // ======================================================

// //     const allowed = await getAllowedFields(entityId);

// //     // ======================================================
// //     // DB FILTERS
// //     // ======================================================

// //     const dbFilters = await getDbFilters(entityId);

// //     const where = [];
// //     const params = [];

// //     const userFilterMap = new Set(Object.keys(filterModel || {}));

// //     // ======================================================
// //     // FIXED FILTER
// //     // ======================================================

// //     applyFixedFilters(dbFilters, allowed, where, params);

// //     // ======================================================
// //     // DEFAULT FILTER
// //     // ======================================================

// //     applyDefaultFilters(
// //       dbFilters,
// //       allowed,
// //       userFilterMap,
// //       where,
// //       params,
// //       currentField || null,
// //     );

// //     // ======================================================
// //     // USER FILTER
// //     // ======================================================

// //     applyUserFilters(filterModel, allowed, where, params, currentField || null);

// //     // ======================================================
// //     // SEARCH
// //     // ======================================================

// //     if (typeof search === "string" && search.trim()) {
// //       const searchPlaceholder = `$${params.length + 1}`;

// //       where.push(
// //         `${resolvedColumn.expression}::text ILIKE ${searchPlaceholder}`,
// //       );

// //       params.push(`%${search.trim()}%`);
// //     }

// //     // ======================================================
// //     // WHERE
// //     // ======================================================

// //     const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

// //     // ======================================================
// //     // DISTINCT
// //     //
// //     // NULL dan empty string dianggap sebagai "(Blank)".
// //     // ======================================================

// //     const sql = `
// //       SELECT DISTINCT
// //         CASE
// //           WHEN ${resolvedColumn.expression} IS NULL
// //             OR ${resolvedColumn.expression}::text = ''
// //           THEN '(Blank)'
// //           ELSE ${resolvedColumn.expression}::text
// //         END AS value
// //       FROM ${quotedTableName}
// //       ${relationSQL}
// //       ${whereSQL}
// //       ORDER BY value ASC
// //       LIMIT 100
// //     `;

// //     // ======================================================
// //     // DEBUG
// //     // ======================================================

// //     // console.log("DISTINCT REQUEST:", {
// //     //   entityId,
// //     //   field,
// //     //   currentField,
// //     //   filterModel,
// //     //   search,
// //     //   clearedFilters,
// //     // });

// //     console.log("DISTINCT RESOLVED COLUMN:", resolvedColumn);

// //     console.log("DISTINCT SQL:", sql);

// //     console.log("DISTINCT PARAMS:", params);

// //     // ======================================================
// //     // EXECUTE
// //     // ======================================================

// //     const result = await db.query(sql, params);

// //     // ======================================================
// //     // RESPONSE
// //     // ======================================================

// //     const values = result.rows.map((row) => row.value);

// //     return res.status(200).json(values);
// //   } catch (error) {
// //     console.error("DISTINCT ERROR:", error);

// //     return res.status(500).json({
// //       error: "Internal Server Error",
// //     });
// //   }
// // });
// router.post("/distinct", auth, async (req, res) => {
//   try {
//     const {
//       entityId,
//       field,
//       currentField,
//       filterModel = {},
//       search = "",
//       clearedFilters = [],
//     } = req.body;

//     console.log("DISTINCT REQUEST:", {
//       entityId,
//       field,
//       currentField,
//       filterModel,
//       search,
//       clearedFilters,
//     });

//     // ======================================================
//     // VALIDATE FIELD
//     // ======================================================

//     if (!field || typeof field !== "string") {
//       return res.status(400).json({
//         error: "Invalid field",
//       });
//     }

//     // ======================================================
//     // TABLE
//     // ======================================================

//     const tableName = await getEntityTable(entityId);

//     if (!tableName) {
//       return res.status(404).json({
//         error: "Entity not found",
//       });
//     }

//     const quotedTableName = quoteIdentifier(tableName);

//     if (!quotedTableName) {
//       return res.status(400).json({
//         error: "Invalid database identifier",
//       });
//     }

//     // ======================================================
//     // RELATION GRAPH
//     // ======================================================

//     const relationGraph = await getRelationGraph(entityId);

//     const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

//     const relationByEntityId = buildRelationByEntityId(relationGraph);

//     // ======================================================
//     // COLUMNS
//     // ======================================================

//     const columnsResult = await db.query(
//       `
//           SELECT
//             c.*,
//             f.field_id,
//             f.entity_id AS field_entity_id,
//             f.field_name,
//             f.field_label,
//             f.is_sortable,
//             f.is_filterable,
//             f.is_visible_default,
//             e.entity_name AS field_entity_name
//           FROM mdf_entity_table_columns c
//           INNER JOIN mdf_entity_fields f
//             ON f.field_id = c.field_id
//           INNER JOIN mdf_entities e
//             ON e.entity_id = f.entity_id
//           WHERE c.entity_id = $1
//         `,
//       [entityId],
//     );

//     // ======================================================
//     // FIND REQUESTED COLUMN
//     // ======================================================

//     const column = columnsResult.rows.find((item) => {
//       // ==================================================
//       // MAIN COLUMN
//       // ==================================================

//       if (
//         Number(item.field_entity_id) === Number(entityId) &&
//         item.field_name === field
//       ) {
//         return true;
//       }

//       // ==================================================
//       // RELATION COLUMN
//       // ==================================================

//       const relation = relationByEntityId.get(Number(item.field_entity_id));

//       if (!relation) {
//         return false;
//       }

//       return `${relation.path}.${item.field_name}` === field;
//     });

//     if (!column) {
//       return res.status(400).json({
//         error: "Field is not allowed",
//       });
//     }

//     // ======================================================
//     // RESOLVE DISTINCT COLUMN
//     // ======================================================

//     const resolvedColumn = resolveColumnExpression(
//       column,
//       entityId,
//       quotedTableName,
//       relationByEntityId,
//     );

//     if (!resolvedColumn) {
//       return res.status(400).json({
//         error: "Unable to resolve field",
//       });
//     }

//     // ======================================================
//     // ALLOWED MAIN FIELDS
//     // ======================================================

//     const allowed = await getAllowedFields(entityId);

//     const allowedSet = toAllowedSet(allowed);

//     // ======================================================
//     // DB FILTERS
//     // ======================================================

//     const dbFilters = await getDbFilters(entityId);

//     // ======================================================
//     // WHERE / PARAMS
//     // ======================================================

//     const where = [];
//     const params = [];

//     // ======================================================
//     // USER FILTER MAP
//     // ======================================================

//     const userFilterMap = buildUserFilterMap(filterModel);

//     // ======================================================
//     // FIXED FILTER
//     // ======================================================

//     applyFixedFilters(dbFilters, allowedSet, where, params);

//     // ======================================================
//     // DEFAULT FILTER
//     // ======================================================

//     applyDefaultFilters(
//       dbFilters,
//       allowedSet,
//       userFilterMap,
//       where,
//       params,
//       currentField || null,
//     );

//     // ======================================================
//     // RESOLVE FILTER FIELD
//     // ======================================================

//     const resolveFilterField = (filterField) => {
//       // ==================================================
//       // MAIN FIELD
//       // ==================================================

//       const mainColumn = columnsResult.rows.find(
//         (item) =>
//           Number(item.field_entity_id) === Number(entityId) &&
//           item.field_name === filterField,
//       );

//       if (mainColumn) {
//         return `${quotedTableName}.${safeField(filterField)}`;
//       }

//       // ==================================================
//       // RELATION FIELD
//       // ==================================================

//       const relationColumn = columnsResult.rows.find((item) => {
//         const relation = relationByEntityId.get(Number(item.field_entity_id));

//         if (!relation) {
//           return false;
//         }

//         return `${relation.path}.${item.field_name}` === filterField;
//       });

//       if (!relationColumn) {
//         return null;
//       }

//       // ==================================================
//       // RELATION
//       // ==================================================

//       const relation = relationByEntityId.get(
//         Number(relationColumn.field_entity_id),
//       );

//       if (!relation) {
//         return null;
//       }

//       // ==================================================
//       // RELATION PATH
//       // ==================================================

//       const pathParts = String(relation.path).split(".").filter(Boolean);

//       if (pathParts.length === 0) {
//         return null;
//       }

//       /*
//        * Untuk relation langsung:
//        *
//        * Departments.department
//        *
//        * alias:
//        *
//        * Departments
//        *
//        * expression:
//        *
//        * "Departments"."department"
//        */

//       const relationAlias = pathParts[pathParts.length - 1];

//       return `${safeField(relationAlias)}.${safeField(
//         relationColumn.field_name,
//       )}`;
//     };

//     // ======================================================
//     // USER FILTERS
//     //
//     // MAIN + RELATION
//     // ======================================================

//     applyUserFilters(
//       filterModel,
//       allowedSet,
//       where,
//       params,
//       currentField || null,
//       resolveFilterField,
//     );

//     // ======================================================
//     // SEARCH
//     // ======================================================

//     if (typeof search === "string" && search.trim()) {
//       const placeholder = addParam(params, `%${search.trim()}%`);

//       where.push(`${resolvedColumn.expression}::text ILIKE ${placeholder}`);
//     }

//     // ======================================================
//     // WHERE
//     // ======================================================

//     const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

//     // ======================================================
//     // DISTINCT
//     // ======================================================

//     const sql = `
//       SELECT DISTINCT
//         CASE
//           WHEN ${resolvedColumn.expression} IS NULL
//             OR ${resolvedColumn.expression}::text = ''
//           THEN '(Blank)'
//           ELSE ${resolvedColumn.expression}::text
//         END AS value
//       FROM ${quotedTableName}
//       ${relationSQL}
//       ${whereSQL}
//       ORDER BY value ASC
//       LIMIT 100
//     `;

//     // ======================================================
//     // DEBUG
//     // ======================================================

//     console.log("DISTINCT RESOLVED COLUMN:", resolvedColumn);

//     console.log("DISTINCT CURRENT FIELD:", currentField);

//     console.log("DISTINCT FILTER MODEL:", filterModel);

//     console.log("DISTINCT WHERE:", where);

//     console.log("DISTINCT SQL:", sql);

//     console.log("DISTINCT PARAMS:", params);

//     // ======================================================
//     // EXECUTE
//     // ======================================================

//     const result = await db.query(sql, params);

//     // ======================================================
//     // RESPONSE
//     // ======================================================

//     const values = result.rows.map((row) => row.value);

//     return res.status(200).json(values);
//   } catch (error) {
//     console.error("DISTINCT ERROR:", error);

//     return res.status(500).json({
//       error: "Internal Server Error",
//     });
//   }
// });

// // ============================================================
// // COLUMN VISIBILITY BY USER
// // ============================================================

// router.get("/:entityId/column_visibility_by_user", auth, async (req, res) => {
//   try {
//     const { entityId } = req.params;
//     const userId = req.user.id;

//     if (!entityId) {
//       return res.status(400).json({
//         message: "entityId wajib diisi",
//       });
//     }

//     // =====================================================
//     // USER SETTING
//     // =====================================================

//     const userSettings = await db.query(
//       `
//             SELECT
//               ufs.field_id,
//               ef.field_name,
//               ef.field_label,
//               ef.is_visible_default,
//               ef.display_order AS default_order,
//               ufs.is_visible,
//               ufs.display_order

//             FROM mdf_user_field_settings ufs

//             INNER JOIN mdf_entity_fields ef
//               ON ef.field_id = ufs.field_id

//             WHERE ufs.entity_id = $1
//               AND ufs.user_id = $2

//             ORDER BY ufs.display_order ASC
//           `,
//       [entityId, userId],
//     );

//     // =====================================================
//     // USER HAS SETTINGS
//     // =====================================================

//     if (userSettings.rows.length > 0) {
//       return res.status(200).json({
//         message: "Success",
//         source: "user",
//         columns: userSettings.rows,
//       });
//     }

//     // =====================================================
//     // FALLBACK DEFAULT
//     // =====================================================

//     const defaultSettings = await db.query(
//       `
//             SELECT
//               field_id,
//               field_name,
//               field_label,
//               display_order,
//               is_visible_default AS is_visible

//             FROM mdf_entity_fields

//             WHERE entity_id = $1

//             ORDER BY display_order ASC
//           `,
//       [entityId],
//     );

//     return res.status(200).json({
//       message: "Success",
//       source: "default",
//       columns: defaultSettings.rows,
//     });
//   } catch (error) {
//     console.error("COLUMN VISIBILITY ERROR:", error);

//     return res.status(500).json({
//       message: "Failed load visibility setting",
//       error: error.message,
//     });
//   }
// });

// // ============================================================
// // SAVE COLUMN VISIBILITY BY USER
// // ============================================================

// router.post(
//   "/:entityId/save_column_visibility_by_user",
//   auth,
//   async (req, res) => {
//     try {
//       const userId = req.user.id;
//       const entityId = Number(req.params.entityId);

//       const { columns } = req.body;

//       // console.log("USER ID:", userId);

//       // console.log("ENTITY ID:", entityId);

//       // console.log("COLUMNS:", columns);

//       if (!userId) {
//         return res.status(401).json({
//           message: "User not found in JWT",
//         });
//       }

//       if (!Number.isInteger(entityId) || entityId <= 0) {
//         return res.status(400).json({
//           message: "Invalid Entity ID",
//         });
//       }

//       if (!Array.isArray(columns)) {
//         return res.status(400).json({
//           message: "Columns must be an array",
//         });
//       }

//       for (const column of columns) {
//         if (
//           !Number.isInteger(column.field_id) ||
//           !Number.isInteger(column.display_order) ||
//           typeof column.is_visible !== "boolean"
//         ) {
//           return res.status(400).json({
//             message: "Invalid column setting format",
//           });
//         }
//       }

//       await db.query("BEGIN");

//       try {
//         for (const column of columns) {
//           await db.query(
//             `
//               INSERT INTO
//                 mdf_user_field_settings
//               (
//                 user_id,
//                 entity_id,
//                 field_id,
//                 display_order,
//                 is_visible,
//                 created_at,
//                 updated_at
//               )
//               VALUES
//               (
//                 $1,
//                 $2,
//                 $3,
//                 $4,
//                 $5,
//                 NOW(),
//                 NOW()
//               )
//               ON CONFLICT
//                 (
//                   user_id,
//                   entity_id,
//                   field_id
//                 )
//               DO UPDATE SET
//                 display_order =
//                   EXCLUDED.display_order,
//                 is_visible =
//                   EXCLUDED.is_visible,
//                 updated_at =
//                   NOW()
//             `,
//             [
//               userId,
//               entityId,
//               column.field_id,
//               column.display_order,
//               column.is_visible,
//             ],
//           );
//         }

//         await db.query("COMMIT");

//         return res.status(200).json({
//           message: "Column settings saved successfully",
//         });
//       } catch (error) {
//         await db.query("ROLLBACK");
//         throw error;
//       }
//     } catch (error) {
//       console.error("Save column visibility error:", error);

//       return res.status(500).json({
//         message: "Failed to save column settings",
//       });
//     }
//   },
// );

// module.exports = router;

const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const auth = require("../../middleware/auth");

const {
  applyFixedFilters,
  applyDefaultFilters,
  applyUserFilters,
  applyOperator,
  addParam,
  toAllowedSet,
  buildUserFilterMap,
  safeField,
} = require("./filterEngine");

const {
  getRelationGraph,
  buildRelationGraphJoins,
} = require("./relationService");

// ============================================================
// HELPERS
// ============================================================

/**
 * Validasi identifier PostgreSQL.
 *
 * Hanya mengizinkan:
 * - huruf
 * - angka
 * - underscore
 */
function sanitizeIdentifier(value) {
  if (typeof value !== "string") {
    return null;
  }

  const cleaned = value.replace(/[^a-zA-Z0-9_]/g, "");

  return cleaned || null;
}

/**
 * Quote PostgreSQL identifier.
 */
function quoteIdentifier(value) {
  const safe = sanitizeIdentifier(value);

  if (!safe) {
    return null;
  }

  return `"${safe}"`;
}

// ============================================================
// GET DB FILTERS
// ============================================================

async function getDbFilters(entityId) {
  const result = await db.query(
    `
      SELECT
        field_name,
        operator,
        value,
        filter_type
      FROM mdf_entity_filters
      WHERE entity_id = $1
        AND is_active = true
    `,
    [entityId],
  );

  return result.rows;
}

// ============================================================
// GET ALLOWED FIELDS
// ============================================================

async function getAllowedFields(entityId) {
  const result = await db.query(
    `
      SELECT
        f.field_name
      FROM mdf_entity_table_columns c
      INNER JOIN mdf_entity_fields f
        ON f.field_id = c.field_id
      WHERE c.entity_id = $1
        AND f.entity_id = $1
    `,
    [entityId],
  );

  return new Set(result.rows.map((row) => row.field_name));
}

// ============================================================
// GET ENTITY TABLE
// ============================================================

async function getEntityTable(entityId) {
  const result = await db.query(
    `
      SELECT
        source_name
      FROM mdf_entities
      WHERE entity_id = $1
      LIMIT 1
    `,
    [entityId],
  );

  if (result.rows.length === 0) {
    return null;
  }

  return sanitizeIdentifier(result.rows[0].source_name);
}

// ============================================================
// RELATION COLUMN RESOLVER
// ============================================================

/**
 * Membuat map entity_id -> relation.
 *
 * Contoh:
 *
 * entity 3 -> Departments
 * entity 1 -> Departments.Users
 *
 * Catatan:
 * Saat ini satu entity target diasumsikan memiliki satu path
 * dalam relation graph.
 */
function buildRelationByEntityId(relationGraph) {
  const relationByEntityId = new Map();

  for (const relation of relationGraph) {
    const entityId = Number(relation.to_entity_id);

    if (!relationByEntityId.has(entityId)) {
      relationByEntityId.set(entityId, relation);
    }
  }

  return relationByEntityId;
}

/**
 * Resolve sebuah column ke SQL expression.
 *
 * Main:
 *   id
 *   name
 *
 * Relation:
 *   Departments.id
 *   Departments.name
 *
 * Nested relation:
 *   Departments.Users.name
 *
 * Computed:
 *   tidak mempunyai SQL expression
 *   karena perhitungannya belum dijalankan.
 */
function resolveColumnExpression(
  column,
  entityId,
  quotedTableName,
  relationByEntityId,
) {
  // ----------------------------------------------------------
  // COMPUTED COLUMN
  //
  // Computed column tidak mempunyai field_id.
  //
  // Contoh:
  //
  // field_id     = NULL
  // computed_code = "bonus"
  //
  // Jangan dimasukkan ke SELECT database.
  // Frontend akan menampilkan kolomnya dan sementara
  // value-nya dibuat blank.
  // ----------------------------------------------------------

  if (
    column.computed_code !== null &&
    column.computed_code !== undefined &&
    column.computed_code !== ""
  ) {
    return null;
  }

  const quotedField = quoteIdentifier(column.field_name);

  if (!quotedField) {
    return null;
  }

  const fieldEntityId = Number(column.field_entity_id);

  // ----------------------------------------------------------
  // MAIN ENTITY
  // ----------------------------------------------------------

  if (fieldEntityId === Number(entityId)) {
    return {
      expression: `${quotedTableName}.${quotedField}`,
      key: column.field_name,
      isRelation: false,
      relation: null,
    };
  }

  // ----------------------------------------------------------
  // RELATION ENTITY
  // ----------------------------------------------------------

  const relation = relationByEntityId.get(fieldEntityId);

  if (!relation) {
    console.warn("Relation tidak ditemukan untuk field:", {
      field_id: column.field_id,
      field_name: column.field_name,
      field_entity_id: fieldEntityId,
    });

    return null;
  }

  const quotedAlias = quoteIdentifier(relation.alias);

  if (!quotedAlias) {
    return null;
  }

  const key = `${relation.path}.${column.field_name}`;

  return {
    expression: `${quotedAlias}.${quotedField}`,
    key,
    isRelation: true,
    relation,
  };
}

// ============================================================
// MAIN DATA API
// ============================================================

router.post("/", auth, async (req, res) => {
  try {
    const {
      entityId,
      startRow = 0,
      endRow = 100,
      sortModel = [],
      filterModel = {},
    } = req.body;

    // ========================================================
    // VALIDATION
    // ========================================================

    if (!entityId) {
      return res.status(400).json({
        message: "entityId wajib diisi",
      });
    }

    const parsedStartRow = Number(startRow);
    const parsedEndRow = Number(endRow);

    const safeStartRow =
      Number.isFinite(parsedStartRow) && parsedStartRow >= 0
        ? Math.floor(parsedStartRow)
        : 0;

    const safeEndRow =
      Number.isFinite(parsedEndRow) && parsedEndRow > safeStartRow
        ? Math.floor(parsedEndRow)
        : safeStartRow + 100;

    const limit = Math.min(safeEndRow - safeStartRow, 500);

    // ========================================================
    // TABLE
    // ========================================================

    const tableName = await getEntityTable(entityId);

    if (!tableName) {
      return res.status(404).json({
        message: "Entity not found",
      });
    }

    const quotedTableName = quoteIdentifier(tableName);

    if (!quotedTableName) {
      return res.status(400).json({
        message: "Invalid table name",
      });
    }

    // ========================================================
    // RELATIONS
    // ========================================================

    const relationGraph = await getRelationGraph(entityId);

    const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

    const relationByEntityId = buildRelationByEntityId(relationGraph);

    // ========================================================
    // COLUMNS
    // ========================================================
    //
    // IMPORTANT:
    //
    // Computed column mempunyai:
    //
    // field_id = NULL
    //
    // Karena itu kita harus menggunakan LEFT JOIN.
    //
    // Kalau masih INNER JOIN, row computed akan hilang
    // dari hasil query.
    //
    // ========================================================

    const columnsResult = await db.query(
      `
        SELECT
          c.*,
          f.field_id,
          f.entity_id AS field_entity_id,
          f.field_name,
          f.field_label,
          f.is_sortable,
          f.is_filterable,
          f.is_visible_default,
          e.entity_name AS field_entity_name,
          isc.data_type
        FROM mdf_entity_table_columns c

        LEFT JOIN mdf_entity_fields f
          ON f.field_id = c.field_id

        LEFT JOIN mdf_entities e
          ON e.entity_id = f.entity_id

        LEFT JOIN information_schema.columns isc
          ON isc.table_name = (
            SELECT source_name
            FROM mdf_entities
            WHERE entity_id = f.entity_id
            LIMIT 1
          )
          AND isc.column_name = f.field_name

        WHERE c.entity_id = $1

        ORDER BY c.display_order ASC
      `,
      [entityId],
    );

    const safeColumns = columnsResult.rows;

    if (safeColumns.length === 0) {
      return res.status(200).json({
        columns: [],
        rows: [],
        total: 0,
        defaultFilters: [],
      });
    }

    // ========================================================
    // COLUMN DEFINITIONS
    // ========================================================

    const resolvedColumns = safeColumns
      .map((column) =>
        resolveColumnExpression(
          column,
          entityId,
          quotedTableName,
          relationByEntityId,
        ),
      )
      .filter((column) => column !== null);

    // ========================================================
    // RESOLVED COLUMN MAP
    //
    // IMPORTANT:
    // Computed column TIDAK masuk ke map ini.
    //
    // Karena computed belum mempunyai SQL expression.
    //
    // Contoh:
    //
    // employee_code
    //   -> "mdf_personal"."employee_code"
    //
    // Departments.manager_name
    //   -> "Departments"."manager_name"
    //
    // computed:bonus
    //   -> tidak masuk map
    //
    // ========================================================

    const resolvedColumnMap = new Map();

    for (const column of resolvedColumns) {
      resolvedColumnMap.set(column.key, column);
    }

    // ========================================================
    // RESPONSE COLUMNS
    //
    // Di sinilah computed column tetap dikirim ke frontend.
    //
    // Contoh DB:
    //
    // field_id      = NULL
    // label         = NULL
    // display_order = 22
    // is_visible    = true
    // computed_code = "bonus"
    //
    // Response:
    //
    // field_id      = NULL
    // field_name    = "bonus"
    // field_label   = "bonus"
    // field_key     = "computed:bonus"
    //
    // ========================================================

    const responseColumns = safeColumns
      .map((column) => {
        // ----------------------------------------------------
        // COMPUTED COLUMN
        // ----------------------------------------------------

        if (
          column.computed_code !== null &&
          column.computed_code !== undefined &&
          column.computed_code !== ""
        ) {
          const computedLabel =
            column.label ?? column.computed_code ?? "Computed";

          return {
            ...column,

            field_id: null,

            field_name: column.computed_code,

            field_label: computedLabel,

            field_key: `computed:${column.computed_code}`,

            field_entity_id: Number(entityId),

            field_entity_name: null,

            data_type: "text",

            is_filterable: false,

            is_sortable: false,

            is_visible: Boolean(column.is_visible),

            is_visible_default: true,
          };
        }

        // ----------------------------------------------------
        // NORMAL / RELATION COLUMN
        // ----------------------------------------------------

        const resolved = resolveColumnExpression(
          column,
          entityId,
          quotedTableName,
          relationByEntityId,
        );

        if (!resolved) {
          return null;
        }

        return {
          ...column,
          field_key: resolved.key,
        };
      })
      .filter((column) => column !== null)
      .sort(
        (a, b) => Number(a.display_order ?? 0) - Number(b.display_order ?? 0),
      );

    // ========================================================
    // DEBUG RESPONSE COLUMNS
    // ========================================================

    console.log("=== RESPONSE COLUMNS ===");

    console.table(
      responseColumns.map((column) => ({
        column_id: column.column_id,
        field_id: column.field_id,
        field_name: column.field_name,
        field_label: column.field_label,
        field_key: column.field_key,
        display_order: column.display_order,
        is_visible: column.is_visible,
        computed_code: column.computed_code,
      })),
    );

    // ========================================================
    // DEBUG RESOLVED COLUMNS
    // ========================================================

    console.log("=== RESOLVED COLUMN MAP ===");

    for (const [key, column] of resolvedColumnMap.entries()) {
      console.log({
        key,
        expression: column.expression,
        isRelation: column.isRelation,
        relationPath: column.relation?.path ?? null,
      });
    }

    // ========================================================
    // SELECT COLUMNS
    //
    // IMPORTANT:
    //
    // resolvedColumns hanya berisi:
    //
    // - main field
    // - relation field
    //
    // Computed tidak ada di sini.
    //
    // ========================================================

    const columnList = resolvedColumns
      .map((column) => {
        if (!column.isRelation) {
          return column.expression;
        }

        return `${column.expression} AS "${column.key}"`;
      })
      .join(", ");

    // ========================================================
    // ALLOWED MAIN FIELDS
    //
    // Tetap dipakai untuk fixed/default filter
    // yang memang hanya berasal dari konfigurasi entity utama.
    // ========================================================

    const allowed = new Set(
      safeColumns
        .filter((column) => Number(column.field_entity_id) === Number(entityId))
        .map((column) => column.field_name),
    );

    // ========================================================
    // FILTER CONFIG
    // ========================================================

    const dbFilters = await getDbFilters(entityId);

    const where = [];
    const params = [];

    const userFilterMap = new Set(Object.keys(filterModel || {}));

    // ========================================================
    // FIXED FILTER
    // ========================================================

    applyFixedFilters(dbFilters, allowed, where, params);

    // ========================================================
    // DEFAULT FILTER
    // ========================================================

    applyDefaultFilters(dbFilters, allowed, userFilterMap, where, params);

    // ========================================================
    // USER FILTERS
    //
    // MAIN + RELATION
    //
    // Computed belum didukung untuk filter.
    // Karena computed tidak masuk resolvedColumnMap,
    // filter terhadap computed akan diabaikan.
    //
    // ========================================================

    if (filterModel && typeof filterModel === "object") {
      for (const [field, filter] of Object.entries(filterModel)) {
        const resolvedColumn = resolvedColumnMap.get(field);

        // ----------------------------------------------------
        // FIELD TIDAK DITEMUKAN
        // ----------------------------------------------------

        if (!resolvedColumn) {
          console.warn("USER FILTER FIELD NOT FOUND:", field);

          continue;
        }

        if (!filter) {
          continue;
        }

        // ----------------------------------------------------
        // RELATION FIELD
        // ----------------------------------------------------

        if (resolvedColumn.isRelation) {
          const filterExpression = resolvedColumn.expression;

          // ==================================================
          // TEXT FILTER
          // ==================================================

          if (filter.filterType === "text") {
            const value = filter.filter;

            if (value !== undefined && value !== null && value !== "") {
              switch (filter.type) {
                case "contains": {
                  const placeholder = addParam(params, `%${value}%`);

                  where.push(`${filterExpression}::text LIKE ${placeholder}`);

                  break;
                }

                case "equals": {
                  const placeholder = addParam(params, value);

                  where.push(`${filterExpression}::text = ${placeholder}`);

                  break;
                }

                case "notEqual": {
                  const placeholder = addParam(params, value);

                  where.push(`${filterExpression}::text != ${placeholder}`);

                  break;
                }

                case "startsWith": {
                  const placeholder = addParam(params, `${value}%`);

                  where.push(`${filterExpression}::text LIKE ${placeholder}`);

                  break;
                }

                case "endsWith": {
                  const placeholder = addParam(params, `%${value}`);

                  where.push(`${filterExpression}::text LIKE ${placeholder}`);

                  break;
                }

                case "blank": {
                  where.push(
                    `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
                  );

                  break;
                }

                case "notBlank": {
                  where.push(
                    `(${filterExpression} IS NOT NULL AND ${filterExpression}::text != '')`,
                  );

                  break;
                }

                default:
                  break;
              }
            } else if (filter.type === "blank") {
              where.push(
                `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
              );
            } else if (filter.type === "notBlank") {
              where.push(
                `(${filterExpression} IS NOT NULL AND ${filterExpression}::text != '')`,
              );
            }
          }

          // ==================================================
          // SET FILTER
          // ==================================================

          if (filter.filterType === "set") {
            if (!Array.isArray(filter.values) || filter.values.length === 0) {
              continue;
            }

            const blankSelected = filter.values.some(
              (value) => value === "(Blank)",
            );

            const normalValues = filter.values.filter(
              (value) =>
                value !== "(Blank)" && value !== null && value !== undefined,
            );

            const conditions = [];

            if (blankSelected) {
              conditions.push(
                `(${filterExpression} IS NULL OR ${filterExpression}::text = '')`,
              );
            }

            if (normalValues.length > 0) {
              const placeholders = normalValues.map((value) =>
                addParam(params, value),
              );

              conditions.push(
                `${filterExpression}::text IN (${placeholders.join(", ")})`,
              );
            }

            if (conditions.length > 0) {
              where.push(`(${conditions.join(" OR ")})`);
            }
          }

          // ==================================================
          // NUMBER FILTER
          // ==================================================

          if (filter.filterType === "number") {
            let value = filter.filter;

            if (value === "" || value === null || value === undefined) {
              continue;
            }

            value = Number(value);

            if (Number.isNaN(value)) {
              continue;
            }

            switch (filter.type) {
              case "equals": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} = ${placeholder}`);

                break;
              }

              case "notEqual": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} != ${placeholder}`);

                break;
              }

              case "greaterThan": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} > ${placeholder}`);

                break;
              }

              case "greaterThanOrEqual": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} >= ${placeholder}`);

                break;
              }

              case "lessThan": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} < ${placeholder}`);

                break;
              }

              case "lessThanOrEqual": {
                const placeholder = addParam(params, value);

                where.push(`${filterExpression} <= ${placeholder}`);

                break;
              }

              case "inRange": {
                let to = filter.filterTo;

                if (to === "" || to === null || to === undefined) {
                  continue;
                }

                to = Number(to);

                if (Number.isNaN(to)) {
                  continue;
                }

                const fromPlaceholder = addParam(params, value);

                const toPlaceholder = addParam(params, to);

                where.push(
                  `${filterExpression} BETWEEN ${fromPlaceholder} AND ${toPlaceholder}`,
                );

                break;
              }

              default:
                break;
            }
          }

          // ==================================================
          // DATE FILTER
          // ==================================================

          if (filter.filterType === "date") {
            const value = filter.dateFrom;

            if (!value) {
              continue;
            }

            switch (filter.type) {
              case "equals": {
                const placeholder = addParam(params, value);

                where.push(`DATE(${filterExpression}) = ${placeholder}`);

                break;
              }

              case "lessThan": {
                const placeholder = addParam(params, value);

                where.push(`DATE(${filterExpression}) < ${placeholder}`);

                break;
              }

              case "greaterThan": {
                const placeholder = addParam(params, value);

                where.push(`DATE(${filterExpression}) > ${placeholder}`);

                break;
              }

              case "inRange": {
                if (!filter.dateTo) {
                  continue;
                }

                const fromPlaceholder = addParam(params, filter.dateFrom);

                const toPlaceholder = addParam(params, filter.dateTo);

                where.push(
                  `DATE(${filterExpression}) BETWEEN ${fromPlaceholder} AND ${toPlaceholder}`,
                );

                break;
              }

              default:
                break;
            }
          }

          continue;
        }

        // ====================================================
        // MAIN FIELD
        //
        // Untuk main field tetap gunakan function lama.
        // ====================================================

        applyOperator(field, filter, where, params);
      }
    }

    // ========================================================
    // WHERE
    // ========================================================

    const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    // ========================================================
    // SORT
    // ========================================================

    let orderSQL = "";

    if (Array.isArray(sortModel) && sortModel.length > 0) {
      const sortParts = sortModel
        .filter((sort) => sort && typeof sort.colId === "string")
        .map((sort) => {
          const resolvedColumn = resolvedColumnMap.get(sort.colId);

          if (!resolvedColumn) {
            console.warn("SORT FIELD NOT FOUND:", sort.colId);

            return null;
          }

          const direction = sort.sort === "asc" ? "ASC" : "DESC";

          return `${resolvedColumn.expression} ${direction}`;
        })
        .filter((part) => part !== null);

      if (sortParts.length > 0) {
        orderSQL = `ORDER BY ${sortParts.join(", ")}`;
      }
    }

    // ========================================================
    // DEFAULT SORT
    // ========================================================

    if (!orderSQL) {
      orderSQL = "ORDER BY 1";
    }

    // ========================================================
    // PAGINATION PARAMETERS
    // ========================================================

    const limitPlaceholder = `$${params.length + 1}`;

    const offsetPlaceholder = `$${params.length + 2}`;

    const dataParams = [...params, limit, safeStartRow];

    // ========================================================
    // DEBUG FILTER / SORT
    // ========================================================

    console.log("=== DYNAMIC TABLE REQUEST ===");

    console.log({
      entityId,
      startRow: safeStartRow,
      endRow: safeEndRow,
      sortModel,
      filterModel,
    });

    console.log("WHERE ARRAY:", where);

    console.log("WHERE SQL:", whereSQL);

    console.log("ORDER SQL:", orderSQL);

    console.log("PARAMS:", params);

    // ========================================================
    // DATA QUERY
    // ========================================================

    const dataSQL = `
      SELECT ${columnList}

      FROM ${quotedTableName}

      ${relationSQL}

      ${whereSQL}

      ${orderSQL}

      LIMIT ${limitPlaceholder}
      OFFSET ${offsetPlaceholder}
    `;

    console.log("DATA SQL:", dataSQL);

    console.log("DATA PARAMS:", dataParams);

    const rowsResult = await db.query(dataSQL, dataParams);

    // ========================================================
    // FIRST ROW DEBUG
    // ========================================================

    console.dir(rowsResult.rows[0], {
      depth: null,
    });

    // ========================================================
    // COUNT QUERY
    // ========================================================

    const countSQL = `
      SELECT COUNT(*) AS total

      FROM ${quotedTableName}

      ${relationSQL}

      ${whereSQL}
    `;

    const countResult = await db.query(countSQL, params);

    const total = Number(countResult.rows[0]?.total || 0);

    // ========================================================
    // RESPONSE
    // ========================================================

    return res.status(200).json({
      columns: responseColumns,
      rows: rowsResult.rows,
      total,
      defaultFilters: dbFilters.filter(
        (filter) => filter.filter_type === "default",
      ),
    });
  } catch (error) {
    console.error("API ERROR:", error);

    return res.status(500).json({
      message: "Query error",
    });
  }
});

// ============================================================
// DISTINCT API
// ============================================================

router.post("/distinct", auth, async (req, res) => {
  try {
    const {
      entityId,
      field,
      currentField,
      filterModel = {},
      search = "",
      clearedFilters = [],
    } = req.body;

    console.log("DISTINCT REQUEST:", {
      entityId,
      field,
      currentField,
      filterModel,
      search,
      clearedFilters,
    });

    // ======================================================
    // VALIDATE FIELD
    // ======================================================

    if (!field || typeof field !== "string") {
      return res.status(400).json({
        error: "Invalid field",
      });
    }

    // ======================================================
    // TABLE
    // ======================================================

    const tableName = await getEntityTable(entityId);

    if (!tableName) {
      return res.status(404).json({
        error: "Entity not found",
      });
    }

    const quotedTableName = quoteIdentifier(tableName);

    if (!quotedTableName) {
      return res.status(400).json({
        error: "Invalid database identifier",
      });
    }

    // ======================================================
    // RELATION GRAPH
    // ======================================================

    const relationGraph = await getRelationGraph(entityId);

    const relationSQL = buildRelationGraphJoins(relationGraph, tableName);

    const relationByEntityId = buildRelationByEntityId(relationGraph);

    // ======================================================
    // COLUMNS
    // ======================================================

    const columnsResult = await db.query(
      `
          SELECT
            c.*,
            f.field_id,
            f.entity_id AS field_entity_id,
            f.field_name,
            f.field_label,
            f.is_sortable,
            f.is_filterable,
            f.is_visible_default,
            e.entity_name AS field_entity_name
          FROM mdf_entity_table_columns c
          INNER JOIN mdf_entity_fields f
            ON f.field_id = c.field_id
          INNER JOIN mdf_entities e
            ON e.entity_id = f.entity_id
          WHERE c.entity_id = $1
        `,
      [entityId],
    );

    // ======================================================
    // FIND REQUESTED COLUMN
    // ======================================================

    const column = columnsResult.rows.find((item) => {
      // ==================================================
      // MAIN COLUMN
      // ==================================================

      if (
        Number(item.field_entity_id) === Number(entityId) &&
        item.field_name === field
      ) {
        return true;
      }

      // ==================================================
      // RELATION COLUMN
      // ==================================================

      const relation = relationByEntityId.get(Number(item.field_entity_id));

      if (!relation) {
        return false;
      }

      return `${relation.path}.${item.field_name}` === field;
    });

    if (!column) {
      return res.status(400).json({
        error: "Field is not allowed",
      });
    }

    // ======================================================
    // RESOLVE DISTINCT COLUMN
    // ======================================================

    const resolvedColumn = resolveColumnExpression(
      column,
      entityId,
      quotedTableName,
      relationByEntityId,
    );

    if (!resolvedColumn) {
      return res.status(400).json({
        error: "Unable to resolve field",
      });
    }

    // ======================================================
    // ALLOWED MAIN FIELDS
    // ======================================================

    const allowed = await getAllowedFields(entityId);

    const allowedSet = toAllowedSet(allowed);

    // ======================================================
    // DB FILTERS
    // ======================================================

    const dbFilters = await getDbFilters(entityId);

    // ======================================================
    // WHERE / PARAMS
    // ======================================================

    const where = [];
    const params = [];

    // ======================================================
    // USER FILTER MAP
    // ======================================================

    const userFilterMap = buildUserFilterMap(filterModel);

    // ======================================================
    // FIXED FILTER
    // ======================================================

    applyFixedFilters(dbFilters, allowedSet, where, params);

    // ======================================================
    // DEFAULT FILTER
    // ======================================================

    applyDefaultFilters(
      dbFilters,
      allowedSet,
      userFilterMap,
      where,
      params,
      currentField || null,
    );

    // ======================================================
    // RESOLVE FILTER FIELD
    // ======================================================

    const resolveFilterField = (filterField) => {
      // ==================================================
      // MAIN FIELD
      // ==================================================

      const mainColumn = columnsResult.rows.find(
        (item) =>
          Number(item.field_entity_id) === Number(entityId) &&
          item.field_name === filterField,
      );

      if (mainColumn) {
        return `${quotedTableName}.${safeField(filterField)}`;
      }

      // ==================================================
      // RELATION FIELD
      // ==================================================

      const relationColumn = columnsResult.rows.find((item) => {
        const relation = relationByEntityId.get(Number(item.field_entity_id));

        if (!relation) {
          return false;
        }

        return `${relation.path}.${item.field_name}` === filterField;
      });

      if (!relationColumn) {
        return null;
      }

      // ==================================================
      // RELATION
      // ==================================================

      const relation = relationByEntityId.get(
        Number(relationColumn.field_entity_id),
      );

      if (!relation) {
        return null;
      }

      // ==================================================
      // RELATION PATH
      // ==================================================

      const pathParts = String(relation.path).split(".").filter(Boolean);

      if (pathParts.length === 0) {
        return null;
      }

      /*
       * Untuk relation langsung:
       *
       * Departments.department
       *
       * alias:
       *
       * Departments
       *
       * expression:
       *
       * "Departments"."department"
       */

      const relationAlias = pathParts[pathParts.length - 1];

      return `${safeField(relationAlias)}.${safeField(
        relationColumn.field_name,
      )}`;
    };

    // ======================================================
    // USER FILTERS
    //
    // MAIN + RELATION
    // ======================================================

    applyUserFilters(
      filterModel,
      allowedSet,
      where,
      params,
      currentField || null,
      resolveFilterField,
    );

    // ======================================================
    // SEARCH
    // ======================================================

    if (typeof search === "string" && search.trim()) {
      const placeholder = addParam(params, `%${search.trim()}%`);

      where.push(`${resolvedColumn.expression}::text ILIKE ${placeholder}`);
    }

    // ======================================================
    // WHERE
    // ======================================================

    const whereSQL = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    // ======================================================
    // DISTINCT
    // ======================================================

    const sql = `
      SELECT DISTINCT
        CASE
          WHEN ${resolvedColumn.expression} IS NULL
            OR ${resolvedColumn.expression}::text = ''
          THEN '(Blank)'
          ELSE ${resolvedColumn.expression}::text
        END AS value
      FROM ${quotedTableName}
      ${relationSQL}
      ${whereSQL}
      ORDER BY value ASC
      LIMIT 100
    `;

    // ======================================================
    // DEBUG
    // ======================================================

    console.log("DISTINCT RESOLVED COLUMN:", resolvedColumn);

    console.log("DISTINCT CURRENT FIELD:", currentField);

    console.log("DISTINCT FILTER MODEL:", filterModel);

    console.log("DISTINCT WHERE:", where);

    console.log("DISTINCT SQL:", sql);

    console.log("DISTINCT PARAMS:", params);

    // ======================================================
    // EXECUTE
    // ======================================================

    const result = await db.query(sql, params);

    // ======================================================
    // RESPONSE
    // ======================================================

    const values = result.rows.map((row) => row.value);

    return res.status(200).json(values);
  } catch (error) {
    console.error("DISTINCT ERROR:", error);

    return res.status(500).json({
      error: "Internal Server Error",
    });
  }
});

// ============================================================
// COLUMN VISIBILITY BY USER
// ============================================================

router.get("/:entityId/column_visibility_by_user", auth, async (req, res) => {
  try {
    const { entityId } = req.params;
    const userId = req.user.id;

    if (!entityId) {
      return res.status(400).json({
        message: "entityId wajib diisi",
      });
    }

    // =====================================================
    // PHYSICAL + RELATION COLUMN USER SETTINGS
    // =====================================================

    const userFieldSettings = await db.query(
      `
          SELECT
            ufs.column_id,
            ufs.field_id,
            ufs.display_order,
            ufs.is_visible
          FROM mdf_user_field_settings ufs
          INNER JOIN mdf_entity_fields ef
            ON ef.field_id = ufs.field_id
          WHERE ufs.entity_id = $1
            AND ufs.user_id = $2
        `,
      [entityId, userId],
    );

    // =====================================================
    // COMPUTED COLUMN USER SETTINGS
    // =====================================================

    const userComputedSettings = await db.query(
      `
          SELECT
            uccs.computed_column_id AS column_id,
            NULL::BIGINT AS field_id,
            uccs.display_order,
            uccs.is_visible
          FROM mdf_user_computed_column_settings uccs
          WHERE uccs.entity_id = $1
            AND uccs.user_id = $2
        `,
      [entityId, userId],
    );

    // =====================================================
    // COMBINE
    // =====================================================

    const columns = [
      ...userFieldSettings.rows,
      ...userComputedSettings.rows,
    ].sort((a, b) => Number(a.display_order) - Number(b.display_order));

    // =====================================================
    // USER HAS SETTINGS
    // =====================================================

    if (columns.length > 0) {
      return res.status(200).json({
        message: "Success",
        source: "user",
        columns,
      });
    }

    // =====================================================
    // FALLBACK DEFAULT
    // =====================================================

    const defaultSettings = await db.query(
      `
          SELECT
            field_id AS column_id,
            field_id,
            display_order,
            is_visible_default AS is_visible
          FROM mdf_entity_fields
          WHERE entity_id = $1
          ORDER BY display_order ASC
        `,
      [entityId],
    );

    return res.status(200).json({
      message: "Success",
      source: "default",
      columns: defaultSettings.rows,
    });
  } catch (error) {
    console.error("COLUMN VISIBILITY ERROR:", error);

    return res.status(500).json({
      message: "Failed load visibility setting",
      error: error.message,
    });
  }
});

// ============================================================
// SAVE COLUMN VISIBILITY BY USER
// ============================================================
router.post(
  "/:entityId/save_column_visibility_by_user",
  auth,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const entityId = Number(req.params.entityId);
      const { columns } = req.body;

      if (!userId) {
        return res.status(401).json({
          message: "User not found in JWT",
        });
      }

      if (!Number.isInteger(entityId) || entityId <= 0) {
        return res.status(400).json({
          message: "Invalid Entity ID",
        });
      }

      if (!Array.isArray(columns)) {
        return res.status(400).json({
          message: "Columns must be an array",
        });
      }

      // =====================================================
      // VALIDATE COLUMN SETTINGS
      // =====================================================

      for (const column of columns) {
        if (
          !Number.isInteger(column.column_id) ||
          column.column_id <= 0 ||
          (column.field_id !== null && !Number.isInteger(column.field_id)) ||
          !Number.isInteger(column.display_order) ||
          column.display_order < 0 ||
          typeof column.is_visible !== "boolean"
        ) {
          return res.status(400).json({
            message: "Invalid column setting format",
          });
        }
      }

      await db.query("BEGIN");

      try {
        for (const column of columns) {
          // =================================================
          // COMPUTED COLUMN
          // field_id = null
          // =================================================

          if (column.field_id === null) {
            await db.query(
              `
                INSERT INTO mdf_user_computed_column_settings
                (
                  user_id,
                  entity_id,
                  computed_column_id,
                  display_order,
                  is_visible,
                  created_at,
                  updated_at
                )
                VALUES
                (
                  $1,
                  $2,
                  $3,
                  $4,
                  $5,
                  NOW(),
                  NOW()
                )
                ON CONFLICT
                (
                  user_id,
                  entity_id,
                  computed_column_id
                )
                DO UPDATE SET
                  display_order =
                    EXCLUDED.display_order,
                  is_visible =
                    EXCLUDED.is_visible,
                  updated_at =
                    NOW()
              `,
              [
                userId,
                entityId,
                column.column_id,
                column.display_order,
                column.is_visible,
              ],
            );

            continue;
          }

          // =================================================
          // PHYSICAL / RELATION COLUMN
          // field_id != null
          // =================================================

          await db.query(
            `
              INSERT INTO mdf_user_field_settings
              (
                user_id,
                entity_id,
                column_id,
                field_id,
                display_order,
                is_visible,
                created_at,
                updated_at
              )
              VALUES
              (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                NOW(),
                NOW()
              )
              ON CONFLICT
              (
                user_id,
                entity_id,
                field_id
              )
              DO UPDATE SET
                column_id =
                  EXCLUDED.column_id,
                display_order =
                  EXCLUDED.display_order,
                is_visible =
                  EXCLUDED.is_visible,
                updated_at =
                  NOW()
            `,
            [
              userId,
              entityId,
              column.column_id,
              column.field_id,
              column.display_order,
              column.is_visible,
            ],
          );
        }

        await db.query("COMMIT");

        return res.status(200).json({
          message: "Column settings saved successfully",
        });
      } catch (error) {
        await db.query("ROLLBACK");
        throw error;
      }
    } catch (error) {
      console.error("Save column visibility error:", error);

      return res.status(500).json({
        message: "Failed to save column settings",
      });
    }
  },
);

module.exports = router;
