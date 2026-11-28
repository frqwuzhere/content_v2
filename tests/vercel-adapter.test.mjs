import test from "node:test";
import assert from "node:assert/strict";
import api from "../api/index.mjs";

test("Vercel adapter forwards unsupported method status and response headers", async () => {
  const response = {
    headers: {},
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    send(body) {
      this.body = body;
    },
  };

  await api({ method: "GET", headers: {}, body: {} }, response);

  assert.equal(response.statusCode, 405);
  assert.equal(response.headers["Cache-Control"], "no-store");
  assert.deepEqual(JSON.parse(response.body), { error: "Gunakan POST." });
});
