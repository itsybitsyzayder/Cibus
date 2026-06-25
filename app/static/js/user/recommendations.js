document.addEventListener("DOMContentLoaded", function () {
    const btnGenerateAI = document.getElementById("btnGenerateAI");
    if (btnGenerateAI) {
        btnGenerateAI.addEventListener("click", async () => {
            const originalText = btnGenerateAI.innerHTML;
            btnGenerateAI.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Analyzing Data...`;
            btnGenerateAI.disabled = true;

            try {
                const res = await fetch("/user/generate_insights", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                });
                const data = await res.json();

                if (data.success) {
                    window.location.reload();
                } else {
                    alert("Error: " + data.message);
                    btnGenerateAI.innerHTML = originalText;
                    btnGenerateAI.disabled = false;
                }
            } catch (err) {
                alert("Network error.");
                btnGenerateAI.innerHTML = originalText;
                btnGenerateAI.disabled = false;
            }
        });
    }
});
