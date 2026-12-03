import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import vm from "node:vm";
import ts from "typescript";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);

function load(file, mocks = {}) {
  const source = ts.transpileModule(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const loadedModule = { exports: {} };
  vm.runInNewContext(source, {
    module: loadedModule, exports: loadedModule.exports, Buffer, URL, Response, console,
    require: (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
  }, { filename: file });
  return loadedModule.exports;
}

const { authConfig } = load("auth.config.ts");

test("proxy protects every dashboard route and preserves public access", () => {
  for (const pathname of ["/dashboard", "/dashboard/projects", "/dashboard/projects/new", "/dashboard/projects/1/edit"]) {
    assert.equal(authConfig.callbacks.authorized({ auth: null, request: { nextUrl: new URL(pathname, "https://portfolio.test") } }), false);
    assert.equal(authConfig.callbacks.authorized({ auth: { user: {} }, request: { nextUrl: new URL(pathname, "https://portfolio.test") } }), true);
  }
  for (const pathname of ["/", "/projects", "/projects/1", "/products", "/about", "/login"]) {
    assert.equal(authConfig.callbacks.authorized({ auth: null, request: { nextUrl: new URL(pathname, "https://portfolio.test") } }), true);
  }
  const response = authConfig.callbacks.authorized({ auth: { user: {} }, request: { nextUrl: new URL("https://portfolio.test/login") } });
  assert.equal(response.headers.get("location"), "https://portfolio.test/dashboard");
});

test("JWT session exposes a safe identity", () => {
  const session = { user: { name: "Owner", email: "owner@example.test" } };
  const result = authConfig.callbacks.session({ session, token: { sub: "1", unrelatedSecret: "excluded" } });
  assert.deepEqual(result.user, { id: "1", name: "Owner", email: "owner@example.test" });
  assert.equal(authConfig.session.strategy, "jwt");
});

test("credentials reject malformed, incorrect and non-owner logins; return safe owner fields", async () => {
  const password = randomBytes(24).toString("base64url");
  const owner = { id: 1, name: "Owner", email: "owner@example.test", passwordHash: await bcrypt.hash(password, 4) };
  let config;
  let lookups = 0;
  load("auth.ts", {
    "next-auth": (value) => { config = value; return {}; },
    "next-auth/providers/credentials": (value) => value,
    "./auth.config": { authConfig },
    "@/lib/owner-db": { getUserByEmail: async (email) => { lookups++; return email === owner.email ? owner : null; } },
  });
  const authorize = config.providers[0].authorize;
  assert.equal(await authorize({ email: "invalid", password }), null);
  assert.equal(await authorize({ email: owner.email, password: "short" }), null);
  assert.equal(await authorize({ email: owner.email, password: "x".repeat(73) }), null);
  assert.equal(lookups, 0);
  assert.equal(await authorize({ email: "other@example.test", password }), null);
  assert.equal(await authorize({ email: owner.email, password: randomBytes(24).toString("base64url") }), null);
  const result = await authorize({ email: " OWNER@EXAMPLE.TEST ", password });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { id: "1", name: owner.name, email: owner.email });
});

function sessionHarness() {
  let currentSession = null;
  let owner = { id: 1, name: "Owner", email: "owner@example.test" };
  const helpers = load("lib/owner-session.ts", {
    "server-only": {},
    "next/navigation": { redirect: (path) => { throw new Error(`REDIRECT:${path}`); } },
    "@/auth": { auth: async () => currentSession },
    "./owner-db": { getOwnerIdentity: async () => owner },
  });
  return { ...helpers, setSession: (value) => { currentSession = value; }, setOwner: (value) => { owner = value; } };
}

test("owner authorization verifies both database identity and session identity", async () => {
  const h = sessionHarness();
  for (const user of [null, {}, { id: "2", email: "owner@example.test" }, { id: "1", email: "other@example.test" }]) {
    h.setSession(user ? { user } : null);
    await assert.rejects(h.requireOwnerSession(), /Not authenticated/);
  }
  h.setSession({ user: { id: "1", email: "owner@example.test" } });
  assert.ok(await h.requireOwnerSession());
  h.setOwner(null);
  await assert.rejects(h.requireOwnerSession(), /Not authenticated/);
  await assert.rejects(h.requireOwnerPage(), /REDIRECT:\/login/);
});

function actionsHarness() {
  const h = sessionHarness();
  const writes = [];
  const refreshed = [];
  let databaseError = false;
  let rowCount = 1;
  let signInResult;
  class AuthError extends Error { constructor(type) { super(type); this.type = type; } }
  const actions = load("app/lib/actions.ts", {
    "next-auth": { AuthError },
    "@vercel/postgres": { sql: async (strings, ...values) => {
      writes.push({ sql: strings.join("?"), values });
      if (databaseError) throw new Error("Database details must stay private");
      return { rows: [{ id: 987654 }], rowCount };
    } },
    "next/cache": { revalidatePath: (path) => refreshed.push(path) },
    "next/navigation": { redirect: (path) => { throw new Error(`REDIRECT:${path}`); } },
    "@/auth": { signIn: async (_provider, data) => { if (signInResult instanceof Error) throw signInResult; signInResult = data; } },
    "@/lib/owner-session": h,
  });
  return { ...actions, ...h, writes, refreshed, AuthError, setSignIn: (value) => { signInResult = value; }, getSignIn: () => signInResult, failDatabase: () => { databaseError = true; }, missingRow: () => { rowCount = 0; } };
}

function projectForm(overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: "Test project", description: "Temporary project", type: "school", technologies: "TypeScript, SQL, TypeScript", link: "https://example.test/project", ...overrides })) data.set(key, value);
  return data;
}

