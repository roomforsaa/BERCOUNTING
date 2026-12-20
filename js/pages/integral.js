import { evaluateFunction, convertToLatex, formatNumber } from "../core/math.js";
import { riemannSum, trapezoidalRule, simpsonRule } from "../core/integration.js";

function calculateIntegral() {
    const expression =
        document.getElementById("function").value;

    const a =
        Number(document.getElementById("lower").value);

    const b =
        Number(document.getElementById("upper").value);

    const n =
        Number(document.getElementById("intervals").value);

    const method =
        document.getElementById("method").value;

    const resultBox =
        document.getElementById("result");

    try {
        if (!expression.trim()) {
            throw new Error("Please enter a mathematical function.");
        }

        if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
            throw new Error(
                "Please enter valid integration limits (a < b)."
            );
        }

        if (!Number.isInteger(n) || n < 2) {
            throw new Error(
                "Number of subintervals must be an integer of at least 2."
            );
        }

        const f = (x) => evaluateFunction(expression, x);

        // Memastikan fungsi dapat diubah menjadi LaTeX
        const functionLatex = convertToLatex(expression);

        let calculation;

        if (method === "riemann") {
            calculation = riemannSum(f, a, b, n);
        } else if (method === "trapezoidal") {
            calculation = trapezoidalRule(f, a, b, n);
        } else if (method === "simpson") {
            calculation = simpsonRule(f, a, b, n);
        } else {
            throw new Error("Please select a valid numerical method.");
        }

        const result = calculation.result;

        if (!Number.isFinite(result)) {
            throw new Error(
                "The calculation produced an invalid result."
            );
        }

        const methodNames = {
            riemann: "Riemann Sum (Left Endpoint)",
            trapezoidal: "Trapezoidal Rule",
            simpson: "Simpson's Rule"
        };

        resultBox.innerHTML = `
            <div class="result-summary">
                <h3>Calculation Result</h3>

                <p>Function:</p>
                <div class="math-display">
                    \\[f(x) = ${functionLatex}\\]
                </div>

                <p>Interval:</p>
                <div class="math-display">
                    \\[ [${a}, ${b}] \\]
                </div>

                <p>Method: ${methodNames[method]}</p>

                <div class="final-result">
                    \\[${formatNumber(result)}\\]
                </div>
            </div>

            <div class="calculation-steps">
                <h3>Calculation Process</h3>

                ${calculation.steps.map((step, index) => `
                    <div class="step-card">

                        <div class="step-heading">
                            <span class="step-number">
                                ${String(index + 1).padStart(2, "0")}
                            </span>

                            <h4>${step.title}</h4>
                        </div>

                        ${step.formula ? `
                            <div class="step-formula">
                                \\[${step.formula}\\]
                            </div>
                        ` : ""}

                        ${step.calculation ? `
                            <div class="step-calculation">
                                \\[${step.calculation}\\]
                            </div>
                        ` : ""}

                        ${step.rows ? `
                            <div class="step-table">
                                <table>
                                    <thead>
                                        <tr>
                                            ${step.headers.map(header =>
                                                `<th>${header}</th>`
                                            ).join("")}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        ${step.rows.map(row => `
                                            <tr>
                                                ${row.map(value =>
                                                    `<td>${value}</td>`
                                                ).join("")}
                                            </tr>
                                        `).join("")}
                                    </tbody>
                                </table>
                            </div>
                        ` : ""}

                        ${step.result !== undefined ? `
                            <div class="step-final">
                                Final Result:
                                \\[${formatNumber(step.result)}\\]
                            </div>
                        ` : ""}

                    </div>
                `).join("")}
            </div>
        `;

        // Merender seluruh rumus menggunakan MathJax
        if (window.MathJax && MathJax.typesetPromise) {
            MathJax.typesetPromise([resultBox]);
        }

    } catch (error) {
        resultBox.innerHTML = `
            <div class="result-summary">
                <h3>Calculation Error</h3>
                <p style="color: #e53935;">
                    ${error.message}
                </p>
            </div>
        `;
    }
}

export { calculateIntegral };

document.getElementById("calculate-integral")?.addEventListener("click", calculateIntegral);
