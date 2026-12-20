import { unwrap, tidy, ordinalSuffix, derivativeNotation, prevNotation } from "./math.js";

// Membuat kartu langkah lengkap untuk satu kali turunan pada bentuk N / v^k
// Mengembalikan { html, num, k, latex }
function quotientStepCard(i, num, den, k, denDerivative) {

    const numDerivative = tidy(math.derivative(num, "x"));
    const kCoef = k > 1 ? `${k}` : "";

    // Pembilang baru (sudah disederhanakan)
    const newNum = tidy(math.parse(
        `(${numDerivative.toString()})*(${den.toString()})` +
        ` - ${k}*(${num.toString()})*(${denDerivative.toString()})`
    ));

    const newK = k + 1;
    const oldDenTex = k > 1
        ? `\\left(${den.toTex()}\\right)^{${k}}`
        : `\\left(${den.toTex()}\\right)`;
    const newDenTex = `\\left(${den.toTex()}\\right)^{${newK}}`;
    const latex = `\\frac{${newNum.toTex()}}{${newDenTex}}`;

    const html = `
        <div class="step-card">
            <h4>Step ${i} — ${i}${ordinalSuffix(i)} Derivative</h4>

            <p>Current function:</p>
            \\[
                ${prevNotation(i - 1)} = \\frac{${num.toTex()}}{${oldDenTex}}
            \\]

            <p>Let the numerator be \\(N(x)\\) and the base of the denominator be \\(v(x)\\):</p>
            \\[ N(x) = ${num.toTex()} \\]
            \\[ v(x) = ${den.toTex()} \\]

            <p>Differentiate both:</p>
            \\[ N'(x) = ${numDerivative.toTex()} \\]
            \\[ v'(x) = ${denDerivative.toTex()} \\]

            <p>Apply the Quotient Rule (denominator power ${k}):</p>
            \\[
                ${derivativeNotation(i)} =
                \\frac{N'(x)\\,v(x) - ${kCoef}\\,N(x)\\,v'(x)}{v(x)^{${newK}}}
            \\]

            <p>Substitute:</p>
            \\[
                ${derivativeNotation(i)} = \\frac{
                    \\left(${numDerivative.toTex()}\\right)\\left(${den.toTex()}\\right)
                    - ${kCoef}\\left(${num.toTex()}\\right)\\left(${denDerivative.toTex()}\\right)
                }{${newDenTex}}
            \\]

            <p>Simplify the numerator:</p>
            \\[
                ${derivativeNotation(i)} = ${latex}
            \\]
        </div>
    `;

    return { html, num: newNum, k: newK, latex };
}

export { quotientStepCard };
