import { test } from "node:test";
import assert from "node:assert/strict";
import app from "./app.js";

const withServer = async (run) => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

test("GET /api/health returns ok", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "Jay Ganesh Auto Cars API");
  });
});

test("unknown API route returns a JSON 404", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.match(body.message, /Route not found/);
  });
});

test("protected routes reject requests without a token", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/me`);
    assert.equal(res.status, 401);
  });
});
