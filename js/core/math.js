// Utilitas bersama: evaluasi fungsi, LaTeX, format angka, dan simpul turunan.

const math = globalThis.math;
if (!math) {
    throw new Error("mathjs global belum dimuat; muat mathjs sebelum modul.");
}

export { math };

export function evaluateFunction(expression, x) {
    return math.evaluate(expression, { x });
}

export function convertToLatex(expression) {
    return math.parse(expression).toTex({ parenthesis: "keep" });
}

export function formatNumber(value) {
    return Number(value.toFixed(6)).toString();
}

export function unwrap(node) {
    while (node.isParenthesisNode) {
        node = node.content;
    }
    return node;
}

export function tidy(node) {
    try {
        return math.simplify(math.rationalize(node));
    } catch (error) {
        return math.simplify(node);
    }
}

export function ordinalSuffix(number) {
    if (number % 100 >= 11 && number % 100 <= 13) return "th";
    switch (number % 10) {
        case 1:
            return "st";
        case 2:
            return "nd";
        case 3:
            return "rd";
        default:
            return "th";
    }
}

export function derivativeNotation(order) {
    return order <= 3
        ? "f" + "'".repeat(order) + "(x)"
        : `f^{(${order})}(x)`;
}

export function prevNotation(order) {
    return order === 0 ? "f(x)" : derivativeNotation(order);
}
