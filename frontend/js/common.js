
const API = "http://localhost:8081/api";

const CUSTOMER_TOKEN_KEY = "shopeasyCustomerToken";
const ADMIN_TOKEN_KEY = "shopeasyAdminToken";

// ---------------- CUSTOMER TOKEN ----------------

function getCustomerToken() {
    return localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

// ---------------- MONEY FORMAT ----------------

function money(v) {
    return "₹" + Number(v || 0).toLocaleString("en-IN");
}

// ---------------- API REQUEST ----------------

async function apiRequest(path, options = {}, token = getCustomerToken()) {

    const headers = { ...(options.headers || {}) };

    if (token) {
        headers.Authorization = "Bearer " + token;
    }

    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(
        path.startsWith("http") ? path : API + path,
        {
            ...options,
            headers
        }
    );

    const raw = await response.text();

    let data = raw;

    try {
        data = raw ? JSON.parse(raw) : null;
    } catch {
        // Keep original response text.
    }

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.error ||
            (typeof data === "string"
                ? data
                : "Request failed (" + response.status + ")")
        );
    }

    return data;
}

// ---------------- MESSAGE ----------------

function setMessage(id, msg, type = "info") {

    const el = typeof id === "string"
        ? document.getElementById(id)
        : id;

    if (el) {
        el.textContent = msg;
        el.className = "message " + type;
    }
}

// ---------------- CUSTOMER LOGIN CHECK ----------------

function requireLogin() {

    if (!getCustomerToken()) {
        location.href = "login.html";
        return false;
    }

    return true;
}

// ---------------- WISHLIST DATA ----------------

let wishlistProductIds = new Set();
let wishlistLoaded = false;
let wishlistLoading = null;

async function loadWishlistIds() {

    if (!getCustomerToken()) {
        wishlistProductIds = new Set();
        wishlistLoaded = false;
        return;
    }

    if (wishlistLoaded) {
        return;
    }

    if (wishlistLoading) {
        return wishlistLoading;
    }

    wishlistLoading = (async () => {

        try {

            const products = await apiRequest("/wishlist");

            wishlistProductIds = new Set(
                (products || []).map(product => Number(product.id))
            );

            wishlistLoaded = true;

        } catch (error) {

            console.error("Wishlist loading failed:", error);

        } finally {

            wishlistLoading = null;
        }

    })();

    return wishlistLoading;
}

// ---------------- UPDATE WISHLIST HEART ----------------

function updateWishlistButton(button, productId) {

    const saved = wishlistProductIds.has(Number(productId));

    button.textContent = saved ? "♥" : "♡";

    button.classList.toggle("active", saved);

    button.title = saved
        ? "Remove from wishlist"
        : "Add to wishlist";

    button.setAttribute("aria-label", button.title);
}

// ---------------- CREATE WISHLIST BUTTON ----------------

function createWishlistButton(product) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "wishlist-btn";
    button.textContent = "♡";
    button.title = "Add to wishlist";

    if (getCustomerToken()) {

        loadWishlistIds().then(() => {
            updateWishlistButton(button, product.id);
        });
    }

    button.addEventListener("click", async () => {

        if (!requireLogin()) {
            return;
        }

        button.disabled = true;

        try {

            await loadWishlistIds();

            const productId = Number(product.id);

            if (wishlistProductIds.has(productId)) {

                await apiRequest(
                    `/wishlist/remove?productId=${productId}`,
                    {
                        method: "DELETE"
                    }
                );

                wishlistProductIds.delete(productId);

                updateWishlistButton(button, productId);

                // Remove card immediately on wishlist page.
                if (location.pathname.endsWith("wishlist.html")) {

                    const card = button.closest(".product-card");

                    card?.remove();

                    const box = document.getElementById(
                        "wishlist-container"
                    );

                    if (
                        box &&
                        !box.querySelector(".product-card")
                    ) {
                        displayWishlist([]);
                    }
                }

            } else {

                await apiRequest(
                    `/wishlist/add?productId=${productId}`,
                    {
                        method: "POST"
                    }
                );

                wishlistProductIds.add(productId);

                updateWishlistButton(button, productId);
            }

        } catch (error) {

            alert(error.message);

        } finally {

            button.disabled = false;
        }
    });

    return button;
}

// ---------------- HEADER ----------------

