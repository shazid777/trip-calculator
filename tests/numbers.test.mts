import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_AMOUNT,
  parseAmountInput,
  sanitizeAmountInput,
  sanitizeRateInput,
} from "../src/lib/numbers.ts";

test("sanitizeAmountInput strips invalid characters and extra dots", () => {
  assert.equal(sanitizeAmountInput("1a2b3.4.5"), "123.45");
  assert.equal(sanitizeAmountInput("abc"), "");
  assert.equal(sanitizeAmountInput("."), "0.");
  assert.equal(sanitizeAmountInput(".5"), "0.5");
});

test("sanitizeAmountInput keeps two decimals and avoids leading zeros", () => {
  assert.equal(sanitizeAmountInput("12.3456"), "12.34");
  assert.equal(sanitizeAmountInput("0000123"), "123");
  assert.equal(sanitizeAmountInput("0"), "0");
});

test("sanitizeAmountInput caps the integer length to the database precision", () => {
  assert.equal(sanitizeAmountInput("9999999999.99"), "99999999.99");
  assert.equal(sanitizeAmountInput("123456789"), "12345678");
});

test("parseAmountInput handles empty, negative, invalid, and oversized input", () => {
  assert.equal(parseAmountInput(""), 0);
  assert.equal(parseAmountInput("   "), 0);
  assert.equal(parseAmountInput("-5"), 0);
  assert.equal(parseAmountInput("abc"), 0);
  assert.equal(parseAmountInput("12.5"), 12.5);
  assert.equal(parseAmountInput("999999999999"), MAX_AMOUNT);
});

test("sanitizeRateInput rounds and clamps the rate", () => {
  assert.equal(sanitizeRateInput("8.126"), 8.13);
  assert.equal(sanitizeRateInput("-1"), 0);
  assert.equal(sanitizeRateInput("abc"), 0);
  assert.equal(sanitizeRateInput("999999999999"), MAX_AMOUNT);
});
