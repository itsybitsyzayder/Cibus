document.addEventListener("DOMContentLoaded", () => {
    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    document
        .querySelectorAll(".close-modal, .close-modal-btn")
        .forEach((btn) => {
            btn.addEventListener("click", (e) => {
                closeModal(e.target.closest(".modal-overlay"));
            });
        });

    const viewTicketModal = document.getElementById("viewTicketModal");
    const editTicketModal = document.getElementById("editTicketModal");
    const deleteModal = document.getElementById("deleteModal");

    document.querySelectorAll(".btn-view-ticket").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("viewTicketName").value =
                btn.getAttribute("data-name");
            document.getElementById("viewTicketEmail").value =
                btn.getAttribute("data-email");
            document.getElementById("viewTicketSubject").value =
                btn.getAttribute("data-subject");
            document.getElementById("viewTicketStatus").value =
                btn.getAttribute("data-status");
            document.getElementById("viewTicketMessage").value =
                btn.getAttribute("data-message");

            const attachment = btn.getAttribute("data-attachment");
            const attachmentGroup = document.getElementById("attachmentGroup");
            const attachmentLink = document.getElementById(
                "viewTicketAttachment",
            );

            if (attachment && attachment.trim() !== "") {
                attachmentGroup.style.display = "flex";
                attachmentLink.href = `/static/uploads/bugs/${attachment}`;
            } else {
                attachmentGroup.style.display = "none";
            }

            openModal(viewTicketModal);
        });
    });

    document.querySelectorAll(".btn-edit-ticket").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("editTicketId").value =
                btn.getAttribute("data-id");

            const status = btn.getAttribute("data-status");
            let optionVal = "Pending";
            if (status === "open") optionVal = "Open";
            if (status === "resolved") optionVal = "Resolved";

            document.getElementById("editTicketStatusSelect").value = optionVal;
            openModal(editTicketModal);
        });
    });

    document
        .getElementById("editTicketForm")
        .addEventListener("submit", async (e) => {
            e.preventDefault();
            const id = document.getElementById("editTicketId").value;
            const status = document.getElementById(
                "editTicketStatusSelect",
            ).value;

            const res = await fetch(`/admin/update_ticket/${id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: status }),
            });
            const data = await res.json();
            if (data.success) window.location.reload();
        });

    let deleteId = null;
    document.querySelectorAll(".btn-delete-ticket").forEach((btn) => {
        btn.addEventListener("click", () => {
            deleteId = btn.getAttribute("data-id");
            openModal(deleteModal);
        });
    });

    const confirmDeleteBtn = deleteModal.querySelector(
        ".btn-primary, button[style*='var(--red-color)']",
    );
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener("click", async () => {
            if (!deleteId) return;
            const res = await fetch(`/admin/delete_ticket/${deleteId}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (data.success) window.location.reload();
        });
    }

    const filterBtn = document.querySelector(".filter-bar");
    let sortAsc = true;
    if (filterBtn) {
        filterBtn.addEventListener("click", () => {
            sortAsc = !sortAsc;
            const tbody = document.querySelector("table tbody");
            if (!tbody) return;
            const rows = Array.from(tbody.querySelectorAll("tr"));
            rows.sort((a, b) => {
                let valA = a.cells[4].textContent.trim();
                let valB = b.cells[4].textContent.trim();
                return sortAsc
                    ? valA.localeCompare(valB)
                    : valB.localeCompare(valA);
            });
            rows.forEach((row) => tbody.appendChild(row));
        });
    }

    const searchInput = document.getElementById("searchTicket");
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
            const query = searchInput ? searchInput.value.toLowerCase() : "";
            const statusVal = statusFilter ? statusFilter.value : "all";

            filteredRows = allRows.filter((row) => {
                const textMatch = row.textContent.toLowerCase().includes(query);
                const statusMatch =
                    statusVal === "all" ||
                    row.getAttribute("data-status") === statusVal;
                return textMatch && statusMatch;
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
        if (searchInput) searchInput.addEventListener("input", applyFilters);
        if (statusFilter) statusFilter.addEventListener("change", applyFilters);

        renderTable();
    }
});
