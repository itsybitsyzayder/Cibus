document.addEventListener("DOMContentLoaded", () => {
    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    const addCategoryModal = document.getElementById("addCategoryModal");
    const viewCategoryModal = document.getElementById("viewCategoryModal");
    const editCategoryModal = document.getElementById("editCategoryModal");
    const deleteModal = document.getElementById("deleteModal");

    const openAddCategoryBtn = document.getElementById("openAddCategoryModal");
    const viewCategoryBtns = document.querySelectorAll(".btn-view-category");
    const editCategoryBtns = document.querySelectorAll(".btn-edit-category");
    const deleteCategoryBtns = document.querySelectorAll(
        ".btn-delete-category",
    );
    const cancelBtns = document.querySelectorAll(".close-modal-btn");

    if (openAddCategoryBtn) {
        openAddCategoryBtn.addEventListener("click", () =>
            openModal(addCategoryModal),
        );
    }

    viewCategoryBtns.forEach((btn) =>
        btn.addEventListener("click", () => openModal(viewCategoryModal)),
    );
    editCategoryBtns.forEach((btn) =>
        btn.addEventListener("click", () => openModal(editCategoryModal)),
    );
    deleteCategoryBtns.forEach((btn) =>
        btn.addEventListener("click", () => openModal(deleteModal)),
    );

    cancelBtns.forEach((btn) =>
        btn.addEventListener("click", (e) => {
            closeModal(e.target.closest(".modal-overlay"));
        }),
    );

    const addCategoryForm = document.getElementById("addCategoryForm");
    if (addCategoryForm) {
        addCategoryForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const name = document.getElementById("newCategoryName").value;

            const response = await fetch("/admin/add_category", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name }),
            });

            const data = await response.json();
            if (data.success) {
                window.location.reload();
            } else {
                alert(data.message);
            }
        });
    }

    document.querySelectorAll(".btn-delete-category").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
            const catId = btn.getAttribute("data-id");
            if (confirm("Are you sure you want to delete this category?")) {
                const response = await fetch(
                    `/admin/delete_category/${catId}`,
                    { method: "DELETE" },
                );
                const data = await response.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            }
        });
    });

    const searchInput = document.getElementById("searchCategory");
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
            const sortVal = sortFilter ? sortFilter.value : "default";

            filteredRows = allRows.filter((row) =>
                row.textContent.toLowerCase().includes(query),
            );

            filteredRows.sort((a, b) => {
                const countA = parseInt(a.getAttribute("data-count"));
                const countB = parseInt(b.getAttribute("data-count"));
                if (sortVal === "highest") return countB - countA;
                if (sortVal === "lowest") return countA - countB;
                return (
                    parseInt(a.getAttribute("data-index")) -
                    parseInt(b.getAttribute("data-index"))
                );
            });

            // Re-append to DOM so CSS styles (nth-child) work smoothly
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
