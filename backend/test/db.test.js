import { test } from "node:test";
import assert from "node:assert/strict";
import dns from "node:dns";
import { connectWithDnsFallback, FALLBACK_DNS_SERVERS } from "../config/db.js";

const SRV = "mongodb+srv://u:p@cluster0.example.mongodb.net/db";
const srvError = () => Object.assign(new Error("querySrv ECONNREFUSED _mongodb._tcp.cluster0.example.mongodb.net"), { code: "ECONNREFUSED" });

test("retries an SRV lookup failure through public DNS", async (t) => {
  const original = dns.getServers();
  t.after(() => dns.setServers(original));
  let calls = 0;
  const result = await connectWithDnsFallback(SRV, async () => {
    if (++calls === 1) throw srvError();
    return "connected";
  });
  assert.equal(result, "connected");
  assert.equal(calls, 2);
  assert.deepEqual(dns.getServers(), FALLBACK_DNS_SERVERS);
});

test("other errors are not retried", async () => {
  let calls = 0;
  await assert.rejects(
    connectWithDnsFallback(SRV, async () => { calls++; throw new Error("bad auth : authentication failed"); }),
    /bad auth/,
  );
  assert.equal(calls, 1);
});

test("standard mongodb:// strings are not retried", async () => {
  let calls = 0;
  await assert.rejects(
    connectWithDnsFallback("mongodb://h:27017/db", async () => { calls++; throw srvError(); }),
  );
  assert.equal(calls, 1);
});
