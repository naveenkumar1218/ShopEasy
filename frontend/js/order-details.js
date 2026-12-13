
document.addEventListener("DOMContentLoaded", loadOrderDetails);

async function loadOrderDetails() {

    if (!requireLogin()) return;

    const container = document.getElementById("order-details-container");

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("id");

    if (!orderId || !/^\d+$/.test(orderId)) {
        container.innerHTML = "<p>Invalid order ID.</p>";
        return;
    }

    try {

        const order = await apiRequest("/orders/" + encodeURIComponent(orderId));

        if (!order) {
            container.innerHTML = "<p>Order not found.</p>";
            return;
        }

        container.innerHTML = "";

        const card = document.createElement("div");
        card.className = "order-card";

        const heading = document.createElement("h2");
        heading.textContent = "Order #" + order.orderId;

        const status = document.createElement("p");
        status.textContent = "Status: " + (order.orderStatus || "PLACED");

        const date = document.createElement("p");
        date.textContent = "Order Date: " +
            (order.createdAt
                ? new Date(order.createdAt).toLocaleString("en-IN")
                : "Not available");

        card.append(heading, status, date);

        const divider = document.createElement("hr");
        card.appendChild(divider);

        const itemHeading = document.createElement("h3");
        itemHeading.textContent = "Purchased Products";
        card.appendChild(itemHeading);

        const items = order.items || [];

        if (items.length === 0) {

            const empty = document.createElement("p");
            empty.textContent = "No product details available.";
            card.appendChild(empty);

        } else {

            items.forEach(item => {

                const itemBox = document.createElement("div");
                itemBox.className = "order-item";

                const name = document.createElement("h4");
                name.textContent = item.productName || "Product";

                const quantity = document.createElement("p");
                quantity.textContent = "Quantity: " + item.quantity;

                const price = document.createElement("p");
                price.textContent = "Price: " + money(item.price);

                const subtotal = document.createElement("p");
                subtotal.textContent = "Subtotal: " + money(item.subtotal);

                itemBox.append(name, quantity, price, subtotal);
                card.appendChild(itemBox);

            });

        }

        const total = document.createElement("h3");
        total.textContent = "Total Amount: " + money(order.totalAmount);

        card.appendChild(total);

        container.appendChild(card);

    } catch (error) {

        container.innerHTML = "";

        setMessage(
            "order-message",
            error.message || "Unable to load order details.",
            "error"
        );

    }
}
