
const API_BASE = "http://localhost:8081/api";
const ORDERS_URL = `${API_BASE}/orders/admin/all`;
const ADMIN_TOKEN_KEY = "shopeasyAdminToken";

const ordersPage = document.getElementById("orders-page");
const loginRequired = document.getElementById("orders-login-required");
const ordersBody = document.getElementById("admin-orders-body");
const ordersMessage = document.getElementById("orders-message");

let allOrders = [];

async function readResponse(response) {
    const text = await response.text();
    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

function getErrorMessage(data, fallback) {
    if (typeof data === "string" && data.trim()) return data;

    if (data && typeof data === "object") {
        return data.message || data.error || fallback;
    }

    return fallback;
}

async function apiRequest(url, options = {}) {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);

    const response = await fetch(url, {
        ...options,
        headers: {
            ...(options.headers || {}),
            Authorization: `Bearer ${token}`
        }
    });

    const data = await readResponse(response);

    if (!response.ok) {
        throw new Error(getErrorMessage(data, `Request failed (${response.status})`));
    }

    return data;
}

function showMessage(message, type = "info") {
    ordersMessage.textContent = message;
    ordersMessage.className = `message ${type}`;
}

function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

function formatDate(dateValue) {
    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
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

// ---------------- INITIAL PAGE CHECK ----------------

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);

    if (!token) {
        loginRequired.hidden = false;
        ordersPage.hidden = true;
        return;
    }

    try {
        // Verify token is still valid and has ADMIN permission.
        await apiRequest(ORDERS_URL);

        loginRequired.hidden = true;
        ordersPage.hidden = false;

        await loadOrders();

    } catch (error) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);

        loginRequired.hidden = false;
        ordersPage.hidden = true;
    }
});

// ---------------- LOAD ORDERS ----------------

async function loadOrders() {
    ordersBody.innerHTML =
        `<tr><td colspan="7">Loading orders...</td></tr>`;

    showMessage("Loading customer orders...", "info");

    try {
        const orders = await apiRequest(ORDERS_URL);

        if (!Array.isArray(orders)) {
            throw new Error("Unexpected orders response from server.");
        }

        allOrders = orders;

        updateOrderStatistics();
        applyOrderFilters();

        showMessage(`${allOrders.length} order(s) loaded successfully.`, "success");

    } catch (error) {
        ordersBody.innerHTML =
            `<tr><td colspan="7">Unable to load orders.</td></tr>`;

        showMessage(error.message, "error");
    }
}

// ---------------- ORDER STATISTICS ----------------

function updateOrderStatistics() {
    document.getElementById("orders-total-count").textContent =
        allOrders.length;

    document.getElementById("orders-placed-count").textContent =
        allOrders.filter(order => order.orderStatus === "PLACED").length;

    document.getElementById("orders-shipped-count").textContent =
        allOrders.filter(order => order.orderStatus === "SHIPPED").length;

    document.getElementById("orders-delivered-count").textContent =
        allOrders.filter(order => order.orderStatus === "DELIVERED").length;
}

// ---------------- SEARCH AND FILTER ----------------

document.getElementById("order-search").addEventListener("input", applyOrderFilters);
document.getElementById("order-status-filter").addEventListener("change", applyOrderFilters);

function applyOrderFilters() {
    const searchText = document.getElementById("order-search")
        .value.trim().toLowerCase();

    const selectedStatus = document.getElementById("order-status-filter").value;

    const filteredOrders = allOrders.filter(order => {
        const matchesStatus =
            selectedStatus === "ALL" ||
            order.orderStatus === selectedStatus;

        const itemNames = (order.items || [])
            .map(item => item.productName || "")
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            String(order.orderId).includes(searchText) ||
            itemNames.includes(searchText);

        return matchesStatus && matchesSearch;
    });

    displayOrders(filteredOrders);
}

// ---------------- DISPLAY ORDERS ----------------

