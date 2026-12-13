document.addEventListener("DOMContentLoaded",()=>{if(!requireLogin())return;loadCart();document.getElementById("checkout-btn").addEventListener("click",()=>location.href="checkout.html");});
async function loadCart(){try{const cart=await apiRequest("/cart");renderCart(cart);}catch(e){setMessage("cart-message",e.message,"error");}}
function renderCart(cart){
 const box=document.getElementById("cart-items");box.innerHTML="";const items=cart.items||[];
 if(!items.length){box.innerHTML='<div class="empty-state">Your cart is empty. <a href="products.html">Start shopping →</a></div>';document.getElementById("cart-subtotal").textContent=money(0);document.getElementById("cart-total").textContent=money(0);document.getElementById("checkout-btn").disabled=true;return;}
 document.getElementById("checkout-btn").disabled=false;
 items.forEach(i=>{const row=document.createElement("article");row.className="cart-row";const info=document.createElement("div");info.innerHTML=`<h3></h3><p>${money(i.price)} each</p>`;info.querySelector("h3").textContent=i.productName;
 const controls=document.createElement("div");controls.className="quantity-controls";const minus=document.createElement("button");minus.textContent="−";minus.onclick=()=>changeQty(i.productId,i.quantity-1);const qty=document.createElement("b");qty.textContent=i.quantity;const plus=document.createElement("button");plus.textContent="+";plus.onclick=()=>changeQty(i.productId,i.quantity+1);controls.append(minus,qty,plus);
 const subtotal=document.createElement("strong");subtotal.textContent=money(i.subtotal);const remove=document.createElement("button");remove.className="remove-btn";remove.textContent="Remove";remove.onclick=()=>removeItem(i.productId);row.append(info,controls,subtotal,remove);box.appendChild(row);});
 document.getElementById("cart-subtotal").textContent=money(cart.totalAmount);document.getElementById("cart-total").textContent=money(cart.totalAmount);
}
async function changeQty(id,q){try{if(q<1){await removeItem(id);return;}await apiRequest(`/cart/update?productId=${id}&quantity=${q}`,{method:"PUT"});await loadCart();await updateCartCount();}catch(e){setMessage("cart-message",e.message,"error");}}
async function removeItem(id){try{await apiRequest(`/cart/remove?productId=${id}`,{method:"DELETE"});await loadCart();await updateCartCount();}catch(e){setMessage("cart-message",e.message,"error");}}