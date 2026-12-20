import { math, unwrap, tidy, ordinalSuffix, derivativeNotation, prevNotation } from "../core/math.js";
import { quotientStepCard } from "../core/derivative.js";

function calculateDerivative() {

    const expression = document.getElementById("function").value.trim();
    const method = Number(document.getElementById("method").value);
    const result = document.getElementById("result");

    try {

        if (expression === "") {
            throw new Error("Please enter a mathematical function.");
        }

        if (!Number.isInteger(method) || method < 1 || method > 5) {
            throw new Error("Please select a derivative order from 1 to 5.");
        }

        const originalFunction = math.parse(expression);
        const functionNode = unwrap(originalFunction);

        const isQuotient =
            functionNode.isOperatorNode &&
            functionNode.op === "/" &&
            functionNode.args.length === 2;

        let steps = `
            <div class="result-summary">
                <h3>Calculation Result</h3>

                <div class="step-card">
                    <h4>Original Function</h4>
                    \\[
                        f(x) = ${originalFunction.toTex()}
                    \\]
                </div>
        `;

        let finalLatex;

        // ==========================================
        // QUOTIENT RULE
        // ==========================================
       

            if (isQuotient) {

            let num = unwrap(functionNode.args[0]);
            const den = unwrap(functionNode.args[1]);
            const denDerivative = tidy(math.derivative(den, "x"));
            let k = 1;

            // Kartu pengantar: identifikasi u, v dan rumus umum
            steps += `
                <div class="step-card">
                    <h4>Quotient Rule</h4>

                    <p>Identify the numerator and denominator:</p>
                    \\[ u(x) = ${num.toTex()} \\]
                    \\[ v(x) = ${den.toTex()} \\]

                    <p>First derivative formula:</p>
                    \\[
                        f'(x) = \\frac{u'(x)v(x)-u(x)v'(x)}{v(x)^2}
                    \\]

                    <p>
                        After each derivative the result has the form
                        \\( \\dfrac{N}{v^k} \\), so the next derivative uses:
                    </p>
                    \\[
                        \\left(\\frac{N}{v^k}\\right)' =
                        \\frac{N'v - kNv'}{v^{k+1}}
                    \\]
                </div>
            `;

            // Turunan ke-1 sampai ke-n, masing-masing dengan langkah lengkap
            for (let i = 1; i <= method; i++) {
                const step = quotientStepCard(i, num, den, k, denDerivative);
                steps += step.html;
                num = step.num;
                k = step.k;
                finalLatex = step.latex;
            }

        } else {
            let currentDerivative = originalFunction;

            for (let i = 1; i <= method; i++) {

                currentDerivative = math.simplify(
                    math.derivative(currentDerivative, "x")
                );

                steps += `
                    <div class="step-card">
                        <h4>Step ${i} — ${i}${ordinalSuffix(i)} Derivative</h4>
                        \\[
                            ${derivativeNotation(i)} = ${currentDerivative.toTex()}
                        \\]
                    </div>
                `;
            }

            finalLatex = currentDerivative.toTex();
        }

        // ==========================================
        // FINAL RESULT
        // ==========================================
        steps += `
            <div class="final-result">
                <h4>Final Result</h4>
                \\[
                    ${derivativeNotation(method)} = ${finalLatex}
                \\]
            </div>
            </div>
        `;

        result.innerHTML = steps;

        if (window.MathJax && MathJax.typesetPromise) {
            MathJax.typesetPromise([result]);
        }

    } catch (error) {

        result.innerHTML = `
            <div class="result-summary">
                <h3>Calculation Error</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

export { calculateDerivative };

document.getElementById("calculate-derivative")?.addEventListener("click", calculateDerivative);
