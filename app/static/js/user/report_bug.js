document.addEventListener("DOMContentLoaded", () => {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                } else {
                    entry.target.classList.remove("active");
                }
            });
        },
        { threshold: 0.1 },
    );

    document
        .querySelectorAll(".reveal-left, .reveal-right, .reveal-bottom")
        .forEach((el) => {
            observer.observe(el);
        });

    const fileInput = document.getElementById("fileInput");
    if (fileInput) {
        fileInput.addEventListener("change", function () {
            const span = this.parentElement.querySelector("span");
            if (this.files && this.files.length > 0) {
                span.textContent = "Selected file: " + this.files[0].name;
                span.style.color = "var(--main-color)";
                span.style.fontWeight = "600";
            } else {
                span.textContent =
                    "Attach a screenshot if applicable (Optional)";
                span.style.color = "var(--placeholder-color)";
                span.style.fontWeight = "normal";
            }
        });
    }

    const bugReportForm = document.getElementById("userBugReportForm");
    if (bugReportForm) {
        bugReportForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const submitBtn = bugReportForm.querySelector(".btn-primary");
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Submitting...";
            submitBtn.disabled = true;

            const formData = new FormData(bugReportForm);

            try {
                const res = await fetch("/submit_bug_report", {
                    method: "POST",
                    body: formData,
                });

                const data = await res.json();
                alert(data.message);

                if (data.success) {
                    bugReportForm.reset();

                    document.getElementById("name").value = document
                        .getElementById("name")
                        .getAttribute("value");
                    document.getElementById("email").value = document
                        .getElementById("email")
                        .getAttribute("value");

                    const span = fileInput.parentElement.querySelector("span");
                    span.textContent =
                        "Attach a screenshot if applicable (Optional)";
                    span.style.color = "var(--placeholder-color)";
                    span.style.fontWeight = "normal";
                }
            } catch (err) {
                alert("Network error. Please try again later.");
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});
