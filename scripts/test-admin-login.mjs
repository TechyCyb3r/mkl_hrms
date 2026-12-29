// Test both login approaches

async function test(name, body) {
  try {
    const res = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    console.log(name, "-> Status:", res.status, "Message:", data.message);
  } catch (error) {
    console.error(name, "-> Error:", error.message);
  }
}

// Admin mode
await test("ADMIN", { email: "admin@hrms.com", password: "admin123", loginMode: "admin" });

// Employee mode (no loginMode)
await test("EMPLOYEE", { email: "admin@hrms.com", password: "admin123" });

// Empty mode
await test("DEFAULT", { email: "admin@hrms.com", password: "admin123", loginMode: "employee" });