
const API_BASE = "http://localhost:8081/api";

const PRODUCT_URL = `${API_BASE}/products`;
const LOGIN_URL = `${API_BASE}/auth/login`;
const SUMMARY_URL = `${API_BASE}/orders/admin/summary`;
const ORDERS_URL = `${API_BASE}/orders/admin/all`;

const ADMIN_TOKEN_KEY = "shopeasyAdminToken";

const $ = (id) => document.getElementById(id);

const loginSection = $("admin-login-section");
const dashboard = $("admin-dashboard");
const loginForm = $("admin-login-form");
const loginMessage = $("login-message");
const loginButton = $("admin-login-btn");
const logoutButton = $("admin-logout-btn");

const productForm = $("product-form");
const productTableBody = $("product-table-body");
const productImageUrl = $("product-image-url");
const productImagePreview = $("product-image-preview");
const formMessage = $("form-message");

let editingProductId = null;
let adminEmailAddress = "";

async function readResponse(response) {
    const text = await response.text();
    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

function errorMessage(data, fallback) {
    if (typeof data === "string" && data.trim()) return data;

    if (data && typeof data === "object") {
        return data.message || data.error || fallback;
    }

    return fallback;
}

function extractToken(data) {
    if (typeof data === "string") {
        try {
            return extractToken(JSON.parse(data));
        } catch {
            return data.replace(/^"|"$/g, "").trim();
        }
    }

    if (data && typeof data === "object") {
        return data.token || data.accessToken ||
            data.jwt || data.access_token || null;
    }

    return null;
}

async function apiRequest(
    url,
    options = {},
    token = localStorage.getItem(ADMIN_TOKEN_KEY)
) {
    const headers = { ...(options.headers || {}) };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    const data = await readResponse(response);

    if (!response.ok) {
        throw new Error(
            errorMessage(data, `Request failed (${response.status})`)
        );
    }

    return data;
}

function showMessage(element, message, type = "info") {
    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// LOGIN

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;

    if (!email || !password) {
        showMessage(loginMessage, "Enter email and password.", "error");
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Signing In...";

    try {
        const response = await fetch(LOGIN_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(errorMessage(data, "Invalid email or password."));
        }

        const token = extractToken(data);

        if (!token) {
            throw new Error("JWT token was not received from the server.");
        }

        // Verify that this account has ADMIN access.
        await apiRequest(ORDERS_URL, {}, token);

        localStorage.setItem(ADMIN_TOKEN_KEY, token);
        adminEmailAddress = email;

        loginForm.reset();
        showDashboard();

    } catch (error) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);

        showMessage(
            loginMessage,
            `Login failed: ${error.message}`,
            "error"
        );

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign In";
    }
});

// DASHBOARD

function showDashboard() {
    loginSection.hidden = true;
    dashboard.hidden = false;

    $("admin-welcome").textContent =
        "Welcome, " + (adminEmailAddress || "Admin");

    showSection("dashboard-section");

    loadDashboardSummary();
    loadProducts();
}

async function loadDashboardSummary() {
    const message = $("dashboard-message");

    try {
        const summary = await apiRequest(SUMMARY_URL);

        $("total-products").textContent = summary.totalProducts ?? 0;
        $("total-orders").textContent = summary.totalOrders ?? 0;
        $("total-customers").textContent = summary.totalCustomers ?? 0;
        $("total-revenue").textContent = formatCurrency(summary.totalRevenue);
        $("low-stock-products").textContent = summary.lowStockProducts ?? 0;

        showMessage(message, "Dashboard updated successfully.", "success");

    } catch (error) {
        showMessage(message, `Dashboard error: ${error.message}`, "error");
    }
}

$("refresh-dashboard-btn").addEventListener(
    "click",
    loadDashboardSummary
);

// NAVIGATION

function showSection(sectionId) {
    document.querySelectorAll(".content-section").forEach(section => {
        section.hidden = section.id !== sectionId;
    });

    document.querySelectorAll(".nav-link[data-section]").forEach(link => {
        link.classList.toggle("active", link.dataset.section === sectionId);
    });

    $("page-heading").textContent =
        sectionId === "products-section"
            ? "Product Management"
            : "Dashboard Overview";

    if (sectionId === "products-section") loadProducts();
}

document.querySelectorAll(".nav-link[data-section]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showSection(link.dataset.section);
    });
});

document.querySelectorAll("[data-go-section]").forEach(button => {
    button.addEventListener("click", () => {
        showSection(button.dataset.goSection);
    });
});

// IMAGE PREVIEW

productImageUrl.addEventListener("input", () => {
    const url = productImageUrl.value.trim();

    if (!url) {
        productImagePreview.hidden = true;
        productImagePreview.src = "";
        return;
    }

    productImagePreview.src = url;
    productImagePreview.hidden = false;
});

productImagePreview.addEventListener("error", () => {
    productImagePreview.hidden = true;
});

// PRODUCTS

async function loadProducts() {
    productTableBody.innerHTML =
        `<tr><td colspan="7">Loading products...</td></tr>`;

    try {
        const products = await apiRequest(PRODUCT_URL);
        displayProducts(products);
    } catch (error) {
        productTableBody.innerHTML =
            `<tr><td colspan="7">Unable to load products: ${escapeHtml(error.message)}</td></tr>`;
    }
}

