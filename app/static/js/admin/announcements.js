document.addEventListener("DOMContentLoaded", () => {
    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }
    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    document
        .querySelectorAll(".close-modal-btn, .close-modal")
        .forEach((btn) =>
            btn.addEventListener("click", (e) =>
                closeModal(e.target.closest(".modal-overlay")),
            ),
        );

    const viewAnnouncementModal = document.getElementById(
        "viewAnnouncementModal",
    );
    document.querySelectorAll(".btn-view-announcement").forEach((btn) => {
        btn.addEventListener("click", () => {
            const inputs = viewAnnouncementModal.querySelectorAll("input");
            const textarea = viewAnnouncementModal.querySelector("textarea");
            inputs[0].value = btn.getAttribute("data-subject");
            inputs[1].value = btn.getAttribute("data-type");
            textarea.value = btn.getAttribute("data-message");
            openModal(viewAnnouncementModal);
        });
    });

    const announcementForm = document.getElementById("announcementForm");

    if (announcementForm) {
        const btnSend = announcementForm.querySelector(".btn-send");
        const btnDraft = announcementForm.querySelector(".btn-draft");

        const submitAnnouncement = async (statusType) => {
            const subject = document.getElementById("annSubject").value;
            const type = document.getElementById("annType").value;
            const message = document.getElementById("annMessage").value;

            if (!subject || !type || !message) {
                announcementForm.reportValidity();
                return;
            }

            const payload = {
                subject: subject,
                type: type,
                message: message,
                status: statusType,
            };

            try {
                const res = await fetch("/admin/add_announcement", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network error.");
            }
        };

        if (btnSend) {
            btnSend.addEventListener("click", (e) => {
                e.preventDefault();
                submitAnnouncement("Published");
            });
        }

        if (btnDraft) {
            btnDraft.addEventListener("click", (e) => {
                e.preventDefault();
                submitAnnouncement("Draft");
            });
        }

        const clearFormBtn = document.getElementById("clearFormBtn");
        if (clearFormBtn) {
            clearFormBtn.addEventListener("click", () =>
                announcementForm.reset(),
            );
        }
    }

    const editAnnModal = document.getElementById("editAnnModal");
    document.querySelectorAll(".btn-edit-announcement").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("editAnnId").value =
                btn.getAttribute("data-id");
            document.getElementById("editAnnSubject").value =
                btn.getAttribute("data-subject");
            document.getElementById("editAnnType").value =
                btn.getAttribute("data-type");
            document.getElementById("editAnnMessage").value =
                btn.getAttribute("data-message");
            document.getElementById("editAnnStatus").value =
                btn.getAttribute("data-status");
            openModal(editAnnModal);
        });
    });

    const editAnnForm = document.getElementById("editAnnForm");
    if (editAnnForm) {
        editAnnForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const annId = document.getElementById("editAnnId").value;
            if (!annId) {
                alert("Error: Announcement ID is missing.");
                return;
            }
            const payload = {
                subject: document.getElementById("editAnnSubject").value,
                type: document.getElementById("editAnnType").value,
                message: document.getElementById("editAnnMessage").value,
                status: document.getElementById("editAnnStatus").value,
            };
            try {
                const res = await fetch(`/admin/update_announcement/${annId}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                if (data.success) window.location.reload();
                else alert(data.message);
            } catch (err) {
                alert("Network error: " + err.message);
            }
        });
    }

    const typeFilter = document.getElementById("typeFilter");
    const statusFilter = document.getElementById("statusFilter");
    const tableBody = document.querySelector("table tbody");
    const prevBtn = document.querySelector(".paginations .prev-btn");
    const nextBtn = document.querySelector(".paginations .next-btn");
    const pageInfo = document.querySelector(".paginations .page-info");

    if (tableBody) {
        let rowsPerPage = 10;
        let currentPage = 1;
        const allRows = Array.from(tableBody.querySelectorAll("tr")).filter(
            (row) => !row.querySelector("td[colspan]"),
        );
        let filteredRows = [...allRows];

        function renderTable() {
            if (allRows.length === 0) return;
            const totalPages =
                Math.ceil(filteredRows.length / rowsPerPage) || 1;
            if (currentPage > totalPages) currentPage = totalPages;
            if (currentPage < 1) currentPage = 1;

            allRows.forEach((row) => (row.style.display = "none"));
            const start = (currentPage - 1) * rowsPerPage;
            filteredRows
                .slice(start, start + rowsPerPage)
                .forEach((row) => (row.style.display = ""));

            if (pageInfo)
                pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
            if (prevBtn) {
                prevBtn.disabled = currentPage === 1;
                prevBtn.style.opacity = currentPage === 1 ? "0.5" : "1";
            }
            if (nextBtn) {
                nextBtn.disabled =
                    currentPage === totalPages || totalPages === 0;
                nextBtn.style.opacity =
                    currentPage === totalPages || totalPages === 0
                        ? "0.5"
                        : "1";
            }
        }

        function applyFilters() {
            const typeVal = typeFilter ? typeFilter.value : "all";
            const statusVal = statusFilter ? statusFilter.value : "all";

            filteredRows = allRows.filter((row) => {
                const matchType =
                    typeVal === "all" ||
                    row.getAttribute("data-type") === typeVal;
                const matchStatus =
                    statusVal === "all" ||
                    row.getAttribute("data-status") === statusVal;
                return matchType && matchStatus;
            });
            currentPage = 1;
            renderTable();
        }

        if (prevBtn)
            prevBtn.addEventListener("click", () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderTable();
                }
            });
        if (nextBtn)
            nextBtn.addEventListener("click", () => {
                const totalPages = Math.ceil(filteredRows.length / rowsPerPage);
                if (currentPage < totalPages) {
                    currentPage++;
                    renderTable();
                }
            });

        if (typeFilter) typeFilter.addEventListener("change", applyFilters);
        if (statusFilter) statusFilter.addEventListener("change", applyFilters);

        renderTable();
    }
});
