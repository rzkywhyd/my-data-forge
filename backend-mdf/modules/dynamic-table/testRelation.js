require("dotenv").config();

const {
  getEntityRelations,
  groupEntityRelations,
  buildRelationJoins,
} = require("./relationService");

async function test() {
  try {
    const relations = await getEntityRelations(2);

    const groups = groupEntityRelations(relations);

    const joinSQL = buildRelationJoins(groups, "personals");

    console.log("\nGenerated JOIN:");
    console.log(joinSQL);
  } catch (error) {
    console.error("Error testing relations:", error);
  }
}

test();
