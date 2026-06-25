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

    const addTipModal = document.getElementById("addTipModal");
    const openAddTipBtn = document.getElementById("openAddTipModal");
    if (openAddTipBtn)
        openAddTipBtn.addEventListener("click", () => openModal(addTipModal));

    const addArticleModal = document.getElementById("addArticleModal");
    const openAddArticleBtn = document.getElementById("openAddArticleModal");
    if (openAddArticleBtn)
        openAddArticleBtn.addEventListener("click", () =>
            openModal(addArticleModal),
        );

    const addTipForm = document.getElementById("addTipForm");
    if (addTipForm) {
        addTipForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = document.getElementById("tipTitle").value;
            const desc = document.getElementById("tipDesc").value;

            try {
                const res = await fetch("/admin/add_tip", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: title, description: desc }),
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
        });
    }

    const addArticleForm = document.getElementById("addArticleForm");
    if (addArticleForm) {
        addArticleForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const payload = {
                title: document.getElementById("articleTitle").value,
                category: document.getElementById("articleCategory").value,
                content: document.getElementById("articleContent").value,
                status: document.getElementById("articleStatus").value,
            };

            try {
                const res = await fetch("/admin/add_article", {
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
        });
    }

    document.querySelectorAll(".btn-edit-article").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("editArticleId").value =
                btn.getAttribute("data-id");
            document.getElementById("editArticleTitle").value =
                btn.getAttribute("data-title");
            document.getElementById("editArticleCategory").value =
                btn.getAttribute("data-category");
            document.getElementById("editArticleStatus").value =
                btn.getAttribute("data-status");
            document.getElementById("editArticleContent").value =
                btn.getAttribute("data-content");
            openModal(document.getElementById("editArticleModal"));
        });
    });

    const editArticleForm = document.getElementById("editArticleForm");
    if (editArticleForm) {
        editArticleForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const articleId = document.getElementById("editArticleId").value;
            const payload = {
                title: document.getElementById("editArticleTitle").value,
                category: document.getElementById("editArticleCategory").value,
                status: document.getElementById("editArticleStatus").value,
                content: document.getElementById("editArticleContent").value,
            };

            try {
                const res = await fetch(`/admin/update_article/${articleId}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                if (data.success) window.location.reload();
            } catch (err) {
                alert("Network error.");
            }
        });
    }

    document.querySelectorAll(".btn-delete-article").forEach((btn) => {
        btn.addEventListener("click", async () => {
            if (confirm("Delete this article?")) {
                const res = await fetch(
                    `/admin/delete_article/${btn.dataset.id}`,
                    { method: "DELETE" },
                );
                if ((await res.json()).success) window.location.reload();
            }
        });
    });

    document.querySelectorAll(".btn-edit-tip").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("editTipId").value =
                btn.getAttribute("data-id");
            document.getElementById("editTipTitle").value =
                btn.getAttribute("data-title");
            document.getElementById("editTipDesc").value =
                btn.getAttribute("data-desc");
            openModal(document.getElementById("editTipModal"));
        });
    });

    const editTipForm = document.getElementById("editTipForm");
    if (editTipForm) {
        editTipForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const tipId = document.getElementById("editTipId").value;
            const payload = {
                title: document.getElementById("editTipTitle").value,
                description: document.getElementById("editTipDesc").value,
            };

            try {
                const res = await fetch(`/admin/update_tip/${tipId}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                if (data.success) window.location.reload();
            } catch (err) {
                alert("Network error.");
            }
        });
    }

    document.querySelectorAll(".btn-delete-tip").forEach((btn) => {
        btn.addEventListener("click", async () => {
            if (confirm("Are you sure you want to delete this tip?")) {
                const tipId = btn.getAttribute("data-id");
                try {
                    const res = await fetch(`/admin/delete_tip/${tipId}`, {
                        method: "DELETE",
                    });
                    const data = await res.json();
                    if (data.success) window.location.reload();
                } catch (err) {
                    alert("Network error.");
                }
            }
        });
    });

    const searchInputs = document.querySelectorAll(".search-wrapper input");
    if (searchInputs[0]) {
        searchInputs[0].addEventListener("input", (e) => {
            const q = e.target.value.toLowerCase();
            document.querySelectorAll("table tbody tr").forEach((row) => {
                row.style.display = row.textContent.toLowerCase().includes(q)
                    ? ""
                    : "none";
            });
        });
    }
    if (searchInputs[1]) {
        searchInputs[1].addEventListener("input", (e) => {
            const q = e.target.value.toLowerCase();
            document
                .querySelectorAll(".tips-grid .tip-card")
                .forEach((card) => {
                    card.style.display = card.textContent
                        .toLowerCase()
                        .includes(q)
                        ? "flex"
                        : "none";
                });
        });
    }

    const searchArticle = document.getElementById("searchArticle");
    const statusFilter = document.getElementById("statusFilter");
    const articleTableBody = document.querySelector("table tbody");
    const articlePagination = document.getElementById("articlePagination");
    const prevBtn = articlePagination
        ? articlePagination.querySelector(".prev-btn")
        : null;
    const nextBtn = articlePagination
        ? articlePagination.querySelector(".next-btn")
        : null;
    const pageInfo = articlePagination
        ? articlePagination.querySelector(".page-info")
        : null;

    if (articleTableBody) {
        let rowsPerPage = 10;
        let currentPage = 1;
        let allRows = Array.from(
            articleTableBody.querySelectorAll("tr"),
        ).filter((row) => !row.querySelector("td[colspan]"));
        let filteredRows = [...allRows];

        function renderTable() {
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
            const query = searchArticle
                ? searchArticle.value.toLowerCase()
                : "";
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

        if (searchArticle)
            searchArticle.addEventListener("input", applyFilters);
        if (statusFilter) statusFilter.addEventListener("change", applyFilters);

        renderTable();
    }
});
