
let allProducts = [];
let searchResults = [];
let searchRequestNumber = 0;

document.addEventListener("DOMContentLoaded", async () => {

    const search = document.getElementById("product-search");
    const category = document.getElementById("category-filter");
    const sort = document.getElementById("sort-filter");

    search.addEventListener("input", searchProducts);
    category.addEventListener("change", renderProducts);
    sort.addEventListener("change", renderProducts);

    try {
        // Load all products once to populate category options.
        allProducts = await apiRequest("/products");

        const categories = [
            ...new Set(
                allProducts
                    .map(product => product.category)
                    .filter(Boolean)
            )
        ].sort();

        categories.forEach(categoryName => {
            const option = document.createElement("option");
            option.value = categoryName;
            option.textContent = categoryName;
            category.appendChild(option);
        });

        // Support category selection from URL.
        const chosenCategory =
            new URLSearchParams(location.search).get("category");

        if (chosenCategory) {
            category.value = chosenCategory;
        }

        await searchProducts();

    } catch (error) {
        setMessage(
            "products-message",
            "Unable to load products: " + error.message,
            "error"
        );
    }
});

// Search products using backend API.
async function searchProducts() {

    const search = document.getElementById("product-search");
    const keyword = search.value.trim();

    const currentRequest = ++searchRequestNumber;

    const box = document.getElementById("products-container");

    box.innerHTML = '<div class="loading">Searching products...</div>';

    try {

        const url =
            "/products/search?keyword=" +
            encodeURIComponent(keyword);

        const results = await apiRequest(url);

        // Ignore older responses if a newer search has started.
        if (currentRequest !== searchRequestNumber) {
            return;
        }

        searchResults = Array.isArray(results) ? results : [];

        renderProducts();

        setMessage(
            "products-message",
            `${searchResults.length} product(s) found.`,
            "success"
        );

    } catch (error) {

        if (currentRequest !== searchRequestNumber) {
            return;
        }

        box.innerHTML =
            '<div class="empty-state">Unable to search products. Please try again.</div>';

        setMessage(
            "products-message",
            "Search failed: " + error.message,
            "error"
        );
    }
}

// Apply category filter and sorting to backend search results.
function renderProducts() {

    const box = document.getElementById("products-container");

    if (!box) {
        return;
    }

    const category =
        document.getElementById("category-filter").value;

    const sort =
        document.getElementById("sort-filter").value;

    let products = searchResults.filter(product =>
        !category || product.category === category
    );

    if (sort === "low") {
        products.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        products.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
        products.sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
        );
    }

    box.innerHTML = "";

    if (products.length === 0) {
        box.innerHTML =
            '<div class="empty-state">No matching products found.</div>';
        return;
    }

    products.forEach(product => {
        box.appendChild(createProductCard(product));
    });
}
