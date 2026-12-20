import * as math from "mathjs";

import test from "node:test";
import assert from "node:assert/strict";

globalThis.math = math;

const { riemannSum, trapezoidalRule, simpsonRule } = await import(
    "../js/core/integration.js"
);

const square = (x) => x * x;

test("Riemann left endpoint approximates integral of x^2", () => {
    const result = riemannSum(square, 0, 1, 1000);
    assert.ok(Math.abs(result.result - 1 / 3) < 1e-3);
    assert.equal(result.steps.length, 5);
});

test("Trapezoidal rule approximates integral of x^2", () => {
    const result = trapezoidalRule(square, 0, 1, 1000);
    assert.ok(Math.abs(result.result - 1 / 3) < 1e-6);
    assert.equal(result.steps.length, 5);
});

test("Simpson's rule is exact for a quadratic", () => {
    const result = simpsonRule(square, 0, 1, 100);
    assert.ok(Math.abs(result.result - 1 / 3) < 1e-12);
    assert.equal(result.steps.length, 5);
});

test("Simpson's rule rejects an odd number of intervals", () => {
    assert.throws(
        () => simpsonRule(square, 0, 1, 3),
        /even number of subintervals/i,
    );
});
