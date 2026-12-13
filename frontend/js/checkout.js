
let currentCart = null;

document.addEventListener("DOMContentLoaded", async () => {

    if (!requireLogin()) return;

    const btn = document.getElementById("place-order-btn");

    try {
        currentCart = await apiRequest("/cart");
        renderCheckout();
    } catch (error) {
        setMessage("checkout-message", error.message, "error");
        btn.disabled = true;
        return;
    }

    btn.addEventListener("click", placeOrder);
});

function renderCheckout() {

    const box = document.getElementById("checkout-items");
    box.innerHTML = "";

    (currentCart.items || []).forEach(item => {

        const p = document.createElement("p");

        p.textContent =
            `${item.productName} × ${item.quantity} — ${money(item.subtotal)}`;

        box.appendChild(p);
    });

    document.getElementById("checkout-total").textContent =
        money(currentCart.totalAmount);
}

async function placeOrder() {

    const btn = document.getElementById("place-order-btn");

    const address = document
        .getElementById("shipping-address")
        .value.trim();

    // Validate address
    if (!address) {
        setMessage(
            "checkout-message",
            "Please enter your delivery address.",
            "error"
        );
        return;
    }

    if (address.length > 500) {
        setMessage(
            "checkout-message",
            "Address must not exceed 500 characters.",
            "error"
        );
        return;
    }

    if (!currentCart || !currentCart.items || !currentCart.items.length) {
        setMessage("checkout-message", "Your cart is empty.", "error");
        return;
    }

    if (typeof Razorpay === "undefined") {
        setMessage(
            "checkout-message",
            "Razorpay checkout could not load. Refresh the page.",
            "error"
        );
        return;
    }

    btn.disabled = true;
    btn.textContent = "Opening Payment...";

    try {

        // Step 1: Create Razorpay order
        const paymentOrder = await apiRequest(
            "/payments/create-order",
            {
                method: "POST"
            }
        );

        // Step 2: Razorpay popup settings
        const options = {

            key: paymentOrder.keyId,

            amount: paymentOrder.amount,

            currency: paymentOrder.currency,

            name: "ShopEasy",

            description: "Order Payment",

            order_id: paymentOrder.razorpayOrderId,

            theme: {
                color: "#6C4CF1"
            },

            handler: async function (response) {

                try {

                    btn.textContent = "Verifying Payment...";

                    // Step 3: Send payment details + shipping address
                    const verification = await apiRequest(
                        "/payments/verify",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type": "application/json"
                            },

                            body: JSON.stringify({
                                razorpayOrderId: response.razorpay_order_id,
                                razorpayPaymentId: response.razorpay_payment_id,
                                razorpaySignature: response.razorpay_signature,
                                shippingAddress: address
                            })
                        }
                    );

                    setMessage(
                        "checkout-message",
                        "Payment successful! Your order is placed.",
                        "success"
                    );

                    btn.textContent = "Payment Successful";

                    setTimeout(() => {
                        window.location.href = "my-orders.html";
                    }, 1200);

                } catch (error) {

                    setMessage(
                        "checkout-message",
                        error.message || "Payment verification failed.",
                        "error"
                    );

                    btn.disabled = false;
                    btn.textContent = "Pay Now";
                }
            },

            modal: {
                ondismiss: function () {

                    btn.disabled = false;
                    btn.textContent = "Pay Now";

                    setMessage(
                        "checkout-message",
                        "Payment cancelled. You can try again.",
                        "error"
                    );
                }
            }
        };

        // Step 4: Open payment popup
        const razorpay = new Razorpay(options);

        razorpay.on("payment.failed", function (response) {

            setMessage(
                "checkout-message",
                response.error.description || "Payment failed. Please try again.",
                "error"
            );

            btn.disabled = false;
            btn.textContent = "Pay Now";
        });

        razorpay.open();

    } catch (error) {

        setMessage(
            "checkout-message",
            error.message || "Unable to start payment.",
            "error"
        );

        btn.disabled = false;
        btn.textContent = "Pay Now";
    }
}
