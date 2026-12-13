
document.addEventListener("DOMContentLoaded", loadWishlist);

// ---------------- LOAD WISHLIST ----------------

async function loadWishlist() {

    const box = document.getElementById("wishlist-container");

    if (!requireLogin()) {
        return;
    }

    box.innerHTML =
        '<div class="loading">Loading wishlist...</div>';

    try {

        const products = await apiRequest("/wishlist");

        wishlistProductIds = new Set(
            (products || []).map(product => Number(product.id))
        );

        wishlistLoaded = true;

        displayWishlist(products);

    } catch (error) {

        box.innerHTML =
            '<div class="empty-state">Unable to load wishlist.</div>';

        setMessage(
            "wishlist-message",
            error.message,
            "error"
        );
    }
}

// ---------------- DISPLAY WISHLIST ----------------

function displayWishlist(products) {

    const box = document.getElementById("wishlist-container");

    box.innerHTML = "";

    if (!products || products.length === 0) {

        box.innerHTML = `

            <div class="wishlist-empty">

                <h2>Your wishlist is empty ♡</h2>

                <p>
                    You haven't saved any products yet.
                    Explore our collection and save your favourites.
                </p>

                <a href="products.html" class="btn btn-primary">
                    Explore Products
                </a>

            </div>

        `;

        return;
    }

    products.forEach(product => {

        const card = createProductCard(product);

        const addButton = card.querySelector(
            ".btn.btn-primary.full"
        );

        if (addButton) {

            addButton.textContent =
                Number(product.quantity) > 0
                    ? "Move to cart"
                    : "Out of stock";

            addButton.disabled =
                Number(product.quantity) <= 0;

            // Move wishlist product to cart
            addButton.onclick = async () => {

                addButton.disabled = true;

                try {

                    await addProductToCart(product.id);

                    await apiRequest(
                        `/wishlist/remove?productId=${product.id}`,
                        {
                            method: "DELETE"
                        }
                    );

                    wishlistProductIds.delete(
                        Number(product.id)
                    );

                    card.remove();

                    setMessage(
                        "wishlist-message",
                        "Product moved to cart successfully!",
                        "success"
                    );

                    if (
                        !box.querySelector(".product-card")
                    ) {
                        displayWishlist([]);
                    }

                } catch (error) {

                    setMessage(
                        "wishlist-message",
                        error.message,
                        "error"
                    );

                    addButton.disabled =
                        Number(product.quantity) <= 0;
                }
            };
        }

        box.appendChild(card);
    });
}
