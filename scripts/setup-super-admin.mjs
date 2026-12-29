import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

loadEnvConfig(process.cwd());

const rl = readline.createInterface({ input: stdin, output: stdout });
const ask = (label) => rl.question(label);

async function askHidden(label) {
  stdout.write(label);
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Run setup from an interactive terminal so the password can stay hidden.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    const onKeypress = (character, key) => {
      if (key?.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Setup cancelled."));
      } else if (key?.name === "return") {
        cleanup();
        stdout.write("\n");
        resolve(value);
      } else if (key?.name === "backspace") {
        value = value.slice(0, -1);
      } else if (character && !key?.ctrl && !key?.meta) {
        value += character;
      }
    };
    const cleanup = () => {
      stdin.off("keypress", onKeypress);
      stdin.setRawMode(false);
      stdin.pause();
    };
    readline.emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("keypress", onKeypress);
  });
}

const User = mongoose.models.User || mongoose.model("User", new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, required: true },
  isVerified: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  isFirstLogin: { type: Boolean, default: false },
  profileImage: { type: String, default: "" },
}, { timestamps: true, collection: "users" }));
const BootstrapLock = mongoose.models.BootstrapLock || mongoose.model("BootstrapLock", new mongoose.Schema({
  _id: { type: String },
}, { timestamps: true, collection: "bootstrap_locks" }));
let lockAcquired = false;
let setupSucceeded = false;

try {
  const firstName = (await ask("Super Admin first name: ")).trim();
  const lastName = (await ask("Super Admin last name: ")).trim();
  const email = (await ask("Super Admin email: ")).trim().toLowerCase();
  const password = await askHidden("Super Admin password (minimum 12 characters): ");

  if (firstName.length < 2 || lastName.length < 2) throw new Error("First and last names must each be at least 2 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");
  if (!process.env.MONGODB_URI?.trim()) throw new Error("MONGODB_URI is not configured in .env.local.");

  await mongoose.connect(process.env.MONGODB_URI.trim(), {
    dbName: process.env.MONGODB_DB_NAME?.trim() || "hrms",
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await BootstrapLock.create({ _id: "initial-super-admin" });
    lockAcquired = true;
  } catch {
    throw new Error("Initial Super Admin setup has already been run or is currently running.");
  }

  const conflict = await User.findOne({ email }).lean();
  if (conflict && !(conflict.role === "SUPER_ADMIN" && conflict.email === "admin@worksphere.com")) {
    throw new Error("That email is already assigned to another account.");
  }

  const legacySeed = await User.findOne({ email: "admin@worksphere.com", role: "SUPER_ADMIN" });
  const otherSuperAdmins = await User.countDocuments({ role: "SUPER_ADMIN", ...(legacySeed ? { _id: { $ne: legacySeed._id } } : {}) });
  if (otherSuperAdmins > 0) throw new Error("A Super Admin already exists. Setup only creates or replaces the initial account.");

  const hashedPassword = await bcrypt.hash(password, 12);
  if (legacySeed) {
    legacySeed.firstName = firstName;
    legacySeed.lastName = lastName;
    legacySeed.email = email;
    legacySeed.password = hashedPassword;
    legacySeed.isVerified = true;
    legacySeed.isActive = true;
    legacySeed.isFirstLogin = false;
    await legacySeed.save();
    setupSucceeded = true;
    console.log(`Initial Super Admin account updated in database: ${email}`);
  } else {
    await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      role: "SUPER_ADMIN",
      isVerified: true,
      isActive: true,
      isFirstLogin: false,
      profileImage: "",
    });
    setupSucceeded = true;
    console.log(`Initial Super Admin account created in database: ${email}`);
  }
} catch (error) {
  const safeMessage = error instanceof Error && /^(First and last names|Enter a valid email|Password must be|Run setup from|That email is already|A Super Admin already exists|Initial Super Admin setup|MONGODB_URI)/.test(error.message)
    ? error.message
    : "Setup failed. Check database connectivity and try again.";
  console.error(`Super Admin setup failed: ${safeMessage}`);
  process.exitCode = 1;
} finally {
  if (lockAcquired && !setupSucceeded) {
    await BootstrapLock.deleteOne({ _id: "initial-super-admin" }).catch(() => undefined);
  }
  rl.close();
  await mongoose.disconnect().catch(() => undefined);
}
