import bcrypt from "bcryptjs";

// Hash password with bcrypt
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

// Compare password with hashed password
export async function comparePassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}

let dummyPasswordHash: Promise<string> | undefined;
export async function performDummyPasswordCheck(password: string) {
  dummyPasswordHash ??= hashPassword("not-a-real-user-password");
  await comparePassword(password, await dummyPasswordHash);
}
