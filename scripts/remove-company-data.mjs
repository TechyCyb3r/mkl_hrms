import fs from "node:fs";
import mongoose from "mongoose";

const env = fs.readFileSync(".env.local", "utf8");
const uri = env.match(/^MONGODB_URI=(.*)$/m)?.[1]?.trim();
if (!uri) throw new Error("MONGODB_URI missing from .env.local");

try {
  await mongoose.connect(uri, { dbName: "hrms" });
  const db = mongoose.connection.db;
  const collections = (await db.listCollections().toArray()).map(({ name }) => name);
  let removedLinks = 0;
  for (const name of collections) {
    const collection = db.collection(name);
    for (const index of await collection.listIndexes().toArray()) {
      if (Object.keys(index.key || {}).includes("companyId")) {
        await collection.dropIndex(index.name);
      }
    }
    const result = await collection.updateMany(
      { $or: [{ companyId: { $exists: true } }, { targetCompanyId: { $exists: true } }] },
      { $unset: { companyId: "", targetCompanyId: "" } },
    );
    removedLinks += result.modifiedCount;
  }
  const dropped = collections.includes("companies");
  if (dropped) await db.collection("companies").drop();
  let workplacePoliciesMigrated = false;
  if (collections.includes("companypolicies")) {
    const [policy] = await db.collection("companypolicies").find({}).sort({ updatedAt: -1 }).limit(1).toArray();
    if (policy) await db.collection("workplacepolicies").replaceOne({ _id: policy._id }, policy, { upsert: true });
    await db.collection("companypolicies").drop();
    workplacePoliciesMigrated = Boolean(policy);
  }
  let remainingLinks = 0;
  for (const name of collections.filter((name) => name !== "companies")) {
    remainingLinks += await db.collection(name).countDocuments({
      $or: [{ companyId: { $exists: true } }, { targetCompanyId: { $exists: true } }],
    });
  }
  console.log(JSON.stringify({ collections: collections.length, removedLinks, companiesCollectionDropped: dropped, workplacePoliciesMigrated, remainingCompanyReferences: remainingLinks }));
} finally {
  await mongoose.disconnect();
}
