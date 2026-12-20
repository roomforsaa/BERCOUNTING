import * as math from "mathjs";

import test from "node:test";
import assert from "node:assert/strict";

globalThis.math = math;

const { parseEquation, solveSeparable, solveLinear } = await import(
    "../js/core/differential.js"
);

test("parses dy/dx = 2*x into a right-hand side", () => {
    const rhs = parseEquation("dy/dx = 2*x");
    assert.equal(Number(rhs.evaluate({ x: 3, y: 0 })), 6);
});

test("separable equation with an initial condition", () => {
    const rhs = parseEquation("dy/dx = 2*x");
    const result = solveSeparable(rhs, { x: 0, y: 1 });
    assert.match(result.finalTex, /\{ x\}\^\{2\}\+1/);
    assert.ok(result.cards.length >= 4);
});

test("first-order linear equation with an initial condition", () => {
    const rhs = parseEquation("dy/dx = -y");
    const result = solveLinear(rhs, { x: 0, y: 1 });
    assert.match(result.finalTex, /e\s*\}\s*\^\s*\{?\s*x/);
    assert.ok(result.cards.length >= 4);
});
