import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const root = process.cwd();
const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const credentialsPath = path.join(root, "test-employee-credentials.json");
const outputDir = path.join(root, "hr-reports", "ui-screenshots");
const port = 9337;
if (!fs.existsSync(edgePath)) throw new Error("Microsoft Edge was not found at its standard install path.");
if (!fs.existsSync(credentialsPath)) throw new Error("Dummy test credentials file was not found.");
fs.mkdirSync(outputDir, { recursive: true });

const saved = JSON.parse(fs.readFileSync(credentialsPath, "utf8"));
const admin = saved.credentials.find((item) => item.role === "SUPER_ADMIN");
const employee = saved.credentials.find((item) => item.role === "EMPLOYEE");
if (!admin || !employee) throw new Error("A dummy admin and employee login are required.");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "worksphere-hrms-ui-"));
const browser = spawn(edgePath, [
  "--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-gpu",
  "--remote-allow-origins=*", `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`, "--window-size=1440,1000", "about:blank",
], { windowsHide: true, stdio: "ignore" });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForEndpoint(url) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch { /* Edge is still starting. */ }
    await sleep(300);
  }
  throw new Error("Headless browser did not start in time.");
}

async function openPage() {
  const target = await fetch(`http://127.0.0.1:${port}/json/new?http://localhost:3000/login`, { method: "PUT" }).then((response) => response.json());
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    if (message.error) callbacks.reject(new Error(message.error.message));
    else callbacks.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send("Page.enable");
  await sleep(900);
  return { socket, send };
}

async function evaluate(send, expression) {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "Browser script failed.");
  return result.result.value;
}

async function captureSession(account, mode, pages) {
  const { socket, send } = await openPage();
  try {
    const loginBody = JSON.stringify({ email: account.email, password: account.password, loginMode: mode });
    const login = await evaluate(send, `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},credentials:'include',body:${JSON.stringify(loginBody)}}).then(async r=>({ok:r.ok,status:r.status,data:await r.json()}))`);
    if (!login.ok) throw new Error(`${mode} demo account sign-in failed with HTTP ${login.status}.`);

    for (const page of pages) {
      await send("Page.navigate", { url: `http://localhost:3000${page.path}` });
      await sleep(2100);
      await evaluate(send, "document.querySelector('nextjs-portal')?.remove() || true");
      const image = await send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: true });
      fs.writeFileSync(path.join(outputDir, page.file), Buffer.from(image.data, "base64"));
      console.log(`Captured ${page.label}`);
    }
  } finally {
    socket.close();
  }
}

try {
  await waitForEndpoint(`http://127.0.0.1:${port}/json/version`);
  await captureSession(admin, "admin", [
    { path: "/dashboard", file: "admin-dashboard.png", label: "Admin dashboard" },
    { path: "/dashboard/employees", file: "admin-employees.png", label: "Admin employee management" },
    { path: "/dashboard/leaves", file: "admin-leaves.png", label: "Admin leave management" },
  ]);
  await captureSession(employee, "employee", [
    { path: "/dashboard", file: "employee-dashboard.png", label: "Employee dashboard" },
    { path: "/dashboard/attendance", file: "employee-attendance.png", label: "Employee attendance" },
    { path: "/dashboard/payroll", file: "employee-payslips.png", label: "Employee payslips" },
  ]);
  console.log(`Screenshots saved to ${outputDir}`);
} finally {
  browser.kill();
}
