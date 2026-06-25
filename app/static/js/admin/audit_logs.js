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

    const filterBtn = document.querySelector(".filter-bar");
    let sortAsc = true;
    if (filterBtn) {
        filterBtn.addEventListener("click", () => {
            sortAsc = !sortAsc;
            const tbody = document.querySelector("table tbody");
            if (!tbody) return;
            const rows = Array.from(tbody.querySelectorAll("tr"));
            rows.sort((a, b) => {
                let valA = a.cells[3].textContent.trim();
                let valB = b.cells[3].textContent.trim();
                return sortAsc
                    ? valA.localeCompare(valB)
                    : valB.localeCompare(valA);
            });
            rows.forEach((row) => tbody.appendChild(row));
        });
    }

    const searchInput = document.getElementById("searchAudit");
    const sortFilter = document.getElementById("sortFilter");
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
        allRows.forEach((row, i) => row.setAttribute("data-index", i));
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
            const sortVal = sortFilter ? sortFilter.value : "newest";

            filteredRows = allRows.filter((row) =>
                row.textContent.toLowerCase().includes(query),
            );

            filteredRows.sort((a, b) => {
                const dateA = new Date(a.children[3].textContent.trim());
                const dateB = new Date(b.children[3].textContent.trim());
                return sortVal === "oldest" ? dateA - dateB : dateB - dateA;
            });

            filteredRows.forEach((row) => tableBody.appendChild(row));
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
        if (sortFilter) sortFilter.addEventListener("change", applyFilters);

        renderTable();
    }
});