function displayProducts(products) {
    productTableBody.innerHTML = "";

    if (!Array.isArray(products) || products.length === 0) {
        productTableBody.innerHTML =
            `<tr><td colspan="7">No products available.</td></tr>`;
        $("product-count").textContent = "0 products";
        return;
    }

    $("product-count").textContent = `${products.length} products`;

    products.forEach(product => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = product.id;

        const imageCell = document.createElement("td");
        const image = document.createElement("img");

        image.className = "product-thumb";
        image.src = product.imageUrl || "";
        image.alt = product.name || "Product";

        image.addEventListener("error", () => {
            image.src = "";
            image.alt = "No image";
        });

        imageCell.appendChild(image);

        const nameCell = document.createElement("td");
        nameCell.innerHTML = `
            <strong>${escapeHtml(product.name)}</strong>
            <small class="description-text">
                ${escapeHtml(product.description || "")}
            </small>
        `;

        const priceCell = document.createElement("td");
        priceCell.textContent = formatCurrency(product.price);

        const stockCell = document.createElement("td");
        stockCell.textContent = product.quantity ?? 0;

        if (Number(product.quantity) <= 5) {
            stockCell.className = "low-stock-cell";
        }

        const categoryCell = document.createElement("td");
        categoryCell.textContent = product.category || "-";

        const actionCell = document.createElement("td");
        actionCell.className = "action-cell";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "small-btn edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editProduct(product));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "small-btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteProduct(product.id));

        actionCell.append(editButton, deleteButton);

        row.append(
            idCell, imageCell, nameCell, priceCell,
            stockCell, categoryCell, actionCell
        );

        productTableBody.appendChild(row);
    });
}

// ADD / UPDATE

productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const product = {
        name: $("product-name").value.trim(),
        description: $("product-description").value.trim(),
        price: Number($("product-price").value),
        quantity: Number($("product-quantity").value),
        category: $("product-category").value,
        imageUrl: $("product-image-url").value.trim()
    };

    if (
        !product.name ||
        !product.description ||
        !product.category ||
        !product.imageUrl ||
        !Number.isFinite(product.price) ||
        product.price <= 0 ||
        !Number.isInteger(product.quantity) ||
        product.quantity < 0
    ) {
        showMessage(formMessage, "Please enter valid product details.", "error");
        return;
    }

    const saveButton = $("save-btn");
    saveButton.disabled = true;

    try {
        const isEditing = editingProductId !== null;

        const url = isEditing
            ? `${PRODUCT_URL}/${editingProductId}`
            : PRODUCT_URL;

        await apiRequest(url, {
            method: isEditing ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(product)
        });

        showMessage(
            formMessage,
            isEditing ? "Product updated successfully!" : "Product added successfully!",
            "success"
        );

        resetProductForm();
        await loadProducts();
        await loadDashboardSummary();

    } catch (error) {
        showMessage(formMessage, `Product operation failed: ${error.message}`, "error");

    } finally {
        saveButton.disabled = false;
    }
});

// EDIT

function editProduct(product) {
    editingProductId = product.id;

    $("product-name").value = product.name || "";
    $("product-description").value = product.description || "";
    $("product-price").value = product.price ?? "";
    $("product-quantity").value = product.quantity ?? "";
    $("product-category").value = product.category || "";
    $("product-image-url").value = product.imageUrl || "";

    productImagePreview.src = product.imageUrl || "";
    productImagePreview.hidden = !product.imageUrl;

    $("form-title").textContent = `Edit Product #${product.id}`;
    $("save-btn").textContent = "Update Product";
    $("cancel-btn").hidden = false;

    showMessage(formMessage, `Editing product #${product.id}`, "info");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// DELETE

async function deleteProduct(id) {
    if (!confirm(`Are you sure you want to delete product #${id}?`)) return;

    try {
        await apiRequest(`${PRODUCT_URL}/${id}`, { method: "DELETE" });

        showMessage(formMessage, "Product deleted successfully.", "success");

        if (editingProductId === id) resetProductForm();

        await loadProducts();
        await loadDashboardSummary();

    } catch (error) {
        showMessage(formMessage, `Delete failed: ${error.message}`, "error");
    }
}

// RESET FORM

function resetProductForm() {
    productForm.reset();
    editingProductId = null;

    productImagePreview.src = "";
    productImagePreview.hidden = true;

    $("form-title").textContent = "Add New Product";
    $("save-btn").textContent = "Add Product";
    $("cancel-btn").hidden = true;
}

$("cancel-btn").addEventListener("click", () => {
    resetProductForm();
    showMessage(formMessage, "Editing cancelled.", "info");
});

$("refresh-btn").addEventListener("click", loadProducts);

// LOGOUT

logoutButton.addEventListener("click", () => {
    if (!confirm("Are you sure you want to logout?")) return;

    localStorage.removeItem(ADMIN_TOKEN_KEY);
    adminEmailAddress = "";

    dashboard.hidden = true;
    loginSection.hidden = false;

    loginForm.reset();
    resetProductForm();

    $("total-products").textContent = "--";
    $("total-orders").textContent = "--";
    $("total-customers").textContent = "--";
    $("total-revenue").textContent = "--";
    $("low-stock-products").textContent = "--";

    showMessage(loginMessage, "You have logged out successfully.", "success");
});

// INITIAL PAGE LOAD

document.addEventListener("DOMContentLoaded", () => {
    // Always display login form when admin.html is opened.
    // Existing admin session is cleared intentionally.
    localStorage.removeItem(ADMIN_TOKEN_KEY);

    dashboard.hidden = true;
    loginSection.hidden = false;
});
