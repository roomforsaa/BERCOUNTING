import { card, eq, note, parseEquation, solveSeparable, solveLinear } from "../core/differential.js";

    function initDifferentialPage() {

        const equationInput   = document.getElementById("equation");
        const solveButton     = document.querySelector(".solve-button");
        const solutionSection = document.getElementById("solution-section");
        const resultBox       = document.getElementById("solution-result");

        // Bukan halaman persamaan diferensial -> keluar tanpa error
        if (!equationInput || !solveButton || !solutionSection || !resultBox) return;

        // Pilihan metode
        const methodCards = document.querySelectorAll(".method-card");
        methodCards.forEach(card => {
            card.addEventListener("click", () => {
                methodCards.forEach(item => {
                    item.classList.remove("active");
                    item.setAttribute("aria-pressed", "false");
                });
                card.classList.add("active");
                card.setAttribute("aria-pressed", "true");
            });
        });

        // Tombol Solve
        solveButton.addEventListener("click", () => {

            const text = equationInput.value.trim();
            const xs   = document.getElementById("initial-x").value.trim();
            const ys   = document.getElementById("initial-y").value.trim();

            if (text === "") {
                alert("Please enter a differential equation.");
                return;
            }
            if ((xs === "") !== (ys === "")) {
                alert("Fill in both Initial x and Initial y, or leave both empty.");
                return;
            }

            const ic = xs === "" ? null : { x: Number(xs), y: Number(ys) };
            const method = document.querySelector(".method-card.active").dataset.method;

            let html;
            try {
                const rhs = parseEquation(text);
                const out = method === "linear" ? solveLinear(rhs, ic) : solveSeparable(rhs, ic);

                html = `<div class="result-summary">` + out.cards.join("") +
                       `<div class="final-result"><h4>Final Result</h4>${eq(out.finalTex)}</div></div>`;
            } catch (err) {
                const msg = String(err.message).replace(/</g, "&lt;");
                html = card("Calculation Error", note(msg));
            }

            resultBox.classList.remove("solution-placeholder");
            resultBox.classList.add("solution-output");
            resultBox.innerHTML = html;

            solutionSection.hidden = false;

            if (window.MathJax && MathJax.typesetPromise) {
                MathJax.typesetPromise([resultBox]);
            }
            solutionSection.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initDifferentialPage);
    } else {
        initDifferentialPage();
    }