function displayOrders(orders) {
    ordersBody.innerHTML = "";

    if (orders.length === 0) {
        ordersBody.innerHTML =
            `<tr><td colspan="7">No matching orders found.</td></tr>`;
        return;
    }

    orders.forEach(order => {
        const row = document.createElement("tr");

        const orderCell = document.createElement("td");
        orderCell.innerHTML =
            `<strong>#${escapeHtml(order.orderId)}</strong>`;

        const itemsCell = document.createElement("td");
        const itemCount = (order.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0), 0
        );
        itemsCell.textContent = `${itemCount} item(s)`;

        const amountCell = document.createElement("td");
        amountCell.textContent = formatCurrency(order.totalAmount);

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(order.createdAt);

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className =
            `status-badge status-${String(order.orderStatus || "").toLowerCase()}`;
        statusBadge.textContent = order.orderStatus || "UNKNOWN";
        statusCell.appendChild(statusBadge);

        const updateCell = document.createElement("td");

        const statusSelect = document.createElement("select");
        statusSelect.className = "status-select";

        const allowedStatuses = ["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"];

        allowedStatuses.forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            option.selected = status === order.orderStatus;
            statusSelect.appendChild(option);
        });

        if (order.orderStatus === "CANCELLED") {
            statusSelect.disabled = true;
        }

        const updateButton = document.createElement("button");
        updateButton.type = "button";
        updateButton.className = "small-btn update-status-btn";
        updateButton.textContent = "Update";
        updateButton.disabled = statusSelect.disabled;

        updateButton.addEventListener("click", () => {
            updateOrderStatus(order.orderId, statusSelect.value);
        });

        updateCell.append(statusSelect, updateButton);

        const detailsCell = document.createElement("td");
        const detailsButton = document.createElement("button");
        detailsButton.type = "button";
        detailsButton.className = "small-btn details-btn";
        detailsButton.textContent = "View";
        detailsButton.addEventListener("click", () => showOrderDetails(order));

        detailsCell.appendChild(detailsButton);

        row.append(
            orderCell,
            itemsCell,
            amountCell,
            dateCell,
            statusCell,
            updateCell,
            detailsCell
        );

        ordersBody.appendChild(row);
    });
}

// ---------------- ORDER DETAILS ----------------

function showOrderDetails(order) {
    const panel = document.getElementById("order-details-panel");
    const itemsBody = document.getElementById("order-items-body");

    document.getElementById("details-title").textContent =
        `Order #${order.orderId} Details`;

    itemsBody.innerHTML = "";

    if (!Array.isArray(order.items) || order.items.length === 0) {
        itemsBody.innerHTML =
            `<tr><td colspan="5">No items found.</td></tr>`;
    } else {
        order.items.forEach(item => {
            const row = document.createElement("tr");

            [
                item.productId,
                item.productName,
                item.quantity,
                formatCurrency(item.price),
                formatCurrency(item.subtotal)
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "-";
                row.appendChild(cell);
            });

            itemsBody.appendChild(row);
        });
    }

    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("close-details-btn").addEventListener("click", () => {
    document.getElementById("order-details-panel").hidden = true;
});

// ---------------- UPDATE ORDER STATUS ----------------

async function updateOrderStatus(orderId, status) {
    const currentOrder = allOrders.find(
        order => Number(order.orderId) === Number(orderId)
    );

    if (!currentOrder) return;

    if (currentOrder.orderStatus === status) {
        showMessage("This order already has that status.", "info");
        return;
    }

    if (
        status === "CANCELLED" &&
        currentOrder.orderStatus !== "PLACED"
    ) {
        showMessage("Only PLACED orders can be cancelled in the current backend.", "error");
        return;
    }

    if (
        currentOrder.orderStatus === "CANCELLED"
    ) {
        showMessage("A cancelled order cannot be updated.", "error");
        return;
    }

    const confirmed = confirm(
        `Update order #${orderId} to ${status}?`
    );

    if (!confirmed) return;

    try {
        const url =
            `${API_BASE}/orders/admin/${orderId}/status?status=${encodeURIComponent(status)}`;

        const result = await apiRequest(url, {
            method: "PUT"
        });

        showMessage(
            typeof result === "string"
                ? result
                : `Order #${orderId} updated successfully.`,
            "success"
        );

        await loadOrders();

    } catch (error) {
        showMessage(`Status update failed: ${error.message}`, "error");
    }
}

// ---------------- REFRESH ----------------

document.getElementById("refresh-orders-btn")
    .addEventListener("click", loadOrders);

// ---------------- LOGOUT ----------------

document.getElementById("orders-logout-btn")
    .addEventListener("click", () => {
        if (!confirm("Are you sure you want to logout?")) return;

        localStorage.removeItem(ADMIN_TOKEN_KEY);
        window.location.href = "admin.html";
    });
