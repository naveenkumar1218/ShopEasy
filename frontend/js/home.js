
document.addEventListener("DOMContentLoaded", loadFeaturedProducts);

async function loadFeaturedProducts() {

    const box = document.getElementById("featured-products");

    if (!box) return;

    try {

        const products = await apiRequest("/products");

        box.innerHTML = "";

        if (!products.length) {

            box.innerHTML =
                '<p class="empty-state">No products available yet.</p>';

            return;
        }

        products.slice(0, 4).forEach(product => {

            box.appendChild(createProductCard(product));

        });

    } catch (error) {

        box.textContent =
            "Could not load products: " + error.message;
    }
}

// ---------------- PRODUCT CARD ----------------

function createProductCard(p) {

    const card = document.createElement("article");

    card.className = "product-card";

    // Product image
    const media = document.createElement("a");

    media.className = "product-media";

    media.href = "product-details.html?id=" + p.id;

    if (p.imageUrl) {

        const img = document.createElement("img");

        img.src = p.imageUrl;

        img.alt = p.name;

        img.onerror = () => {
            media.textContent = "🛍️";
        };

        media.appendChild(img);

    } else {

        media.textContent = "🛍️";
    }

    // Wishlist heart
    const wishlistButton = createWishlistButton(p);

    // Product category
    const cat = document.createElement("span");

    cat.className = "product-category";

    cat.textContent = p.category || "ShopEasy";

    // Product name
    const name = document.createElement("h3");

    name.textContent = p.name;

    // Product description
    const desc = document.createElement("p");

    desc.className = "product-description";

    desc.textContent = p.description || "";

    // Product footer
    const foot = document.createElement("div");

    foot.className = "product-card-foot";

    const price = document.createElement("strong");

    price.textContent = money(p.price);

    const view = document.createElement("a");

    view.className = "small-link";

    view.href = media.href;

    view.textContent = "View details →";

    foot.append(price, view);

    card.append(
        media,
        wishlistButton,
        cat,
        name,
        desc,
        foot
    );

    // Add to cart button
    const add = document.createElement("button");

    add.className = "btn btn-primary full";

    add.textContent =
        Number(p.quantity) > 0
            ? "Add to cart"
            : "Out of stock";

    add.disabled = Number(p.quantity) <= 0;

    add.onclick = async () => {

        try {

            await addProductToCart(p.id);

            setMessage(
                "home-message",
                "Added to cart!",
                "success"
            );

        } catch (error) {

            alert(error.message);
        }
    };

    card.append(add);

    return card;
}
