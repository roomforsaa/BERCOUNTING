import { math, unwrap } from "./math.js";


    /* ---------- HELPERS ---------- */
    const S = s => math.parse(s);

    function clean(node) {
        try { return math.simplify(node); } catch (e) { return node; }
    }

    function dependsOn(node, v) {
        let found = false;
        node.traverse((n, path, parent) => {
            if (n.isSymbolNode && n.name === v &&
                !(parent && parent.isFunctionNode && parent.fn === n)) found = true;
        });
        return found;
    }

    function substitute(node, name, value) {
        return node.transform(n =>
            (n.isSymbolNode && n.name === name) ? new math.ConstantNode(value) : n
        );
    }

    // e^u  ->  exp(u)  (supaya integrator hanya mengenal satu bentuk)
    function normalize(node) {
        return node.transform(n => {
            if (n.isOperatorNode && n.fn === "pow" &&
                unwrap(n.args[0]).isSymbolNode && unwrap(n.args[0]).name === "e") {
                return new math.FunctionNode("exp", [n.args[1]]);
            }
            return n;
        });
    }

    function checkSymbols(node) {
        node.traverse((n, path, parent) => {
            if (n.isSymbolNode && !(parent && parent.isFunctionNode && parent.fn === n)) {
                if (!["x", "y", "yp", "e", "pi"].includes(n.name)) {
                    throw new Error(`Unknown symbol "${n.name}". Use only x and y.`);
                }
            }
        });
    }

    const fmt  = v => String(parseFloat(Number(v).toPrecision(10)));
    const wrap = v => `(${fmt(v)})`;
    const signed = v => (v < 0 ? `- ${fmt(-v)}` : `+ ${fmt(v)}`);

    /* ---------- LaTeX & HTML ---------- */
    function tex(node) {
        return node.transform(n =>
            (n.isFunctionNode && n.fn.name === "exp")
                ? new math.OperatorNode("^", "pow", [new math.SymbolNode("e"), n.args[0]])
                : n
        ).toTex({ parenthesis: "auto" });
    }

    function texW(node) {
        const u = unwrap(node);
        const t = tex(node);
        return (u.isOperatorNode && (u.fn === "add" || u.fn === "subtract"))
            ? `\\left(${t}\\right)` : t;
    }

    const eq   = t => `\\[${t}\\]`;
    const note = t => `<p>${t}</p>`;
    const card = (title, body) =>
        `<div class="step-card"><h4>${title}</h4>${body}</div>`;

    function icCard(ic, C) {
        if (!isFinite(C)) {
            throw new Error("The initial condition is outside the domain of the solution.");
        }
        return card("Apply the Initial Condition",
            note(`Substitute x = ${fmt(ic.x)} and y = ${fmt(ic.y)} into the solution and solve for C:`) +
            eq(`C = ${fmt(C)}`));
    }

    /* ==========================================================
       MINI SYMBOLIC INTEGRATOR  (math.js tidak punya integral)
       ========================================================== */
    function linearCoef(node, v) {
        try {
            const d = math.simplify(math.derivative(node, v));
            return dependsOn(d, v) ? null : d;
        } catch (e) { return null; }
    }

    function isPoly(n, v) {
        let d = n;
        for (let i = 0; i < 8; i++) {
            if (!dependsOn(d, v)) return true;
            d = math.simplify(math.derivative(d, v));
        }
        return false;
    }

    function polyCoeffs(node, v) {
        try {
            const d1 = math.derivative(node, v);
            const d2 = math.derivative(d1, v);
            const d3 = math.derivative(d2, v);
            if (dependsOn(d3, v) || Math.abs(Number(d3.evaluate())) > 1e-12) return null;
            const c = [node, d1, d2].map(n => Number(n.evaluate({ [v]: 0 })));
            c[2] = c[2] / 2;
            return c.every(isFinite) ? c : null;
        } catch (e) { return null; }
    }

    function tryParts(A, B, v) {
        const b = unwrap(B);
        const okFn = b.isFunctionNode &&
            ["exp", "sin", "cos", "sinh", "cosh"].includes(b.fn.name) &&
            linearCoef(b.args[0], v);
        if (!okFn || !dependsOn(A, v) || !isPoly(A, v)) return null;

        const F = integ(b, v);
        if (!F) return null;
        const dA = math.simplify(math.derivative(A, v));
        const rest = integ(S(`(${dA})*(${F})`), v);
        if (!rest) return null;
        return S(`(${A})*(${F})-(${rest})`);
    }

    function integrate(node, v) { return integ(normalize(node), v); }

    function integ(node, v, expanded) {
        const r = integBase(node, v);
        if (r) return r;
        if (!expanded) {
            try {
                const ex = unwrap(math.rationalize(node));
                if (ex.toString() !== unwrap(node).toString()) return integ(ex, v, true);
            } catch (e) { /* tidak bisa dijabarkan */ }
        }
        return null;
    }

    function integBase(node, v) {
        node = unwrap(node);
        if (!dependsOn(node, v)) return S(`(${node})*${v}`);
        if (node.isSymbolNode) return S(`${v}^2/2`);

        if (node.isFunctionNode) {
            const name = node.fn.name;
            const arg = node.args[0];
            const k = linearCoef(arg, v);
            if (!k) return null;
            switch (name) {
                case "exp":  return S(`exp(${arg})/(${k})`);
                case "sin":  return S(`-cos(${arg})/(${k})`);
                case "cos":  return S(`sin(${arg})/(${k})`);
                case "tan":  return S(`-log(abs(cos(${arg})))/(${k})`);
                case "sinh": return S(`cosh(${arg})/(${k})`);
                case "cosh": return S(`sinh(${arg})/(${k})`);
                case "sqrt": return S(`2/3*(${arg})^(3/2)/(${k})`);
                case "log":  return S(`((${arg})*log(${arg})-(${arg}))/(${k})`);
                default:     return null;
            }
        }

        if (!node.isOperatorNode) return null;
        const [a, b] = node.args;

        switch (node.fn) {

            case "unaryMinus": {
                const r = integ(a, v);
                return r && S(`-(${r})`);
            }

            case "add": case "subtract": {
                const ra = integ(a, v), rb = integ(b, v);
                if (!ra || !rb) return null;
                return S(`(${ra})${node.fn === "add" ? "+" : "-"}(${rb})`);
            }

            case "multiply": {
                if (!dependsOn(a, v)) { const r = integ(b, v); return r && S(`(${a})*(${r})`); }
                if (!dependsOn(b, v)) { const r = integ(a, v); return r && S(`(${b})*(${r})`); }
                return tryParts(a, b, v) || tryParts(b, a, v);
            }

            case "divide": {
                if (!dependsOn(b, v)) { const r = integ(a, v); return r && S(`(${r})/(${b})`); }
                const den = unwrap(b);

                if (!dependsOn(a, v)) {
                    const k = linearCoef(den, v);
                    if (k) return S(`(${a})/(${k})*log(abs(${den}))`);

                    if (den.isOperatorNode && den.fn === "pow" && !dependsOn(den.args[1], v)) {
                        return integ(S(`(${a})*(${den.args[0]})^(-(${den.args[1]}))`), v);
                    }
                    if (den.isFunctionNode && den.fn.name === "exp") {
                        return integ(S(`(${a})*exp(-(${den.args[0]}))`), v);
                    }
                    const c = polyCoeffs(den, v);
                    if (c && Math.abs(c[1]) < 1e-12 && c[0] > 0 && c[2] > 0) {
                        return S(`(${a})/sqrt(${fmt(c[0] * c[2])})*atan(sqrt(${fmt(c[2] / c[0])})*${v})`);
                    }
                }

                // bentuk f'/f
                try {
                    const dd = math.derivative(den, v);
                    const ratio = clean(S(`(${a})/(${dd})`));
                    if (!dependsOn(ratio, v)) return S(`(${ratio})*log(abs(${den}))`);
                } catch (e) { /* lanjut */ }
                return null;
            }

            case "pow": {
                if (!dependsOn(b, v)) {
                    let n;
                    try { n = Number(b.evaluate()); } catch (e) { return null; }
                    if (!isFinite(n)) return null;
                    const base = unwrap(a);
                    const k = (base.isSymbolNode && base.name === v) ? S("1") : linearCoef(base, v);
                    if (!k) return null;
                    if (Math.abs(n + 1) < 1e-12) return S(`log(abs(${base}))/(${k})`);
                    return S(`(${base})^((${b})+1)/(((${b})+1)*(${k}))`);
                }
                if (!dependsOn(a, v)) {
                    const k = linearCoef(b, v);
                    if (k) return S(`(${a})^(${b})/((${k})*log(${a}))`);
                }
                return null;
            }
        }
        return null;
    }

    /* ==========================================================
       PARSE PERSAMAAN  ->  dy/dx = rhs(x, y)
       ========================================================== */
    function parseEquation(text) {
        const s = text.replace(/\s+/g, "")
                      .replace(/dy\/dx/gi, "(yp)")
                      .replace(/y['′’]/g, "(yp)");
        const sides = s.split("=");
        if (sides.length !== 2 || !sides[0] || !sides[1]) {
            throw new Error('Enter an equation with exactly one "=" sign, e.g. dy/dx = 2*x.');
        }

        const F = S(`(${sides[0]})-(${sides[1]})`);
        checkSymbols(F);
        if (!dependsOn(F, "yp")) throw new Error("The equation must contain dy/dx (or y').");

        const A = clean(math.derivative(F, "yp"));
        if (dependsOn(A, "yp")) {
            throw new Error("Only first-order equations that are linear in dy/dx are supported.");
        }
        const F0 = substitute(F, "yp", 0);
        return clean(S(`-(${F0})/(${A})`));
    }

    /* ==========================================================
       METODE 1 : SEPARABLE
       ========================================================== */
    function splitXY(node) {
        node = unwrap(node);
        const dx = dependsOn(node, "x"), dy = dependsOn(node, "y");
        if (!dy) return { g: node, h: S("1") };
        if (!dx) return { g: S("1"), h: node };

        if (node.isFunctionNode && node.fn.name === "exp") {
            const arg = unwrap(node.args[0]);
            if (arg.isOperatorNode && (arg.fn === "add" || arg.fn === "subtract")) {
                const p = splitXY(S(`exp(${arg.args[0]})`));
                const q = splitXY(S(arg.fn === "add" ? `exp(${arg.args[1]})` : `exp(-(${arg.args[1]}))`));
                return p && q && { g: S(`(${p.g})*(${q.g})`), h: S(`(${p.h})*(${q.h})`) };
            }
        }

        if (node.isOperatorNode) {
            const [a, b] = node.args;
            switch (node.fn) {
                case "unaryMinus": {
                    const p = splitXY(a);
                    return p && { g: S(`-(${p.g})`), h: p.h };
                }
                case "multiply": {
                    const p = splitXY(a), q = splitXY(b);
                    return p && q && { g: S(`(${p.g})*(${q.g})`), h: S(`(${p.h})*(${q.h})`) };
                }
                case "divide": {
                    const p = splitXY(a), q = splitXY(b);
                    return p && q && { g: S(`(${p.g})/(${q.g})`), h: S(`(${p.h})/(${q.h})`) };
                }
                case "pow":
                    if (!dependsOn(b, "x") && !dependsOn(b, "y")) {
                        const p = splitXY(a);
                        return p && { g: S(`(${p.g})^(${b})`), h: S(`(${p.h})^(${b})`) };
                    }
            }
        }
        return null;
    }

    function linearInfo(h) {
        const d = linearCoef(h, "y");
        if (!d || dependsOn(d, "x")) return null;
        try {
            const a = Number(d.evaluate());
            const b = Number(substitute(h, "y", 0).evaluate());
            if (isFinite(a) && isFinite(b) && a !== 0) return { a, b };
        } catch (e) { /* bukan linear numerik */ }
        return null;
    }

    function powerInfo(h) {
        const u = unwrap(h);
        if (u.isOperatorNode && u.fn === "pow" &&
            unwrap(u.args[0]).isSymbolNode && unwrap(u.args[0]).name === "y" &&
            !dependsOn(u.args[1], "y") && !dependsOn(u.args[1], "x")) {
            const n = Number(u.args[1].evaluate());
            if (isFinite(n) && Math.abs(n - 1) > 1e-12) return { n };
        }
        return null;
    }

    function solveSeparable(rhs, ic) {
        const cards = [];
        const parts = splitXY(normalize(rhs));
        if (!parts) {
            throw new Error("This equation is not separable: dy/dx cannot be written as g(x)·h(y).");
        }
        const g = clean(parts.g);
        const h = clean(parts.h);
        if (dependsOn(g, "y") || dependsOn(h, "x")) throw new Error("This equation is not separable.");

        const hIsOne = h.toString() === "1";
        const constH = !dependsOn(h, "y");

        // Langkah 1 : pisahkan variabel
        cards.push(card("Separate the Variables",
            note("Write the right-hand side as a product of a function of x and a function of y:") +
            eq("\\frac{dy}{dx} = g(x)\\,h(y)") +
            eq(`g(x) = ${tex(g)} \\qquad h(y) = ${tex(h)}`) +
            note("Move all y terms to the left and all x terms to the right:") +
            eq(hIsOne ? `dy = ${tex(g)}\\,dx`
                      : `\\frac{1}{${tex(h)}}\\,dy = ${tex(g)}\\,dx`) +
            (constH ? "" : note("Note: dividing by h(y) assumes h(y) ≠ 0. Any constant y with h(y) = 0 is also a solution."))
        ));

        // Langkah 2 : integralkan
        const R = integrate(g, "x");
        const L = constH ? clean(S(`y/(${h})`)) : integrate(S(`1/(${h})`), "y");
        if (!R || !L) throw new Error("Sorry, this integral is not supported by the solver yet.");
        const Rc = clean(R), Lc = clean(L);

        cards.push(card("Integrate Both Sides",
            eq(hIsOne ? `\\int dy = \\int ${tex(g)}\\,dx`
                      : `\\int \\frac{1}{${tex(h)}}\\,dy = \\int ${tex(g)}\\,dx`) +
            eq(`${tex(Lc)} = ${tex(Rc)} + C`)
        ));

        // Langkah 3 : selesaikan untuk y
        const lin = constH ? null : linearInfo(h);
        const pw  = (constH || lin) ? null : powerInfo(h);
        let finalTex;

        if (constH) {
            const hv = Number(h.evaluate());
            const general = tex(clean(S(`(${h})*((${Rc})+C)`)));
            cards.push(card("Solve for y", eq(`y = ${general}`)));
            finalTex = `y = ${general}`;
            if (ic) {
                const C = ic.y / hv - Number(Rc.evaluate({ x: ic.x }));
                cards.push(icCard(ic, C));
                finalTex = `y = ${tex(clean(S(`(${h})*((${Rc})+${wrap(C)})`)))}`;
            }

        } else if (lin) {
            const { a, b } = lin;
            const ex = clean(S(`exp((${fmt(a)})*(${Rc}))`));
            const general = tex(clean(S(`(K*exp((${fmt(a)})*(${Rc}))-(${fmt(b)}))/(${fmt(a)})`)));
            cards.push(card("Solve for y",
                note("Since h(y) is linear in y, exponentiate both sides and absorb the constant into K (K = ±e<sup>aC</sup>):") +
                eq(`${tex(h)} = K\\,${tex(ex)}`) +
                eq(`y = ${general}`)));
            finalTex = `y = ${general}`;
            if (ic) {
                const K = (a * ic.y + b) * Math.exp(-a * Number(Rc.evaluate({ x: ic.x })));
                cards.push(card("Apply the Initial Condition",
                    note(`Substitute x = ${fmt(ic.x)} and y = ${fmt(ic.y)} and solve for K:`) +
                    eq(`K = ${fmt(K)}`)));
                if (!isFinite(K)) throw new Error("The initial condition is outside the domain of the solution.");
                finalTex = `y = ${tex(clean(S(`(${wrap(K)}*exp((${fmt(a)})*(${Rc}))-(${fmt(b)}))/(${fmt(a)})`)))}`;
            }

        } else if (pw) {
            const m = 1 - pw.n;
            const general = tex(clean(S(`((${fmt(m)})*((${Rc})+C))^(1/(${fmt(m)}))`)));
            cards.push(card("Solve for y", eq(`y = ${general}`)));
            finalTex = `y = ${general}`;
            if (ic) {
                const C = Math.pow(ic.y, m) / m - Number(Rc.evaluate({ x: ic.x }));
                cards.push(icCard(ic, C));
                finalTex = `y = ${tex(clean(S(`((${fmt(m)})*((${Rc})+${wrap(C)}))^(1/(${fmt(m)}))`)))}`;
            }

        } else {
            cards.push(card("Implicit Solution",
                note("y cannot be isolated in a simple closed form, so the solution is left in implicit form.")));
            finalTex = `${tex(Lc)} = ${tex(Rc)} + C`;
            if (ic) {
                const C = Number(Lc.evaluate({ y: ic.y })) - Number(Rc.evaluate({ x: ic.x }));
                cards.push(icCard(ic, C));
                finalTex = `${tex(Lc)} = ${tex(Rc)} ${signed(C)}`;
            }
        }

        return { cards, finalTex };
    }

    /* ==========================================================
       METODE 2 : FIRST-ORDER LINEAR   y' + P(x) y = Q(x)
       ========================================================== */
    function expOf(I) {
        const t = unwrap(I.transform(n => (n.isFunctionNode && n.fn.name === "abs") ? n.args[0] : n));
        const isLog = n => { n = unwrap(n); return n.isFunctionNode && n.fn.name === "log"; };

        if (isLog(t)) return unwrap(t).args[0];
        if (t.isOperatorNode && t.fn === "multiply") {
            const [a, b] = t.args;
            if (isLog(b) && !dependsOn(a, "x")) return clean(S(`(${unwrap(b).args[0]})^(${a})`));
            if (isLog(a) && !dependsOn(b, "x")) return clean(S(`(${unwrap(a).args[0]})^(${b})`));
        }
        return clean(S(`exp(${t})`));
    }

    function solveLinear(rhs, ic) {
        const cards = [];

        const dY = clean(math.derivative(rhs, "y"));
        if (dependsOn(dY, "y")) throw new Error("This equation is not linear in y.");
        const P = clean(S(`-(${dY})`));
        const Q = clean(substitute(rhs, "y", 0));

        // Langkah 1 : bentuk standar
        cards.push(card("Standard Form",
            note("Write the equation as") +
            eq("\\frac{dy}{dx} + P(x)\\,y = Q(x)") +
            eq(`P(x) = ${tex(P)} \\qquad Q(x) = ${tex(Q)}`)));

        // Langkah 2 : faktor integrasi
        const I0 = integrate(P, "x");
        if (!I0) throw new Error("Sorry, ∫P(x)dx is not supported by the solver yet.");
        const I  = clean(I0);
        const mu = expOf(I);
        cards.push(card("Integrating Factor",
            eq("\\mu(x) = e^{\\int P(x)\\,dx}") +
            eq(`\\int P(x)\\,dx = ${tex(I)}`) +
            eq(`\\mu(x) = ${tex(mu)}`) +
            (I.toString().includes("abs") ? note("(Taking the argument of the logarithm as positive.)") : "")));

        // Langkah 3 : kalikan
        const prod = clean(S(`(${mu})*(${Q})`));
        cards.push(card("Multiply Both Sides by μ(x)",
            note("The left side becomes the derivative of a product:") +
            eq("\\frac{d}{dx}\\left[\\mu(x)\\,y\\right] = \\mu(x)\\,Q(x)") +
            eq(`\\frac{d}{dx}\\left[${texW(mu)}\\,y\\right] = ${tex(prod)}`)));

        // Langkah 4 : integralkan
        const J0 = integrate(prod, "x");
        if (!J0) throw new Error("Sorry, ∫μ(x)Q(x)dx is not supported by the solver yet.");
        const J = clean(J0);
        cards.push(card("Integrate Both Sides",
            eq(`${texW(mu)}\\,y = \\int ${tex(prod)}\\,dx`) +
            eq(`${texW(mu)}\\,y = ${tex(J)} + C`)));

        // Langkah 5 : selesaikan untuk y
        cards.push(card("Solve for y",
            eq(`y = \\frac{${tex(J)} + C}{${tex(mu)}}`)));

        let finalTex = `y = \\frac{${tex(J)} + C}{${tex(mu)}}`;

        if (ic) {
            const muX = Number(mu.evaluate({ x: ic.x }));
            const JX  = Number(J.evaluate({ x: ic.x }));
            const C   = muX * ic.y - JX;
            if (!isFinite(C)) throw new Error("The initial condition is outside the domain of the solution.");
            cards.push(card("Apply the Initial Condition",
                note(`Substitute x = ${fmt(ic.x)} and y = ${fmt(ic.y)}:`) +
                eq(`C = \\mu(${fmt(ic.x)})\\cdot ${fmt(ic.y)} - \\left(${tex(J)}\\right)\\Big|_{x=${fmt(ic.x)}} = ${fmt(C)}`)));
            finalTex = Math.abs(C) < 1e-12
                ? `y = \\frac{${tex(J)}}{${tex(mu)}}`
                : `y = \\frac{${tex(J)} ${signed(C)}}{${tex(mu)}}`;
        }

        return { cards, finalTex };
    }

export { card, eq, note, parseEquation, solveSeparable, solveLinear };
