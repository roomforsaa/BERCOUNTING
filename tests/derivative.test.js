import * as math from "mathjs";

import test from "node:test";
import assert from "node:assert/strict";

globalThis.math = math;

const { quotientStepCard } = await import("../js/core/derivative.js");

test("quotient-rule step advances numerator and denominator power", () => {
    const num = math.parse("x^2 + 1");
    const den = math.parse("x");
    const denDerivative = math.derivative(den, "x");

    const step = quotientStepCard(1, num, den, 1, denDerivative);

    assert.equal(step.k, 2);
    assert.match(step.latex, /\\frac/);
    assert.match(step.html, /Quotient Rule/);
    assert.ok(Number.isFinite(step.num.evaluate({ x: 2 })));
});
