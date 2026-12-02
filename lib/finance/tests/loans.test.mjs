// Other loans. Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { loanAt, loanSchedule, paymentsBy, payoff } from "../loans.ts";

const car = { balance: "12000.00", rate: "6", monthly: "300.00", start_date: "2026-11-05" };

test("payments start on the 1st after the stand", () => {
  assert.equal(paymentsBy(car, new Date(2026, 10, 30)), 0);
  assert.equal(paymentsBy(car, new Date(2026, 11, 1)), 1);
  assert.equal(paymentsBy(car, new Date(2027, 10, 15)), 12);
});

test("each month: interest added, the payment comes off", () => {
  const [first, second] = loanSchedule(car);
  assert.equal(first.interest, 60); // 12,000 × 6% / 12
  assert.equal(first.repaid, 240);
  assert.equal(first.balance, 11760);
  assert.equal(second.interest, 58.8);
  assert.equal(second.balance, 11518.8);
});

test("the debt goes down by itself over time", () => {
  assert.equal(loanAt(car, new Date(2026, 10, 20)).balance, 12000);
  const year = loanAt(car, new Date(2027, 10, 20));
  assert.equal(year.balance, 9039.45); // 12 × 300 = 3,600, of which 639.45 interest
  assert.equal(Math.round(year.repaid + year.balance), 12000);
});

test("paid off: the last payment is only what's left, then zero", () => {
  const p = payoff(car, new Date(2026, 10, 5));
  assert.ok(p);
  assert.equal(p.months, loanSchedule(car).length);
  const s = loanSchedule(car);
  assert.equal(s[s.length - 1].balance, 0);
  assert.ok(s[s.length - 1].repaid <= 300);
  assert.equal(loanAt(car, new Date(2040, 0, 1)).balance, 0);
});

test("a student loan at 0%: straight down by the payment", () => {
  const study = { balance: "6000.00", rate: "0", monthly: "100.00", start_date: "2026-11-01" };
  assert.equal(payoff(study, new Date(2026, 10, 1)).months, 60);
  assert.equal(payoff(study, new Date(2026, 10, 1)).interestLeft, 0);
});

test("no payment, or one below the interest: never paid off", () => {
  assert.equal(payoff({ ...car, monthly: "0" }, new Date(2026, 10, 5)), null);
  assert.equal(loanAt({ ...car, monthly: "0" }, new Date(2030, 0, 1)).balance, 12000);
  assert.equal(payoff({ ...car, monthly: "50" }, new Date(2026, 10, 5)), null);
  assert.ok(loanAt({ ...car, monthly: "50" }, new Date(2027, 10, 5)).balance > 12000);
});

// Original amount and payments made (Bart, 2 Dec).
test("payments made are worked out from the original amount (annuity, back to the stand)", async () => {
  const { loanSchedule, termsBefore } = await import("../loans.ts");
  // Borrowed 30,000 at 2.5%, 250 a month from Jan 2020: after 36 payments the
  // stand is the schedule's balance — the estimate finds those 36 back.
  const start = { balance: "30000.00", rate: "2.5", monthly: "250.00", start_date: "2019-12-15" };
  const after36 = loanSchedule(start)[35].balance;
  assert.equal(termsBefore({ original: "30000", balance: after36, rate: "2.5", monthly: "250" }), 36);
  // No interest: simply what's gone divided by the payment.
  assert.equal(termsBefore({ original: "12000", balance: "9000", rate: "0", monthly: "100" }), 30);
  // Can't be told: no original, nothing paid off, or no payment.
  assert.equal(termsBefore({ original: null, balance: "9000", rate: "1", monthly: "100" }), null);
  assert.equal(termsBefore({ original: "9000", balance: "9000", rate: "1", monthly: "100" }), null);
  assert.equal(termsBefore({ original: "12000", balance: "9000", rate: "1", monthly: "0" }), null);
});

test("which payment a loan is at: entered or estimated, plus the ones since the stand", async () => {
  const { termsOf, loanSchedule } = await import("../loans.ts");
  const loan = { balance: "1000.00", rate: "0", monthly: "100.00", start_date: "2026-03-10", terms_paid: 20, original: null };
  // Stand in March: payments on 1 Apr, 1 May… — by 15 June three more.
  const at = termsOf(loan, new Date(2026, 5, 15, 12));
  assert.deepEqual(at, { paid: 23, total: 30, estimated: false });
  assert.equal(loanSchedule(loan).length, 10);
  // Not entered: estimated from the original amount.
  const est = termsOf({ ...loan, terms_paid: null, original: "3000.00" }, new Date(2026, 2, 20, 12));
  assert.deepEqual(est, { paid: 20, total: 30, estimated: true });
  // Neither: unknown.
  assert.equal(termsOf({ ...loan, terms_paid: null }, new Date(2026, 5, 15)), null);
  // Paid off: the count stops at the last payment.
  assert.equal(termsOf(loan, new Date(2030, 0, 1)).paid, 30);
  // A payment below the interest: no total.
  assert.equal(termsOf({ ...loan, rate: "20", monthly: "10.00" }, new Date(2026, 5, 15)).total, null);
});