for (const action of ["createProject", "updateProject", "deleteProject"]) {
  test(`${action} rejects unauthenticated and non-owner direct calls before SQL`, async () => {
    const h = actionsHarness();
    const invoke = () => action === "createProject" ? h[action](undefined, projectForm()) : action === "updateProject" ? h[action](1, undefined, projectForm()) : h[action](1, undefined);
    await assert.rejects(invoke(), /Not authenticated/);
    h.setSession({ user: { id: "2", email: "owner@example.test" } });
    await assert.rejects(invoke(), /Not authenticated/);
    assert.equal(h.writes.length, 0);
  });
}

test("create and update validate input, parameterize SQL, and revalidate public and protected views", async () => {
  const h = actionsHarness();
  h.setSession({ user: { id: "1", email: "owner@example.test" } });
  for (const overrides of [{ title: " " }, { description: "" }, { type: "invalid" }, { technologies: " , " }, { link: "javascript:alert(1)" }]) {
    assert.equal(typeof await h.createProject(undefined, projectForm(overrides)), "string");
  }
  assert.equal(await h.updateProject(-1, undefined, projectForm()), "Invalid project ID.");
  assert.equal(h.writes.length, 0);
  const title = "Project'); DROP TABLE projects; --";
  await assert.rejects(h.createProject(undefined, projectForm({ title })), /REDIRECT:\/dashboard\/projects/);
  await assert.rejects(h.updateProject(987654, undefined, projectForm()), /REDIRECT:\/dashboard\/projects/);
  assert.equal(h.writes.length, 2);
  assert.ok(!h.writes[0].sql.includes(title));
  assert.equal(h.writes[0].values[0], title);
  assert.equal(h.writes[0].values[3], '["TypeScript","SQL"]');
  assert.ok(h.refreshed.includes("/dashboard/projects"));
  assert.ok(h.refreshed.includes("/projects"));
  assert.ok(h.refreshed.includes("/projects/987654"));
  assert.ok(h.refreshed.includes("/"));
});

test("owner delete revalidates listings and reports missing records", async () => {
  const h = actionsHarness();
  h.setSession({ user: { id: "1", email: "owner@example.test" } });
  assert.equal(await h.deleteProject(987654, undefined), undefined);
  assert.equal(h.writes.length, 1);
  assert.ok(h.refreshed.includes("/dashboard/projects"));
  h.missingRow();
  assert.equal(await h.deleteProject(987654, undefined), "Project not found.");
});

test("database failures return safe form errors", async () => {
  const h = actionsHarness();
  h.setSession({ user: { id: "1", email: "owner@example.test" } });
  h.failDatabase();
  assert.equal(await h.createProject(undefined, projectForm()), "Unable to create the project. Please try again.");
  assert.equal(await h.updateProject(1, undefined, projectForm()), "Unable to update the project. Please try again.");
  assert.equal(await h.deleteProject(1, undefined), "Unable to delete the project. Please try again.");
  assert.equal(h.refreshed.length, 0);
});

test("login errors are safe and submitted redirect destinations are ignored", async () => {
  const h = actionsHarness();
  const form = new FormData();
  form.set("email", "owner@example.test");
  form.set("password", randomBytes(24).toString("base64url"));
  form.set("redirectTo", "https://untrusted.test");
  await h.authenticate(undefined, form);
  assert.equal(h.getSignIn().redirectTo, "/dashboard");
  h.setSignIn(new h.AuthError("CredentialsSignin"));
  assert.equal(await h.authenticate(undefined, form), "Invalid email or password.");
  h.setSignIn(new h.AuthError("CallbackRouteError"));
  assert.equal(await h.authenticate(undefined, form), "Something went wrong.");
  h.setSignIn(new Error("REDIRECT:/dashboard"));
  await assert.rejects(h.authenticate(undefined, form), /REDIRECT:\/dashboard/);
});
