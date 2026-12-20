import * as math from "mathjs";

import test from "node:test";
import assert from "node:assert/strict";

globalThis.math = math;

const {
    parseMatrix,
    solveDeterminant,
    solveInverse,
    solveSystem,
    solveMultiply,
} = await import("../js/core/linear-algebra.js");

test("determinant of a 2x2 matrix", () => {
    const A = parseMatrix("2 1\n1 3", "A");
    const result = solveDeterminant(A);
    assert.match(result.finalTex, /5/);
});

test("inverse of a 2x2 matrix", () => {
    const A = parseMatrix("2 1\n1 3", "A");
    const result = solveInverse(A);
    assert.match(result.finalTex, /A\^{-1}/);
    assert.match(result.finalTex, /3/);
});

test("linear system Ax = b", () => {
    const A = parseMatrix("2 1\n1 -1", "A");
    const b = parseMatrix("5\n1", "b");
    const result = solveSystem(A, b);
    assert.match(result.finalTex, /2/);
    assert.match(result.finalTex, /1/);
});

test("matrix multiplication", () => {
    const A = parseMatrix("1 2\n3 4", "A");
    const B = parseMatrix("5 6\n7 8", "B");
    const result = solveMultiply(A, B);
    for (const value of ["19", "22", "43", "50"]) {
        assert.match(result.finalTex, new RegExp(value));
    }
});
