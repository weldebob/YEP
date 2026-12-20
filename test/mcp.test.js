import { test } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/mcp.js";

function call(body) {
  return new Promise((resolve) => {
    const res = {
      code: 0, headers: {}, payload: undefined,
      setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.code = c; return this; },
      json(p) { this.payload = p; resolve(this); return this; },
      end() { resolve(this); return this; },
    };
    handler({ method: "POST", body }, res);
  });
}

test("initialize answers with a supported protocol version", async () => {
  const r = await call({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(r.payload.result.protocolVersion, "2025-06-18");
});

test("tools are read-only", async () => {
  const r = await call({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  for (const t of r.payload.result.tools) assert.equal(t.annotations.readOnlyHint, true);
});

test("get_facts filters by topic and never leaks held names", async () => {
  const r = await call({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_facts", arguments: { topic: "Netherlands" } } });
  const text = r.payload.result.content[0].text;
  assert.match(text, /The Hague/);
  assert.doesNotMatch(text, /KLM|Ortec/);
});

test("notifications get 202", async () => {
  const r = await call({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(r.code, 202);
});
