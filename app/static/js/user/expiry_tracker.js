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

    const searchInput = document.getElementById("trackerSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const allCards = Array.from(document.querySelectorAll(".tracker-card"));

    if (categoryFilter && allCards.length > 0) {
        const categories = new Set();
        allCards.forEach((card) => {
            const catName = card.querySelector(".category").textContent.trim();
            if (catName !== "Unknown") categories.add(catName);
        });

        categories.forEach((cat) => {
            const opt = document.createElement("option");
            opt.value = cat.toLowerCase();
            opt.textContent = cat;
            categoryFilter.appendChild(opt);
        });
    }

    function filterTracker() {
        const query = searchInput ? searchInput.value.toLowerCase() : "";
        const catVal = categoryFilter ? categoryFilter.value : "all";

        allCards.forEach((card) => {
            const foodName = card
                .querySelector(".food-name")
                .textContent.toLowerCase();
            const category = card
                .querySelector(".category")
                .textContent.toLowerCase()
                .trim();

            const matchesSearch =
                foodName.includes(query) || category.includes(query);
            const matchesCat = catVal === "all" || category === catVal;

            card.style.display = matchesSearch && matchesCat ? "flex" : "none";
        });
    }

    if (searchInput) searchInput.addEventListener("input", filterTracker);
    if (categoryFilter)
        categoryFilter.addEventListener("change", filterTracker);
});
