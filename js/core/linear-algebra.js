import { math } from "./math.js";


    const MAX_SIZE = 6;

    /* ---------- HELPERS ---------- */
    const F = v => math.fraction(v);
    const isZero = f => f.n === 0;
    const copy = M => M.map(r => r.slice());

    // Pecahan -> LaTeX
    function ft(v) {
        const f = math.fraction(v);
        const neg = f.s < 0 && f.n !== 0;
        const body = f.d === 1 ? `${f.n}` : `\\frac{${f.n}}{${f.d}}`;
        return (neg ? "-" : "") + body;
    }

    // Matriks -> LaTeX (split = jumlah kolom kiri untuk matriks augmented)
    function texM(M, split) {
        const cols = M[0].length;
        const body = M.map(r =>
            r.map(v => (typeof v === "string" ? v : ft(v))).join(" & ")
        ).join(" \\\\ ");
        if (split == null) return `\\begin{bmatrix}${body}\\end{bmatrix}`;
        return `\\left[\\begin{array}{${"c".repeat(split)}|${"c".repeat(cols - split)}}${body}\\end{array}\\right]`;
    }

    const eq   = t => `\\[${t}\\]`;
    const note = t => `<p>${t}</p>`;
    const card = (title, body) =>
        `<div class="step-card"><h4>${title}</h4>${body}</div>`;

    const stepCard = (k, op, M, split) =>
        card(`Step ${k}`, eq(op) + eq(texM(M, split)));

    // R_i <- R_i - m R_r
    function opSub(i, r, m) {
        const neg = m.s < 0;
        const a = math.abs(m);
        const c = a.equals(1) ? "" : ft(a);
        return `R_{${i + 1}} \\leftarrow R_{${i + 1}} ${neg ? "+" : "-"} ${c}R_{${r + 1}}`;
    }

    // Kombinasi linear: r + sum(c * nama)
    function linComb(r, terms) {
        let s = isZero(r) ? "" : ft(r);
        for (const t of terms) {
            if (isZero(t.c)) continue;
            const neg = t.c.s < 0;
            const a = math.abs(t.c);
            const body = `${a.equals(1) ? "" : ft(a)}${t.name}`;
            s += s === "" ? (neg ? "-" : "") + body : (neg ? " - " : " + ") + body;
        }
        return s || "0";
    }

    /* ---------- PARSING ---------- */
    function parseMatrix(text, name) {
        const rows = text.trim().split(/\n|;/).map(r => r.trim()).filter(Boolean);
        if (rows.length === 0) throw new Error(`Please enter ${name}.`);

        const M = rows.map(r =>
            r.split(/[\s,]+/).filter(Boolean).map(tok => {
                try { return math.fraction(tok); }
                catch (e) { throw new Error(`"${tok}" in ${name} is not a valid number.`); }
            })
        );

        const w = M[0].length;
        if (M.some(r => r.length !== w)) {
            throw new Error(`Every row of ${name} must have the same number of entries.`);
        }
        if (M.length > MAX_SIZE || w > MAX_SIZE) {
            throw new Error(`${name} may be at most ${MAX_SIZE} × ${MAX_SIZE}.`);
        }
        return M;
    }

    /* ---------- GAUSS-JORDAN ----------
       Mereduksi M menjadi RREF. 'limit' = jumlah kolom koefisien
       (kolom augmented tidak dipakai sebagai pivot). */
    function rref(A, limit, split, log) {
        const M = copy(A);
        const rows = M.length;
        const pivots = [];
        let r = 0;
        let k = 0;

        const record = op => log.push(stepCard(++k, op, M, split));

        for (let c = 0; c < limit && r < rows; c++) {

            let p = -1;
            for (let i = r; i < rows; i++) {
                if (!isZero(M[i][c])) { p = i; break; }
            }
            if (p < 0) continue;

            if (p !== r) {
                [M[p], M[r]] = [M[r], M[p]];
                record(`R_{${r + 1}} \\leftrightarrow R_{${p + 1}}`);
            }

            const piv = M[r][c];
            if (!piv.equals(1)) {
                M[r] = M[r].map(v => math.divide(v, piv));
                record(`R_{${r + 1}} \\leftarrow \\left(${ft(math.divide(F(1), piv))}\\right)R_{${r + 1}}`);
            }

            for (let i = 0; i < rows; i++) {
                if (i === r || isZero(M[i][c])) continue;
                const m = M[i][c];
                M[i] = M[i].map((v, j) => math.subtract(v, math.multiply(m, M[r][j])));
                record(opSub(i, r, m));
            }

            pivots.push(c);
            r++;
        }
        return { M, pivots };
    }

    /* ==========================================================
       1. DETERMINANT
       ========================================================== */
    function solveDeterminant(A) {
        const n = A.length;
        if (n !== A[0].length) throw new Error("The determinant needs a square matrix.");

        const cards = [card("Matrix", eq(`A = ${texM(A)}`))];

        if (n === 1) {
            return { cards, finalTex: `\\det A = ${ft(A[0][0])}` };
        }

        if (n === 2) {
            const [a, b] = A[0];
            const [c, d] = A[1];
            const det = math.subtract(math.multiply(a, d), math.multiply(b, c));
            cards.push(card("2 × 2 Formula",
                eq("\\det A = ad - bc") +
                eq(`\\det A = (${ft(a)})(${ft(d)}) - (${ft(b)})(${ft(c)}) = ${ft(det)}`)));
            return { cards, finalTex: `\\det A = ${ft(det)}` };
        }

        cards.push(card("Strategy", note(
            "Reduce A to an upper triangular matrix. Swapping two rows flips the sign " +
            "of the determinant, while adding a multiple of one row to another does not " +
            "change it. The determinant is then the product of the diagonal entries.")));

        const M = copy(A);
        let swaps = 0;
        let k = 0;

        for (let c = 0; c < n; c++) {

            let p = -1;
            for (let i = c; i < n; i++) {
                if (!isZero(M[i][c])) { p = i; break; }
            }
            if (p < 0) {
                cards.push(card("Zero Column", note(
                    `Column ${c + 1} has no nonzero entry on or below the diagonal, so the determinant is 0.`)));
                return { cards, finalTex: "\\det A = 0" };
            }

            if (p !== c) {
                [M[p], M[c]] = [M[c], M[p]];
                swaps++;
                cards.push(stepCard(++k, `R_{${c + 1}} \\leftrightarrow R_{${p + 1}}`, M));
            }

            for (let i = c + 1; i < n; i++) {
                if (isZero(M[i][c])) continue;
                const m = math.divide(M[i][c], M[c][c]);
                M[i] = M[i].map((v, j) => math.subtract(v, math.multiply(m, M[c][j])));
                cards.push(stepCard(++k, opSub(i, c, m), M));
            }
        }

        let det = F(swaps % 2 === 0 ? 1 : -1);
        for (let i = 0; i < n; i++) det = math.multiply(det, M[i][i]);

        const diag = M.map((r, i) => `\\left(${ft(r[i])}\\right)`).join(" \\cdot ");
        cards.push(card("Multiply the Diagonal",
            eq(`\\det A = (-1)^{${swaps}} \\cdot ${diag} = ${ft(det)}`)));

        return { cards, finalTex: `\\det A = ${ft(det)}` };
    }

    /* ==========================================================
       2. INVERSE
       ========================================================== */
    function solveInverse(A) {
        const n = A.length;
        if (n !== A[0].length) throw new Error("Only square matrices have an inverse.");

        const aug = A.map((r, i) =>
            r.concat(Array.from({ length: n }, (_, j) => F(i === j ? 1 : 0))));

        const cards = [
            card("Augmented Matrix", note("Write A next to the identity matrix:") +
                eq(`[\\,A \\mid I\\,] = ${texM(aug, n)}`)),
        ];

        const { M, pivots } = rref(aug, n, n, cards);

        if (pivots.length < n) {
            cards.push(card("Not Invertible", note(
                "The left block cannot be reduced to the identity matrix (a row of zeros appears), " +
                "so det(A) = 0 and A has no inverse.")));
            return { cards, finalTex: "\\text{A is singular: } A^{-1} \\text{ does not exist}" };
        }

        const inv = M.map(r => r.slice(n));
        cards.push(card("Read the Inverse",
            note("The left block is now the identity matrix, so the right block is A⁻¹:") +
            eq(`[\\,I \\mid A^{-1}\\,] = ${texM(M, n)}`)));

        return { cards, finalTex: `A^{-1} = ${texM(inv)}` };
    }

    /* ==========================================================
       3. LINEAR SYSTEM  Ax = b
       ========================================================== */
    function solveSystem(A, B) {
        const m = A.length;
        const n = A[0].length;

        if (B.some(r => r.length !== 1)) {
            throw new Error("b must have exactly one value per line.");
        }
        if (B.length !== m) {
            throw new Error(`b needs ${m} values, one for each row of A.`);
        }

        const aug = A.map((r, i) => r.concat([B[i][0]]));

        const cards = [
            card("Augmented Matrix", note("Combine the coefficients and the constants:") +
                eq(`[\\,A \\mid b\\,] = ${texM(aug, n)}`)),
        ];

        const { M, pivots } = rref(aug, n, n, cards);

        // Baris [0 0 ... 0 | c] dengan c != 0  ->  tidak ada solusi
        for (let i = 0; i < m; i++) {
            const allZero = M[i].slice(0, n).every(isZero);
            if (allZero && !isZero(M[i][n])) {
                cards.push(card("No Solution", note(
                    `Row ${i + 1} reads 0 = ${ft(M[i][n])}, which is impossible. The system is inconsistent.`)));
                return { cards, finalTex: "\\text{No solution (the system is inconsistent)}" };
            }
        }

        // Solusi tunggal
        if (pivots.length === n) {
            const x = pivots.map((_, i) => [M[i][n]]);
            cards.push(card("Unique Solution",
                note("Every variable has a pivot, so the solution is unique:") +
                eq(x.map((v, i) => `x_{${i + 1}} = ${ft(v[0])}`).join(" \\qquad "))));
            return { cards, finalTex: `\\mathbf{x} = ${texM(x)}` };
        }

        // Solusi tak hingga
        const free = [];
        for (let j = 0; j < n; j++) if (!pivots.includes(j)) free.push(j);

        const lines = [];
        for (let j = 0; j < n; j++) {
            const row = pivots.indexOf(j);
            if (row < 0) {
                lines.push(`x_{${j + 1}} &= x_{${j + 1}} \\ \\text{(free)}`);
            } else {
                const terms = free.map(f => ({
                    c: math.unaryMinus(M[row][f]),
                    name: `x_{${f + 1}}`,
                }));
                lines.push(`x_{${j + 1}} &= ${linComb(M[row][n], terms)}`);
            }
        }

        const freeNames = free.map(f => `x_{${f + 1}}`).join(", ");
        cards.push(card("Infinitely Many Solutions", note(
            `There are ${free.length} free variable(s): \\(${freeNames}\\). ` +
            `Express the pivot variables in terms of them:`) +
            eq(`\\begin{aligned}${lines.join(" \\\\ ")}\\end{aligned}`)));

        return { cards, finalTex: `\\begin{aligned}${lines.join(" \\\\ ")}\\end{aligned}` };
    }

    /* ==========================================================
       4. MULTIPLICATION  A x B
       ========================================================== */
    function solveMultiply(A, B) {
        const m = A.length, n = A[0].length, p = B[0].length;

        if (n !== B.length) {
            throw new Error(
                `Sizes do not match: A is ${m}×${n} and B is ${B.length}×${p}. ` +
                `The number of columns of A must equal the number of rows of B.`);
        }

        const cards = [
            card("Matrices", eq(`A = ${texM(A)} \\qquad B = ${texM(B)}`) +
                note(`A is ${m} × ${n} and B is ${n} × ${p}, so AB is ${m} × ${p}.`)),
            card("Formula",
                eq("(AB)_{ij} = \\sum_{k} a_{ik}\\,b_{kj}")),
        ];

        const expr = [];
        const result = [];

        for (let i = 0; i < m; i++) {
            const exprRow = [];
            const resRow = [];
            for (let j = 0; j < p; j++) {
                let sum = F(0);
                const parts = [];
                for (let k = 0; k < n; k++) {
                    sum = math.add(sum, math.multiply(A[i][k], B[k][j]));
                    parts.push(`(${ft(A[i][k])})(${ft(B[k][j])})`);
                }
                exprRow.push(parts.join(" + "));
                resRow.push(sum);
            }
            expr.push(exprRow);
            result.push(resRow);
        }

        cards.push(card("Compute Each Entry", eq(`AB = ${texM(expr)}`)));
        cards.push(card("Simplify", eq(`AB = ${texM(result)}`)));

        return { cards, finalTex: `AB = ${texM(result)}` };
    }

    /* ==========================================================
       INISIALISASI HALAMAN
       ========================================================== */
    const CONFIG = {
        determinant: {
            aLabel: "Matrix A", aPh: "2 1 3\n0 -1 4\n1 2 5", b: null,
        },
        inverse: {
            aLabel: "Matrix A", aPh: "2 1\n5 3", b: null,
        },
        system: {
            aLabel: "Coefficient matrix A", aPh: "2 1 -1\n-3 -1 2\n-2 1 2",
            b: { label: "Constants vector b (one value per line)", ph: "8\n-11\n-3" },
        },
        multiply: {
            aLabel: "Matrix A", aPh: "1 2\n3 4",
            b: { label: "Matrix B", ph: "5 6\n7 8" },
        },
    };

export { CONFIG, card, eq, note, parseMatrix, solveDeterminant, solveInverse, solveSystem, solveMultiply };
