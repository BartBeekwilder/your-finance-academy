// A loan part from the bank's figures — a made-up household's two parts on
// 26 Nov 2026 (4.1% annuity, from Nov 2025): 101 borrowed €162,000, owes
// €158,576.97, pays €811.46; 102 borrowed €238,000, owes €233,530.11, pays
// €1,150.01, ends Oct 2055.
// Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { partFromBank } from "../mortgageInput.ts";
import { summarize } from "../mortgage.ts";

const now = new Date(2026, 10, 26, 12);
const close = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} ≠ ${b}`);
const asPart = (p) => ({ id: "x", name: "x", kind: "annuity", principal: p.principal, rate: 4.1, start: new Date(`${p.start_date}T12:00:00`), termMonths: p.term_months });

test("with the original loan: the real start (Nov 2025) and term", () => {
  const p101 = partFromBank({ kind: "annuity", outstanding: 158576.97, rate: 4.1, monthly: 811.46, original: 162000 }, now);
  assert.equal(p101.start_date, "2025-11-01");
  assert.equal(p101.term_months, 336);
  close(p101.payment, 811.46, 0.01);
  assert.equal(p101.mismatch, false);
  const p102 = partFromBank({ kind: "annuity", outstanding: 233530.11, rate: 4.1, monthly: 1150.01, original: 238000, endDate: "2055-10-01" }, now);
  assert.equal(p102.start_date, "2025-11-01");
  assert.equal(p102.term_months, 360);
  // The schedule lands on the bank's stand today.
  close(summarize(asPart(p102), now).balance, 233530.11, 1);
});

test("without it: an equivalent part from this month, same payment and debt", () => {
  const p = partFromBank({ kind: "annuity", outstanding: 233530.11, rate: 4.1, endDate: "2055-10-01" }, now);
  assert.equal(p.start_date, "2026-11-01");
  close(p.payment, 1150.01, 0.05);
  const s = summarize(asPart(p), now);
  close(s.balance, 233530.11, 0.5);
  close(s.thisMonth.payment, 1150.01, 0.05);
});

test("the payment alone gives the months left", () => {
  const p = partFromBank({ kind: "annuity", outstanding: 158576.97, rate: 4.1, monthly: 811.46 }, now);
  close(p.payment, 811.46, 0.6);
});

test("a payment that doesn't fit the end date is flagged", () => {
  const p = partFromBank({ kind: "annuity", outstanding: 233530.11, rate: 4.1, monthly: 1500, endDate: "2055-10-01" }, now);
  assert.equal(p.mismatch, true);
});

test("not enough to go on: null", () => {
  assert.equal(partFromBank({ kind: "annuity", outstanding: 1000, rate: 3, monthly: 2 }, now), null);
});

test("easy: gross payment as is; net adds the estimated refund back", async () => {
  const { easyMortgage } = await import("../mortgageInput.ts");
  const g = easyMortgage({ owed: 392107.08, monthly: 1961.47, net: false, dutch: true, woz: 450000, rate: 4.1 }, now);
  close(g.part.payment, 1961.47, 15); // whole months: a few euros off
  assert.equal(g.refund, 0);
  const n = easyMortgage({ owed: 392107.08, monthly: 1450, net: true, dutch: true, woz: 450000, rate: 4.1 }, now);
  assert.ok(n.refund > 250 && n.refund < 700);
  close(n.gross, 1450 + n.refund);
});

test("a small debt left that one payment clears is a part, not 'doesn't cover the interest'", async () => {
  const { easyMortgage } = await import("../mortgageInput.ts");
  const e = easyMortgage({ owed: 800, monthly: 1000, net: false, dutch: true, woz: 300000 }, now);
  assert.ok(e, "easy mortgage for a nearly paid-off loan");
  assert.ok(e.part.term_months >= 2);
  const p = partFromBank({ kind: "annuity", outstanding: 2500, rate: 3.8, monthly: 1000 }, now);
  assert.ok(p && p.term_months <= 5);
});