function renderHeader() {

    const host = document.getElementById("site-header");

    if (!host) return;

    const logged = !!getCustomerToken();

    const currentPage = location.pathname.split("/").pop();

    const isHomePage =
        currentPage === "" ||
        currentPage === "index.html";

    host.innerHTML = `
        <div class="top-strip">
            A little something for every day · Welcome to ShopEasy
        </div>

        <header class="navbar">

            <a class="logo" href="index.html">
                <span class="logo-mark">S</span>
                ShopEasy
            </a>

            <nav id="main-nav">

                <a href="index.html">Home</a>

                <a href="products.html">Shop</a>

                <a href="wishlist.html">Wishlist ♡</a>

                <a href="my-orders.html">My Orders</a>

            </nav>

            <div class="nav-actions">

                ${
                    isHomePage
                    ? '<a class="nav-text admin-login-link" href="admin.html">Admin Login</a>'
                    : ''
                }

                ${
                    logged
                    ? '<button id="logout-btn" class="nav-text" type="button">Customer Logout</button>'
                    : '<a class="nav-text" href="login.html">Login</a>'
                }

                <a class="cart-pill" href="cart.html">
                    🛒 Cart <b id="header-cart-count">0</b>
                </a>

                <button
                    id="menu-btn"
                    class="menu-btn"
                    type="button"
                    aria-label="Open menu">
                    ☰
                </button>

            </div>

        </header>
    `;

    // Mobile menu
    document.getElementById("menu-btn")?.addEventListener("click", () => {

        document.getElementById("main-nav").classList.toggle("show");

    });

    // Customer logout
    document.getElementById("logout-btn")?.addEventListener("click", () => {

        localStorage.removeItem(CUSTOMER_TOKEN_KEY);

        wishlistProductIds = new Set();
        wishlistLoaded = false;

        location.href = "index.html";
    });

    updateCartCount();
}

// ---------------- CART COUNT ----------------

async function updateCartCount() {

    const el = document.getElementById("header-cart-count");

    if (!el) return;

    if (!getCustomerToken()) {
        el.textContent = "0";
        return;
    }

    try {

        const cart = await apiRequest("/cart");

        el.textContent = (cart.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

    } catch {

        el.textContent = "0";
    }
}

// ---------------- ADD TO CART ----------------

async function addProductToCart(id, qty = 1) {

    if (!requireLogin()) {
        return;
    }

    await apiRequest(
        `/cart/add?productId=${encodeURIComponent(id)}&quantity=${encodeURIComponent(qty)}`,
        {
            method: "POST"
        }
    );

    await updateCartCount();
}

// ---------------- WISHLIST STYLES ----------------

function addWishlistStyles() {

    if (document.getElementById("wishlist-dynamic-styles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "wishlist-dynamic-styles";

    style.textContent = `

        .product-card {
            position: relative;
        }

        .wishlist-btn {
            position: absolute;
            top: 14px;
            right: 14px;
            z-index: 5;
            width: 40px;
            height: 40px;
            border: none;
            border-radius: 50%;
            background: white;
            color: #5b55e7;
            font-size: 27px;
            line-height: 1;
            cursor: pointer;
            box-shadow: 0 3px 12px rgba(0,0,0,.12);
            transition: .2s ease;
        }

        .wishlist-btn:hover {
            transform: scale(1.1);
        }

        .wishlist-btn.active {
            color: #e63968;
        }

        .wishlist-btn:disabled {
            opacity: .6;
            cursor: wait;
        }

        .wishlist-page {
            padding-bottom: 50px;
        }

        .wishlist-heading {
            margin: 25px 0;
        }

        .wishlist-empty {
            text-align: center;
            padding: 55px 20px;
            background: #f8f7ff;
            border-radius: 16px;
            grid-column: 1 / -1;
        }

        .wishlist-empty h2 {
            margin-bottom: 10px;
        }

        .wishlist-empty a {
            display: inline-block;
            margin-top: 15px;
        }

    `;

    document.head.appendChild(style);
}

// ---------------- FOOTER ----------------

function renderFooter() {

    const el = document.getElementById("site-footer");

    if (!el) return;

    el.innerHTML = `

        <footer class="footer">

            <div>

                <a class="logo footer-logo" href="index.html">
                    <span class="logo-mark">S</span>
                    ShopEasy
                </a>

                <p>
                    Discover products you'll love.
                    Simple, convenient shopping for everyday life.
                </p>

            </div>

            <div>

                <h4>Explore</h4>

                <a href="index.html">Home</a>

                <a href="products.html">Products</a>

                <a href="cart.html">Shopping cart</a>

                <a href="wishlist.html">Wishlist</a>

            </div>

            <div>

                <h4>Your account</h4>

                <a href="login.html">Login</a>

                <a href="register.html">Register</a>

                <a href="my-orders.html">My orders</a>

            </div>

            <div class="copyright">
                © ${new Date().getFullYear()} ShopEasy. All rights reserved.
            </div>

        </footer>
    `;
}

// ---------------- INITIALIZE ----------------

document.addEventListener("DOMContentLoaded", () => {

    addWishlistStyles();

    renderHeader();

    renderFooter();

});
