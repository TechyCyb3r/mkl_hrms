import fs from "node:fs";
import mongoose from "mongoose";

const env = fs.readFileSync(".env.local", "utf8");
const uri = env.match(/^MONGODB_URI=(.*)$/m)?.[1]?.trim();
if (!uri) throw new Error("MONGODB_URI missing from .env.local");

try {
  await mongoose.connect(uri, { dbName: "hrms" });
  const db = mongoose.connection.db;
  const users = await db.collection("users").find({
    firstName: { $regex: /^Ishita$/i },
    lastName: { $regex: /^Desai$/i },
  }).project({ _id: 1, firstName: 1, lastName: 1 }).toArray();
  if (users.length !== 1) {
    console.log(JSON.stringify({ exactUserMatches: users.length, deletedAttendanceRecords: 0 }));
    process.exitCode = 2;
  } else {
    const employee = await db.collection("employees").findOne({ userId: users[0]._id }, { projection: { _id: 1, employeeId: 1 } });
    if (!employee) {
      console.log(JSON.stringify({ exactUserMatches: 1, employeeRecordFound: false, deletedAttendanceRecords: 0 }));
      process.exitCode = 3;
    } else {
      const result = await db.collection("attendances").deleteMany({ employeeId: employee._id });
      console.log(JSON.stringify({ exactUserMatches: 1, employeeRecordFound: true, deletedAttendanceRecords: result.deletedCount }));
    }
  }
} finally {
  await mongoose.disconnect();
}
