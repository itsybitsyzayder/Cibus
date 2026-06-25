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

    const searchInput = document.getElementById("logSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const tableBody = document.getElementById("wasteLogsTableBody");
    const prevBtn = document.querySelector(".pagination .prev-btn");
    const nextBtn = document.querySelector(".pagination .next-btn");
    const pageInfo = document.querySelector(".pagination .page-info");

    if (tableBody) {
        let rowsPerPage = 10;
        let currentPage = 1;
        const allRows = Array.from(tableBody.querySelectorAll("tr.log-row"));
        let filteredRows = [...allRows];

        if (categoryFilter && allRows.length > 0) {
            const categories = new Set(
                allRows.map((row) =>
                    row.querySelector(".food-category").textContent.trim(),
                ),
            );
            categories.forEach((cat) => {
                const opt = document.createElement("option");
                opt.value = cat.toLowerCase();
                opt.textContent = cat;
                categoryFilter.appendChild(opt);
            });
        }

        function renderTable() {
            if (allRows.length === 0) return;
            const totalPages =
                Math.ceil(filteredRows.length / rowsPerPage) || 1;
            if (currentPage > totalPages) currentPage = totalPages;
            if (currentPage < 1) currentPage = 1;

            allRows.forEach((row) => (row.style.display = "none"));
            const start = (currentPage - 1) * rowsPerPage;
            const end = start + rowsPerPage;
            filteredRows
                .slice(start, end)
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
            const catVal = categoryFilter ? categoryFilter.value : "all";

            filteredRows = allRows.filter((row) => {
                const foodName =
                    row
                        .querySelector(".food-name")
                        ?.textContent.toLowerCase() || "";
                const category =
                    row
                        .querySelector(".food-category")
                        ?.textContent.toLowerCase() || "";

                const matchesSearch =
                    foodName.includes(query) || category.includes(query);
                const matchesCat = catVal === "all" || category === catVal;

                return matchesSearch && matchesCat;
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
                if (
                    currentPage < Math.ceil(filteredRows.length / rowsPerPage)
                ) {
                    currentPage++;
                    renderTable();
                }
            });
        if (searchInput) searchInput.addEventListener("input", applyFilters);
        if (categoryFilter)
            categoryFilter.addEventListener("change", applyFilters);

        renderTable();
    }
});
