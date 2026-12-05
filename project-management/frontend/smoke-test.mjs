// End-to-end check of a running backend. Usage (from the frontend folder): npm run smoke
import assert from "node:assert/strict";

const HOST = process.argv[2] || "http://localhost:8080";
const BASE = `${HOST}/api`;

async function call(method, path, { body, token, expect = 200 } = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(BASE + path, {
        method,
        headers: {
            ...(body && !isForm && { "Content-Type": "application/json" }),
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: isForm ? body : body && JSON.stringify(body),
    });
    const text = await res.text();
    assert.equal(res.status, expect, `${method} ${path}: expected ${expect}, got ${res.status} ${text.slice(0, 300)}`);
    console.log("ok ", res.status, method, path);
    return text ? JSON.parse(text) : null;
}

async function uploadImage(path, token) {
    // only the PNG signature is checked
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const form = new FormData();
    form.append("file", new Blob([png], { type: "image/png" }), "a.png");
    await call("POST", path, { body: form, token });
}

async function checkImage(url) {
    const res = await fetch(HOST + url);
    assert.equal(res.status, 200, `GET ${url}: got ${res.status}`);
    assert.equal(res.headers.get("content-type"), "image/png");
    console.log("ok ", res.status, "GET", url);
}

const email = `smoke${Date.now()}@example.com`;
const password = "password123";
const account = { name: "Smoke", email, password };

await call("GET", "/health");
await call("GET", "/workspaces", { expect: 401 });
const { token } = await call("POST", "/auth/register", { body: account });
await call("POST", "/auth/register", { body: account, expect: 409 });
await call("POST", "/auth/login", { body: { email, password: "wrong-password" }, expect: 401 });
const me = await call("GET", "/auth/me", { token });
const workspaces = () => call("GET", "/workspaces", { token });
const ws = (await workspaces())[0].id;

const project = (await call("POST", `/workspaces/${ws}/projects`, {
    body: { name: "Demo", progress: 0, start_date: "2026-01-01", end_date: "2026-12-31" }, token,
})).id;
const task = (await call("POST", `/projects/${project}/tasks`, {
    body: { title: "First task", due_date: "2026-12-31", assigneeId: me.id }, token,
})).id;
await call("PATCH", `/tasks/${task}`, { body: { status: "DONE" }, token });
await call("POST", `/tasks/${task}/comments`, { body: { content: "Looks good" }, token });
assert.equal((await call("GET", `/tasks/${task}/comments`, { token })).length, 1);
await call("PUT", `/projects/${project}`, { body: { name: "Demo 2", progress: 50 }, token });
const saved = (await workspaces())[0].projects[0];
assert.equal(saved.name, "Demo 2");
assert.equal(saved.tasks[0].status, "DONE");

await uploadImage("/auth/me/image", token);
await checkImage((await call("GET", "/auth/me", { token })).image);
await uploadImage(`/workspaces/${ws}/image`, token);
await checkImage((await workspaces())[0].image_url);
await call("DELETE", "/auth/me/image", { token });
await call("DELETE", `/workspaces/${ws}/image`, { token });

await call("POST", `/workspaces/${ws}/invites`, { body: { email: "friend@example.com", role: "MEMBER" }, token });
await call("POST", "/tasks/delete", { body: { ids: [task] }, token });
await call("DELETE", `/projects/${project}`, { token });

// only a member who is an admin may delete a workspace
const extra = (await call("POST", "/workspaces", { body: { name: "Temporary" }, token })).id;
const other = (await call("POST", "/auth/register", { body: { name: "Other", email: `other.${email}`, password } })).token;
await call("DELETE", `/workspaces/${extra}`, { token: other, expect: 404 });
await call("DELETE", `/workspaces/${extra}`, { token });
assert.ok(!(await workspaces()).some((w) => w.id === extra));

await call("POST", "/auth/logout", { token });
await call("GET", "/auth/me", { token, expect: 401 });
console.log("\nAll checks passed.");
