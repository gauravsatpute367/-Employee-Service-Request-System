import test from "node:test";
import assert from "node:assert/strict";
import { commentSchema, createRequestSchema, updateRequestSchema } from "../src/validation.js";

test("request creation rejects short descriptions and unsupported categories", () => {
  assert.equal(createRequestSchema.safeParse({
    title: "Laptop help",
    description: "Not enough",
    category: "Payroll",
    priority: "medium"
  }).success, false);
});

test("request creation trims accepted fields and validates a complete request", () => {
  const result = createRequestSchema.safeParse({
    title: "  Laptop support  ",
    description: "  The laptop will not start after the update.  ",
    category: "IT",
    priority: "high"
  });
  assert.equal(result.success, true);
  assert.equal(result.data.title, "Laptop support");
  assert.equal(result.data.description, "The laptop will not start after the update.");
});

test("empty updates and blank comments are rejected", () => {
  assert.equal(updateRequestSchema.safeParse({}).success, false);
  assert.equal(commentSchema.safeParse({ body: "   " }).success, false);
});
