# 🛒 ShopEasy – E-Commerce Web Application

ShopEasy is a full-stack e-commerce web application developed using Java, Spring Boot, MySQL, HTML, CSS, and JavaScript.

## 🚀 Features

- User Registration and Login
- JWT-based Authentication
- Product Listing and Product Details
- Product Search and Category Filtering
- Shopping Cart Management
- Wishlist Management
- Razorpay Test Mode Payment Integration
- Coupon and Discount System
- Order Placement and Order History
- Shipping Address Management
- Admin Dashboard
- Product and Order Management

## 🛠️ Technologies Used

**Backend:** Java, Spring Boot, Spring Security, REST API, Maven

**Frontend:** HTML, CSS, JavaScript

**Database:** MySQL

**Payment Gateway:** Razorpay (Test Mode)

**Tools:** VS Code, MySQL Workbench, Git, GitHub

## ⚙️ How to Run the Project

### 1. Clone the Repository

```bash
git clone https://github.com/naveenkumar1218/ShopEasy.git
```

### 2. Configure MySQL

Create a database named:

```sql
CREATE DATABASE shopeasy;
```

Configure your local database credentials and other secrets in `application-local.properties`.

### 3. Run the Backend

Open the backend project folder:

```bash
cd backend/shopeasy/shopeasy
```

Run:

```bash
.\mvnw.cmd spring-boot:run
```

Backend runs on:

```text
http://localhost:8081
```

### 4. Run the Frontend

Open the `frontend` folder using VS Code Live Server.

## 💳 Payment Integration

Razorpay integration is configured in Test Mode for testing payment functionality. No real payment is processed in test mode.

## 👨‍💻 Developer

**Naveen Kumar T**

GitHub: https://github.com/naveenkumar1218

## 📌 Project Status

Developed as a full-stack e-commerce project for learning and practical application development.