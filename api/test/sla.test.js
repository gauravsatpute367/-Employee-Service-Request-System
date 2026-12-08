import test from "node:test";
import assert from "node:assert/strict";
import { getSlaDueAt, getSlaState, SLA_HOURS } from "../src/sla.js";

test("priority determines the expected SLA deadline", () => {
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  for (const [priority, hours] of Object.entries(SLA_HOURS)) {
    assert.equal(getSlaDueAt(priority, createdAt).getTime(), createdAt.getTime() + hours * 3600000);
  }
});

test("unknown priority is rejected instead of receiving a default SLA", () => {
  assert.throws(() => getSlaDueAt("critical"), RangeError);
});

test("completed requests are not reported as breached", () => {
  assert.equal(getSlaState("2020-01-01T00:00:00Z", "resolved"), "completed");
  assert.equal(getSlaState("2020-01-01T00:00:00Z", "open"), "breached");
  assert.equal(getSlaState("2030-01-01T00:00:00Z", "in_progress"), "on_track");
});
