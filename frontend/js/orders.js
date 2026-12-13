
document.addEventListener("DOMContentLoaded", loadMyOrders);

async function loadMyOrders() {

    if (!requireLogin()) return;

    const box = document.getElementById("orders-container");

    try {

        const orders = await apiRequest("/orders/my-orders");

        box.innerHTML = "";

        if (!orders || !orders.length) {

            box.innerHTML = `
                <div class="empty-state">
                    <h3>No orders yet</h3>
                    <p>You haven't placed any orders yet.</p>
                    <a href="products.html">Start Shopping →</a>
                </div>
            `;

            return;
        }

        orders.forEach(o => {

            const card = document.createElement("article");
            card.className = "order-card";

            const head = document.createElement("div");
            head.className = "order-head";

            const title = document.createElement("h3");
            title.textContent = "Order #" + o.orderId;

            const status = document.createElement("span");
            status.className = "status-pill";
            status.textContent = o.orderStatus || "PLACED";

            head.append(title, status);

            const meta = document.createElement("p");

            const date = o.createdAt
                ? new Date(o.createdAt).toLocaleString("en-IN")
                : "Date unavailable";

            meta.textContent =
                "Order Date: " + date +
                " | Total: " + money(o.totalAmount);

            const detailsButton = document.createElement("button");
            detailsButton.type = "button";
            detailsButton.className = "btn btn-primary";
            detailsButton.textContent = "View Details";

            detailsButton.addEventListener("click", function () {
                window.location.href =
                    "order-details.html?id=" +
                    encodeURIComponent(o.orderId);
            });

            card.append(head, meta, detailsButton);

            box.appendChild(card);

        });

    } catch (e) {

        box.innerHTML = "";

        setMessage(
            "orders-message",
            e.message || "Unable to load orders.",
            "error"
        );
    }
}
