document.addEventListener("DOMContentLoaded", () => {
    const foodModal = document.getElementById("foodModal");
    const editFoodModal = document.getElementById("editFoodModal");
    const deleteFoodModal = document.getElementById("deleteFoodModal");
    const actionModal = document.getElementById("actionModal");
    const addFoodBtn = document.getElementById("addFoodBtn");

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

    if (addFoodBtn) {
        addFoodBtn.addEventListener("click", () => {
            document.getElementById("foodPurchaseDate").valueAsDate =
                new Date();
            openModal(foodModal);
        });
    }

    const addFoodForm = document.getElementById("addFoodForm");
    if (addFoodForm) {
        addFoodForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const errorSpan = document.getElementById("foodError");
            errorSpan.textContent = "";

            const pDate = new Date(
                document.getElementById("foodPurchaseDate").value,
            );
            const eDate = new Date(
                document.getElementById("foodExpiryDate").value,
            );

            if (eDate < pDate) {
                errorSpan.textContent =
                    "Expiry date cannot be before purchase date.";
                return;
            }

            const submitBtn = document.getElementById("foodModalBtn");
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Saving...";
            submitBtn.disabled = true;

            const weightValue =
                document.getElementById("foodWeightValue").value;
            const weightUnit = document.getElementById("foodWeightUnit").value;

            const formData = new FormData();
            formData.append("name", document.getElementById("foodName").value);
            formData.append(
                "category_id",
                document.getElementById("foodCategory").value,
            );
            formData.append("weight_unit", `${weightValue} ${weightUnit}`);
            formData.append(
                "quantity",
                document.getElementById("foodQuantity").value,
            );
            formData.append(
                "purchase_date",
                document.getElementById("foodPurchaseDate").value,
            );
            formData.append(
                "expiry_date",
                document.getElementById("foodExpiryDate").value,
            );

            const imageInput = document.getElementById("foodImage");
            if (imageInput.files.length > 0) {
                formData.append("image", imageInput.files[0]);
            }

            try {
                const response = await fetch("/user/add_food", {
                    method: "POST",
                    body: formData,
                });
                const data = await response.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    errorSpan.textContent = data.message;
                }
            } catch (error) {
                errorSpan.textContent = "A network error occurred.";
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    document.querySelectorAll(".btn-edit-food").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById("editFoodId").value =
                btn.getAttribute("data-id");
            document.getElementById("editFoodName").value =
                btn.getAttribute("data-name");
            document.getElementById("editFoodCategory").value =
                btn.getAttribute("data-category");
            document.getElementById("editFoodQuantity").value =
                btn.getAttribute("data-qty");
            document.getElementById("editFoodPurchaseDate").value =
                btn.getAttribute("data-purchase");
            document.getElementById("editFoodExpiryDate").value =
                btn.getAttribute("data-expiry");

            const weightSplit = btn.getAttribute("data-weight").split(" ");
            document.getElementById("editFoodWeightValue").value =
                weightSplit[0] || "1";
            document.getElementById("editFoodWeightUnit").value =
                weightSplit[1] || "kg";

            openModal(editFoodModal);
        });
    });

    const editFoodForm = document.getElementById("editFoodForm");
    if (editFoodForm) {
        editFoodForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const errorSpan = document.getElementById("editFoodError");
            errorSpan.textContent = "";

            const pDate = new Date(
                document.getElementById("editFoodPurchaseDate").value,
            );
            const eDate = new Date(
                document.getElementById("editFoodExpiryDate").value,
            );

            if (eDate < pDate) {
                errorSpan.textContent =
                    "Expiry date cannot be before purchase date.";
                return;
            }

            const foodId = document.getElementById("editFoodId").value;
            const submitBtn = document.getElementById("editFoodModalBtn");
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Saving...";
            submitBtn.disabled = true;

            const weightValue = document.getElementById(
                "editFoodWeightValue",
            ).value;
            const weightUnit =
                document.getElementById("editFoodWeightUnit").value;

            const formData = new FormData();
            formData.append(
                "name",
                document.getElementById("editFoodName").value,
            );
            formData.append(
                "category_id",
                document.getElementById("editFoodCategory").value,
            );
            formData.append("weight_unit", `${weightValue} ${weightUnit}`);
            formData.append(
                "quantity",
                document.getElementById("editFoodQuantity").value,
            );
            formData.append(
                "purchase_date",
                document.getElementById("editFoodPurchaseDate").value,
            );
            formData.append(
                "expiry_date",
                document.getElementById("editFoodExpiryDate").value,
            );

            const imageInput = document.getElementById("editFoodImage");
            if (imageInput.files.length > 0) {
                formData.append("image", imageInput.files[0]);
            }

            try {
                const response = await fetch(`/user/update_food/${foodId}`, {
                    method: "POST",
                    body: formData,
                });
                const data = await response.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    errorSpan.textContent = data.message;
                }
            } catch (error) {
                errorSpan.textContent = "A network error occurred.";
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    let foodToDelete = null;
    document.querySelectorAll(".btn-delete-food").forEach((btn) => {
        btn.addEventListener("click", () => {
            foodToDelete = btn.getAttribute("data-id");
            openModal(deleteFoodModal);
        });
    });

    const confirmDeleteFoodBtn = document.getElementById(
        "confirmDeleteFoodBtn",
    );
    if (confirmDeleteFoodBtn) {
        confirmDeleteFoodBtn.addEventListener("click", async () => {
            if (!foodToDelete) return;
            try {
                const res = await fetch(`/user/delete_food/${foodToDelete}`, {
                    method: "DELETE",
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

    document.querySelectorAll(".btn-log-action").forEach((btn) => {
        btn.addEventListener("click", () => {
            const foodId = btn.getAttribute("data-id");
            const actionType = btn.getAttribute("data-action");
            const maxQty = btn.getAttribute("data-max");

            document.getElementById("actionFoodId").value = foodId;
            document.getElementById("actionTypeInput").value = actionType;

            const qtyInput = document.getElementById("actionQuantity");
            qtyInput.value = 1;
            qtyInput.max = maxQty;

            document.getElementById("actionMaxHelper").textContent =
                `Max quantity available: ${maxQty}`;
            document.getElementById("actionModalTitle").textContent =
                `Log as ${actionType}`;

            openModal(actionModal);
        });
    });

    const actionForm = document.getElementById("actionForm");
    if (actionForm) {
        actionForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const foodId = document.getElementById("actionFoodId").value;
            const actionType = document.getElementById("actionTypeInput").value;
            const quantity = document.getElementById("actionQuantity").value;

            try {
                const response = await fetch(`/user/log_action/${foodId}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action: actionType,
                        quantity: quantity,
                    }),
                });

                const data = await response.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (error) {
                alert("A network error occurred.");
            }
        });
    }

    const searchInput = document.getElementById("foodSearchInput");
    const categoryFilter = document.getElementById("categoryFilter");

    function filterInventory() {
        const query = searchInput ? searchInput.value.toLowerCase() : "";
        const catValue = categoryFilter ? categoryFilter.value : "all";
        const cards = document.querySelectorAll(".inventory-card");

        cards.forEach((card) => {
            const foodName = card
                .querySelector(".searchable-name")
                .textContent.toLowerCase();
            const category = card
                .querySelector(".category")
                .textContent.toLowerCase()
                .trim();

            const matchesSearch =
                foodName.includes(query) || category.includes(query);
            const matchesCat = catValue === "all" || category === catValue;

            card.style.display = matchesSearch && matchesCat ? "flex" : "none";
        });
    }

    if (searchInput) searchInput.addEventListener("input", filterInventory);
    if (categoryFilter)
        categoryFilter.addEventListener("change", filterInventory);
});
