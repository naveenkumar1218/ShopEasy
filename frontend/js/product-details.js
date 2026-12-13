
let currentProduct = null;
let currentReviews = [];
let editingReviewId = null;

document.addEventListener("DOMContentLoaded", loadProductDetails);

// ---------------- LOAD PRODUCT ----------------

async function loadProductDetails() {

    const id = new URLSearchParams(location.search).get("id");

    const box = document.getElementById("product-details");

    if (!id) {
        box.textContent = "Product ID is missing.";
        return;
    }

    try {

        const p = await apiRequest(
            "/products/" + encodeURIComponent(id)
        );

        currentProduct = p;

        box.innerHTML = "";

        // Product image
        const image = document.createElement("div");

        image.className = "details-image";

        if (p.imageUrl) {

            const img = document.createElement("img");

            img.src = p.imageUrl;
            img.alt = p.name;

            img.onerror = () => {
                image.textContent = "🛍️";
            };

            image.appendChild(img);

        } else {

            image.textContent = "🛍️";
        }

        // Product information
        const info = document.createElement("div");

        info.className = "details-info";

        const cat = document.createElement("span");

        cat.className = "eyebrow purple";
        cat.textContent = p.category || "SHOP EASY";

        const name = document.createElement("h1");

        name.textContent = p.name;

        const desc = document.createElement("p");

        desc.textContent =
            p.description || "No description available.";

        const price = document.createElement("h2");

        price.textContent = money(p.price);

        const stock = document.createElement("p");

        stock.className = "stock-note";

        stock.textContent =
            Number(p.quantity) > 0
                ? `${p.quantity} available in stock`
                : "Currently out of stock";

        const label = document.createElement("label");

        label.textContent = "Quantity";

        const qty = document.createElement("input");

        qty.type = "number";
        qty.min = "1";
        qty.max = String(Math.max(1, p.quantity));
        qty.value = "1";
        qty.className = "quantity-input";
        qty.disabled = Number(p.quantity) <= 0;

        const add = document.createElement("button");

        add.className = "btn btn-primary";

        add.textContent =
            Number(p.quantity) > 0
                ? "Add to cart"
                : "Out of stock";

        add.disabled = Number(p.quantity) <= 0;

        add.onclick = async () => {

            const n = Number(qty.value);

            if (
                !Number.isInteger(n) ||
                n < 1 ||
                n > p.quantity
            ) {

                setMessage(
                    "details-message",
                    "Enter a valid quantity.",
                    "error"
                );

                return;
            }

            try {

                await addProductToCart(p.id, n);

                setMessage(
                    "details-message",
                    "Product added to cart.",
                    "success"
                );

            } catch (error) {

                setMessage(
                    "details-message",
                    error.message,
                    "error"
                );
            }
        };

        info.append(
            cat,
            name,
            desc,
            price,
            stock,
            label,
            qty,
            add
        );

        box.append(image, info);

        // Load reviews after product is displayed.
        await loadReviews(p.id);

    } catch (error) {

        box.textContent =
            "Unable to load product: " + error.message;
    }
}

// ---------------- LOAD REVIEWS ----------------

async function loadReviews(productId) {

    try {

        const [reviews, summary] = await Promise.all([

            apiRequest(`/reviews/product/${productId}`),

            apiRequest(`/reviews/product/${productId}/summary`)

        ]);

        currentReviews = Array.isArray(reviews) ? reviews : [];

        displayReviewSummary(summary);

        displayReviews();

        displayReviewForm();

    } catch (error) {

        document.getElementById("review-summary").textContent =
            "Unable to load ratings.";

        document.getElementById("reviews-list").textContent =
            "Unable to load reviews: " + error.message;
    }
}

// ---------------- DISPLAY RATING SUMMARY ----------------

function displayReviewSummary(summary) {

    const box = document.getElementById("review-summary");

    const average = Number(summary.averageRating || 0);

    const total = Number(summary.totalReviews || 0);

    box.innerHTML = "";

    const rating = document.createElement("strong");

    rating.className = "average-rating";

    rating.textContent = average.toFixed(1) + " / 5";

    const stars = document.createElement("span");

    stars.className = "review-stars";

    stars.textContent = "★".repeat(
        Math.round(average)
    ) + "☆".repeat(
        5 - Math.round(average)
    );

    const count = document.createElement("span");

    count.textContent =
        total + (total === 1 ? " review" : " reviews");

    box.append(rating, stars, count);
}

