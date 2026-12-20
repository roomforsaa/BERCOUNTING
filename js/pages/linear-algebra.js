import { card, eq, note, CONFIG, parseMatrix, solveDeterminant, solveInverse, solveSystem, solveMultiply } from "../core/linear-algebra.js";

    function initLinearAlgebraPage() {

        const inputA          = document.getElementById("matrix-a");
        const inputB          = document.getElementById("matrix-b");
        const groupB          = document.getElementById("matrix-b-group");
        const solveButton     = document.querySelector(".solve-button");
        const solutionSection = document.getElementById("solution-section");
        const resultBox       = document.getElementById("solution-result");

        // Bukan halaman aljabar linear -> keluar tanpa error
        if (!inputA || !inputB || !groupB || !solveButton || !solutionSection || !resultBox) return;

        const methodCards = document.querySelectorAll(".method-card");

        function activeMethod() {
            return document.querySelector(".method-card.active").dataset.method;
        }

        function updateForm() {
            const cfg = CONFIG[activeMethod()];

            document.getElementById("matrix-a-label").textContent = cfg.aLabel;
            inputA.placeholder = "Example:\n" + cfg.aPh;

            if (cfg.b) {
                groupB.hidden = false;
                document.getElementById("matrix-b-label").textContent = cfg.b.label;
                inputB.placeholder = "Example:\n" + cfg.b.ph;
            } else {
                groupB.hidden = true;
                inputB.value = "";
            }
        }

        methodCards.forEach(card => {
            card.addEventListener("click", () => {
                methodCards.forEach(item => {
                    item.classList.remove("active");
                    item.setAttribute("aria-pressed", "false");
                });
                card.classList.add("active");
                card.setAttribute("aria-pressed", "true");
                updateForm();
            });
        });

        updateForm();

        solveButton.addEventListener("click", () => {

            const method = activeMethod();
            const textA = inputA.value.trim();
            const textB = inputB.value.trim();

            if (textA === "") {
                alert("Please enter a matrix.");
                return;
            }
            if (CONFIG[method].b && textB === "") {
                alert(`Please fill in ${CONFIG[method].b.label.split(" (")[0]}.`);
                return;
            }

            let html;
            try {
                const A = parseMatrix(textA, "A");
                let out;

                if (method === "determinant")      out = solveDeterminant(A);
                else if (method === "inverse")     out = solveInverse(A);
                else if (method === "system")      out = solveSystem(A, parseMatrix(textB, "b"));
                else                               out = solveMultiply(A, parseMatrix(textB, "B"));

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
        document.addEventListener("DOMContentLoaded", initLinearAlgebraPage);
    } else {
        initLinearAlgebraPage();
    }
