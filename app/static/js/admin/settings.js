document.addEventListener("DOMContentLoaded", () => {
    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    const cancelBtns = document.querySelectorAll(
        ".close-modal-btn, .close-modal",
    );
    cancelBtns.forEach((btn) =>
        btn.addEventListener("click", (e) => {
            closeModal(e.target.closest(".modal-overlay"));
        }),
    );

    const settingsForm = document.getElementById("settingsForm");
    if (settingsForm) {
        settingsForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const payload = {
                system_name: document.getElementById("systemName").value,
                system_tagline: document.getElementById("systemTagline").value,
                expiry_threshold:
                    document.getElementById("expiryThreshold").value,
                maintenance_mode:
                    document.getElementById("maintenanceMode").value,
                maintenance_time:
                    document.getElementById("maintenanceTime").value,
            };

            const submitBtn = settingsForm.querySelector(".btn-save-settings");
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Saving...";
            submitBtn.disabled = true;

            try {
                const response = await fetch("/admin/update_settings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await response.json();

                alert(data.message);

                if (data.success) {
                    window.location.reload();
                }
            } catch (error) {
                alert("A network error occurred while saving settings.");
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});