// ---------------- DISPLAY REVIEW FORM ----------------

function displayReviewForm(existingReview = null) {

    const box = document.getElementById(
        "review-form-container"
    );

    box.innerHTML = "";

    if (!getCustomerToken()) {

        const message = document.createElement("p");

        message.className = "review-login-message";

        message.textContent =
            "Please login to write a product review.";

        const link = document.createElement("a");

        link.href = "login.html";

        link.textContent = "Login now";

        box.append(message, link);

        return;
    }

    const form = document.createElement("form");

    form.className = "review-form";

    const heading = document.createElement("h3");

    heading.textContent = existingReview
        ? "Edit Your Review"
        : "Write a Review";

    const ratingLabel = document.createElement("label");

    ratingLabel.textContent = "Your Rating";

    const rating = document.createElement("select");

    rating.required = true;

    rating.className = "review-input";

    for (let i = 5; i >= 1; i--) {

        const option = document.createElement("option");

        option.value = String(i);

        option.textContent =
            "★".repeat(i) + " (" + i + " stars)";

        rating.appendChild(option);
    }

    rating.value = String(
        existingReview?.rating || 5
    );

    const titleLabel = document.createElement("label");

    titleLabel.textContent = "Review Title";

    const title = document.createElement("input");

    title.type = "text";

    title.className = "review-input";

    title.placeholder = "Example: Excellent product";

    title.maxLength = 150;

    title.required = true;

    title.value = existingReview?.title || "";

    const commentLabel = document.createElement("label");

    commentLabel.textContent = "Your Review";

    const comment = document.createElement("textarea");

    comment.className = "review-input";

    comment.placeholder = "Share your experience...";

    comment.maxLength = 2000;

    comment.required = true;

    comment.rows = 4;

    comment.value = existingReview?.comment || "";

    const submit = document.createElement("button");

    submit.type = "submit";

    submit.className = "btn btn-primary";

    submit.textContent = existingReview
        ? "Update Review"
        : "Submit Review";

    const cancel = document.createElement("button");

    cancel.type = "button";

    cancel.className = "btn review-cancel";

    cancel.textContent = "Cancel";

    cancel.hidden = !existingReview;

    cancel.onclick = () => {

        editingReviewId = null;

        displayReviewForm();
    };

    form.append(
        heading,
        ratingLabel,
        rating,
        titleLabel,
        title,
        commentLabel,
        comment,
        submit,
        cancel
    );

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (!requireLogin()) {
            return;
        }

        submit.disabled = true;

        const request = {
            rating: Number(rating.value),
            title: title.value.trim(),
            comment: comment.value.trim()
        };

        try {

            if (existingReview) {

                await apiRequest(
                    `/reviews/${existingReview.id}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(request)
                    }
                );

                setMessage(
                    "details-message",
                    "Review updated successfully!",
                    "success"
                );

            } else {

                await apiRequest(
                    `/reviews?productId=${currentProduct.id}`,
                    {
                        method: "POST",
                        body: JSON.stringify(request)
                    }
                );

                setMessage(
                    "details-message",
                    "Review submitted successfully!",
                    "success"
                );
            }

            editingReviewId = null;

            await loadReviews(currentProduct.id);

        } catch (error) {

            setMessage(
                "details-message",
                error.message,
                "error"
            );

            submit.disabled = false;
        }
    });

    box.appendChild(form);
}

// ---------------- DISPLAY REVIEWS ----------------

function displayReviews() {

    const box = document.getElementById("reviews-list");

    box.innerHTML = "";

    if (currentReviews.length === 0) {

        const empty = document.createElement("div");

        empty.className = "reviews-empty";

        empty.textContent =
            "No reviews yet. Be the first to review this product!";

        box.appendChild(empty);

        return;
    }

    currentReviews.forEach(review => {

        const card = document.createElement("article");

        card.className = "review-card";

        const top = document.createElement("div");

        top.className = "review-card-top";

        const customer = document.createElement("strong");

        customer.textContent = review.customerName;

        const stars = document.createElement("span");

        stars.className = "review-stars";

        stars.textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        top.append(customer, stars);

        const title = document.createElement("h3");

        title.textContent = review.title;

        const comment = document.createElement("p");

        comment.textContent = review.comment;

        const date = document.createElement("small");

        date.textContent = review.createdAt
            ? new Date(review.createdAt).toLocaleDateString()
            : "";

        card.append(top, title, comment, date);

        if (review.mine) {

            const actions = document.createElement("div");

            actions.className = "review-actions";

            const edit = document.createElement("button");

            edit.type = "button";

            edit.className = "btn review-edit";

            edit.textContent = "Edit";

            edit.onclick = () => {

                editingReviewId = review.id;

                displayReviewForm(review);

                document.getElementById(
                    "review-form-container"
                ).scrollIntoView({
                    behavior: "smooth"
                });
            };

            const remove = document.createElement("button");

            remove.type = "button";

            remove.className = "btn review-delete";

            remove.textContent = "Delete";

            remove.onclick = async () => {

                if (!confirm("Delete your review?")) {
                    return;
                }

                try {

                    await apiRequest(
                        `/reviews/${review.id}`,
                        {
                            method: "DELETE"
                        }
                    );

                    setMessage(
                        "details-message",
                        "Review deleted successfully.",
                        "success"
                    );

                    editingReviewId = null;

                    await loadReviews(currentProduct.id);

                } catch (error) {

                    setMessage(
                        "details-message",
                        error.message,
                        "error"
                    );
                }
            };

            actions.append(edit, remove);

            card.appendChild(actions);
        }

        box.appendChild(card);
    });
}

// ---------------- REVIEW PAGE STYLES ----------------

function addReviewStyles() {

    if (document.getElementById("review-page-styles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "review-page-styles";

    style.textContent = `

        .reviews-section {
            margin-top: 65px;
            padding: 35px 0;
        }

        .reviews-heading {
            margin-bottom: 25px;
        }

        .reviews-heading h2 {
            margin: 8px 0;
        }

        .review-summary {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 14px;
            padding: 20px;
            background: #f8f7ff;
            border-radius: 14px;
            margin-bottom: 25px;
        }

        .average-rating {
            font-size: 25px;
        }

        .review-stars {
            color: #f4a623;
            letter-spacing: 2px;
            font-size: 18px;
        }

        .review-form {
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding: 25px;
            border: 1px solid #e7e5ef;
            border-radius: 14px;
            margin-bottom: 30px;
        }

        .review-form h3 {
            margin: 0 0 5px;
        }

        .review-input {
            width: 100%;
            padding: 12px;
            border: 1px solid #dcd9e8;
            border-radius: 8px;
            font: inherit;
        }

        .review-form textarea {
            resize: vertical;
        }

        .review-form .btn {
            align-self: flex-start;
        }

        .review-cancel,
        .review-edit,
        .review-delete {
            border: 1px solid #ddd;
            background: white;
            padding: 9px 15px;
            border-radius: 8px;
            cursor: pointer;
        }

        .review-actions {
            display: flex;
            gap: 10px;
            margin-top: 15px;
        }

        .review-delete {
            color: #d93050;
        }

        .review-card {
            padding: 22px;
            border: 1px solid #e7e5ef;
            border-radius: 13px;
            margin-bottom: 15px;
        }

        .review-card-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
        }

        .review-card h3 {
            margin: 13px 0 8px;
        }

        .review-card p {
            line-height: 1.6;
            white-space: pre-wrap;
        }

        .review-card small {
            color: #777;
        }

        .reviews-empty {
            padding: 30px;
            background: #f8f7ff;
            border-radius: 12px;
        }

        .review-login-message {
            margin-bottom: 8px;
        }

        @media (max-width: 600px) {
            .review-summary {
                gap: 8px;
            }

            .review-form {
                padding: 17px;
            }
        }

    `;

    document.head.appendChild(style);
}

// ---------------- INITIALIZE REVIEW STYLES ----------------

document.addEventListener("DOMContentLoaded", addReviewStyles);
