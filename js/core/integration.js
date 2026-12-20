import { formatNumber } from "./math.js";

function createRows(a, h, n, f, weights = null) {
    const rows = [];

    for (let i = 0; i <= n; i++) {
        const x = a + i * h;
        const y = f(x);

        const row = [
            i,
            formatNumber(x),
            formatNumber(y)
        ];

        if (weights !== null) {
            row.push(weights[i]);
        }

        rows.push(row);
    }

    return rows;
}


// ==========================================
// 1. RIEMANN SUM - LEFT ENDPOINT
// ==========================================


function riemannSum(f, a, b, n) {
    const h = (b - a) / n;
    let sum = 0;
    const points = [];

    for (let i = 0; i < n; i++) {
        const x = a + i * h;
        const y = f(x);

        points.push([
            i,
            formatNumber(x),
            formatNumber(y)
        ]);

        sum += y;
    }

    const result = sum * h;

    return {
        result: result,
        steps: [
            {
                title: "Calculate the interval width",
                formula: String.raw`h = \frac{b-a}{n}`,
                calculation: String.raw`
                    h = \frac{${b}-${a}}{${n}}
                    = ${formatNumber(h)}
                `
            },
            {
                title: "Determine the left endpoints",
                formula: String.raw`x_i = a + ih`,
                calculation: String.raw`
                    x_i = ${a} + i(${formatNumber(h)})
                `
            },
            {
                title: "Evaluate the function",
                formula: String.raw`f(x_i) = f(a+ih)`,
                headers: ["i", "xᵢ", "f(xᵢ)"],
                rows: points
            },
            {
                title: "Calculate the sum of function values",
                formula: String.raw`
                    \sum_{i=0}^{n-1} f(x_i)
                `,
                calculation: String.raw`
                    \sum f(x_i) = ${formatNumber(sum)}
                `
            },
            {
                title: "Calculate the Riemann Sum",
                formula: String.raw`
                    R_n = h \sum_{i=0}^{n-1} f(x_i)
                `,
                calculation: String.raw`
                    R_n = ${formatNumber(h)}
                    \times ${formatNumber(sum)}
                `,
                result: result
            }
        ]
    };
}



// ==========================================
// 2. TRAPEZOIDAL RULE
// ==========================================


function trapezoidalRule(f, a, b, n) {
    const h = (b - a) / n;

    let sumInterior = 0;

    const points = createRows(a, h, n, f);

    for (let i = 1; i < n; i++) {
        sumInterior += f(a + i * h);
    }

    const endpointSum = (f(a) + f(b)) / 2;
    const total = endpointSum + sumInterior;
    const result = h * total;

    return {
        result: result,
        steps: [
            {
                title: "Calculate the interval width",
                formula: String.raw`h = \frac{b-a}{n}`,
                calculation: String.raw`
                    h = \frac{${b}-${a}}{${n}}
                    = ${formatNumber(h)}
                `
            },
            {
                title: "Determine the evaluation points",
                formula: String.raw`x_i = a + ih`,
                calculation: String.raw`
                    x_i = ${a} + i(${formatNumber(h)})
                `
            },
            {
                title: "Evaluate the function",
                formula: String.raw`f(x_i) = f(a+ih)`,
                headers: ["i", "xᵢ", "f(xᵢ)"],
                rows: points
            },
            {
                title: "Calculate the weighted sum",
                formula: String.raw`
                    \frac{f(a)+f(b)}{2}
                    + \sum_{i=1}^{n-1}f(x_i)
                `,
                calculation: String.raw`
                    \frac{${formatNumber(f(a))}+${formatNumber(f(b))}}{2}
                    + ${formatNumber(sumInterior)}
                    = ${formatNumber(total)}
                `
            },
            {
                title: "Calculate the Trapezoidal Approximation",
                formula: String.raw`
                    T_n = h \left[
                    \frac{f(a)+f(b)}{2}
                    + \sum_{i=1}^{n-1}f(x_i)
                    \right]
                `,
                calculation: String.raw`
                    T_n = ${formatNumber(h)}
                    \times ${formatNumber(total)}
                `,
                result: result
            }
        ]
    };
}



// ==========================================
// 3. SIMPSON'S RULE
// ==========================================


function simpsonRule(f, a, b, n) {
    if (n % 2 !== 0) {
        throw new Error(
            "Simpson's Rule requires an even number of subintervals."
        );
    }

    const h = (b - a) / n;

    let sumOdd = 0;
    let sumEven = 0;

    const weights = [];

    for (let i = 0; i <= n; i++) {
        if (i === 0 || i === n) {
            weights.push(1);
        } else if (i % 2 === 0) {
            weights.push(2);
        } else {
            weights.push(4);
        }
    }

    const points = createRows(a, h, n, f, weights);

    for (let i = 1; i < n; i++) {
        const y = f(a + i * h);

        if (i % 2 === 0) {
            sumEven += y;
        } else {
            sumOdd += y;
        }
    }

    const endpointSum = f(a) + f(b);

    const weightedSum =
        endpointSum + 4 * sumOdd + 2 * sumEven;

    const result = (h / 3) * weightedSum;

    return {
        result: result,
        steps: [
            {
                title: "Calculate the interval width",
                formula: String.raw`h = \frac{b-a}{n}`,
                calculation: String.raw`
                    h = \frac{${b}-${a}}{${n}}
                    = ${formatNumber(h)}
                `
            },
            {
                title: "Determine the evaluation points",
                formula: String.raw`x_i = a + ih`,
                calculation: String.raw`
                    x_i = ${a} + i(${formatNumber(h)})
                `
            },
            {
                title: "Evaluate the function and assign coefficients",
                formula: String.raw`
                    1,\ 4,\ 2,\ 4,\ \ldots,\ 2,\ 4,\ 1
                `,
                headers: ["i", "xᵢ", "f(xᵢ)", "Coefficient"],
                rows: points
            },
            {
                title: "Calculate the weighted sum",
                formula: String.raw`
                    f(a)+f(b)
                    +4\sum_{\text{odd }i}f(x_i)
                    +2\sum_{\text{even }i}f(x_i)
                `,
                calculation: String.raw`
                    ${formatNumber(endpointSum)}
                    +4(${formatNumber(sumOdd)})
                    +2(${formatNumber(sumEven)})
                    = ${formatNumber(weightedSum)}
                `
            },
            {
                title: "Calculate the Simpson's Approximation",
                formula: String.raw`
                    S_n = \frac{h}{3}
                    \left[
                    f(a)+f(b)
                    +4\sum_{\text{odd }i}f(x_i)
                    +2\sum_{\text{even }i}f(x_i)
                    \right]
                `,
                calculation: String.raw`
                    S_n = \frac{${formatNumber(h)}}{3}
                    \times ${formatNumber(weightedSum)}
                `,
                result: result
            }
        ]
    };
}

export { createRows, riemannSum, trapezoidalRule, simpsonRule };
