document.addEventListener("DOMContentLoaded", () => {
    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    document.querySelectorAll(".close-modal").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            closeModal(e.target.closest(".modal-overlay"));
        });
    });

    const addUserBtn = document.querySelector(".add-user-btn");
    const addUserModal = document.getElementById("addUserModal");
    if (addUserBtn && addUserModal) {
        addUserBtn.addEventListener("click", () => openModal(addUserModal));
    }

    const viewBtns = document.querySelectorAll(".btn-view-user");
    const viewActiveUserModal = document.getElementById("viewActiveUserModal");
    const viewInactiveUserModal = document.getElementById(
        "viewInactiveUserModal",
    );

    viewBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            const name = btn.getAttribute("data-name");
            const email = btn.getAttribute("data-email") || btn.dataset.email;
            const role = btn.getAttribute("data-role");
            const status = btn.getAttribute("data-status");

            let targetModal;

            if (status === "active") {
                targetModal = viewActiveUserModal;
                const deactivateBtn =
                    targetModal.querySelector(".btn-deactivate");
                if (deactivateBtn) deactivateBtn.setAttribute("data-id", id);
            } else {
                targetModal = viewInactiveUserModal;
                const activateBtn = targetModal.querySelector(".btn-activate");
                if (activateBtn) activateBtn.setAttribute("data-id", id);
            }

            if (targetModal) {
                targetModal.querySelector("input[name='user_id']").value = id;
                targetModal.querySelector("input[name='full_name']").value =
                    name;
                targetModal.querySelector("input[name='email']").value = email;
                targetModal.querySelector("input[name='password']").value = "";
                targetModal.querySelector("select[name='role']").value = role;

                openModal(targetModal);
            }
        });
    });

    const handleEditUserSubmit = async (e) => {
        e.preventDefault();
        const form = e.target;
        const userId = form.querySelector("input[name='user_id']").value;
        const submitBtn = form.querySelector("button[type='submit']");

        const originalText = submitBtn.textContent;
        submitBtn.textContent = "Saving...";
        submitBtn.disabled = true;

        const formData = new FormData(form);

        try {
            const response = await fetch(`/admin/update_user/${userId}`, {
                method: "POST",
                body: formData,
            });

            const data = await response.json();

            if (data.success) {
                window.location.reload();
            } else {
                alert(data.message);
            }
        } catch (error) {
            alert("A network error occurred while updating the user.");
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    };

    const editActiveUserForm = document.getElementById("editActiveUserForm");
    if (editActiveUserForm)
        editActiveUserForm.addEventListener("submit", handleEditUserSubmit);

    const editInactiveUserForm = document.getElementById(
        "editInactiveUserForm",
    );
    if (editInactiveUserForm)
        editInactiveUserForm.addEventListener("submit", handleEditUserSubmit);

    const toggleStatus = async (userId) => {
        try {
            const response = await fetch(
                `/admin/toggle_user_status/${userId}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                },
            );

            const data = await response.json();

            if (data.success) {
                window.location.reload();
            } else {
                alert(data.message);
            }
        } catch (error) {
            alert("A network error occurred.");
        }
    };

    document.querySelectorAll(".btn-deactivate").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const userId = e.target.getAttribute("data-id");
            if (userId) toggleStatus(userId);
        });
    });

    document.querySelectorAll(".btn-activate").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const userId = e.target.getAttribute("data-id");
            if (userId) toggleStatus(userId);
        });
    });

    const searchInput = document.getElementById("searchInput");
    const roleFilter = document.getElementById("roleFilter");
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
            const roleVal = roleFilter ? roleFilter.value : "all";
            const statusVal = statusFilter ? statusFilter.value : "all";

            filteredRows = allRows.filter((row) => {
                const matchesSearch = row.textContent
                    .toLowerCase()
                    .includes(query);
                const matchesRole =
                    roleVal === "all" ||
                    row.getAttribute("data-role") === roleVal;
                const matchesStatus =
                    statusVal === "all" ||
                    row.getAttribute("data-status") === statusVal;
                return matchesSearch && matchesRole && matchesStatus;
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
        if (roleFilter) roleFilter.addEventListener("change", applyFilters);
        if (statusFilter) statusFilter.addEventListener("change", applyFilters);
        renderTable();
    }

    const addUserForm = document.getElementById("addUserForm");
    if (addUserForm) {
        addUserForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const submitBtn = addUserForm.querySelector(
                "button[type='submit']",
            );
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Adding...";
            submitBtn.disabled = true;

            const formData = new FormData(addUserForm);

            try {
                const response = await fetch("/admin/add_user", {
                    method: "POST",
                    body: formData,
                });
                const data = await response.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (error) {
                alert("A network error occurred.");
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});
