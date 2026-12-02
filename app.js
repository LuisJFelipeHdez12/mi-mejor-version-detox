const WHATSAPP_NUMBER = "18098780029";
const products = [
  { id: "verde-vital", name: "Verde Vital", category: "Jugos", price: 250, description: "Una mezcla verde para tus días activos.", color: "juice-green", label: "VERDE<br>VITAL", badge: "FAVORITO" },
  { id: "sol-tropical", name: "Sol Tropical", category: "Jugos", price: 250, description: "Un sabor alegre con notas tropicales.", color: "juice-orange", label: "SOL<br>TROPICAL" },
  { id: "frutos-vivos", name: "Frutos Vivos", category: "Jugos", price: 275, description: "Frutas con carácter y mucho color.", color: "juice-red", label: "FRUTOS<br>VIVOS" },
  { id: "citrus-fresh", name: "Citrus Fresh", category: "Jugos", price: 250, description: "Toque cítrico para refrescar tu momento.", color: "juice-yellow", label: "CITRUS<br>FRESH" },
  { id: "shot-ginger", name: "Shot Ginger", category: "Shots", price: 150, description: "Pequeño, intenso y lleno de sabor.", color: "juice-orange", label: "GINGER", badge: "ENERGÍA" },
  { id: "shot-verde", name: "Shot Verde", category: "Shots", price: 150, description: "Un shot fresco para disfrutar despacito.", color: "juice-green-dark", label: "SHOT<br>VERDE" },
  { id: "mix-rosado", name: "Mix Rosado", category: "Jugos", price: 275, description: "Una combinación frutal de tono vibrante.", color: "juice-purple", label: "MIX<br>ROSADO" },
  { id: "combo-frescura", name: "Combo Frescura", category: "Combos", price: 650, description: "Tres sabores para compartir o darte gusto.", color: "juice-mix", label: "COMBO", badge: "PARA COMPARTIR", combo: true }
];

const money = new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP", maximumFractionDigits: 0 });
const productGrid = document.querySelector("#product-grid");
const cartPanel = document.querySelector("#cart-panel");
const overlay = document.querySelector("#overlay");
const checkoutDialog = document.querySelector("#checkout-dialog");
const reservationDialog = document.querySelector("#reservation-dialog");
const cart = loadCart();
let activeCategory = "Todos";
let toastTimer;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("mmv-detox-cart") || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
      products.some(product => product.id === id) && Number.isInteger(quantity) && quantity > 0 && quantity < 100
    ));
  } catch (error) {
    console.warn("No se pudo recuperar el carrito guardado.", error);
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem("mmv-detox-cart", JSON.stringify(cart));
  } catch (error) {
    console.warn("No se pudo guardar el carrito en este navegador.", error);
    showToast("No pudimos guardar el carrito en este dispositivo.");
  }
}

function bottleMarkup(product, extraClass = "") {
  if (product.combo) {
    return `<div class="product-bottle combo ${product.color} ${extraClass}" aria-hidden="true"><i class="mini-bottle"></i><i class="mini-bottle"></i><i class="mini-bottle"></i></div>`;
  }
  const isShot = product.category === "Shots";
  return `<div class="product-bottle ${product.color} ${isShot ? "shot" : ""} ${extraClass}" aria-hidden="true"><span class="bottle-label">${product.label}<small>MI MEJOR VERSION</small></span></div>`;
}

function renderProducts() {
  const query = document.querySelector("#product-search").value.trim().toLocaleLowerCase("es");
  const visible = products.filter(product =>
    (activeCategory === "Todos" || product.category === activeCategory) &&
    `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase("es").includes(query)
  );
  productGrid.innerHTML = visible.map(product => `
    <article class="product-card">
      <div class="product-visual">
        <div class="product-doodle" aria-hidden="true"></div>
        ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
        ${bottleMarkup(product)}
        <button class="add-product" type="button" data-add="${product.id}" aria-label="Agregar ${product.name} al carrito">+</button>
      </div>
      <div class="product-info">
        <p class="product-category">${product.category}</p>
        <div class="product-title-row"><h3>${product.name}</h3><span class="product-price">${money.format(product.price)}</span></div>
        <p class="product-description">${product.description}</p>
      </div>
    </article>
  `).join("");
  document.querySelector("#empty-state").hidden = visible.length > 0;
}

function updateCart() {
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const subtotal = products.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0);
  document.querySelector(".cart-count").textContent = count;
  document.querySelector("#cart-subtotal").textContent = money.format(subtotal);
  document.querySelector("#checkout-total").textContent = money.format(subtotal);
  document.querySelector("#cart-empty").hidden = count > 0;
  document.querySelector("#cart-footer").hidden = count === 0;
  document.querySelector("#cart-items").innerHTML = products.filter(product => cart[product.id]).map(product => `
    <article class="cart-item">
      <div class="cart-thumb">${bottleMarkup(product)}</div>
      <div><h3>${product.name}</h3><p>${money.format(product.price)} c/u</p>
        <div class="quantity-control">
          <button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Quitar una unidad de ${product.name}">−</button>
          <span>${cart[product.id]}</span>
          <button type="button" data-quantity="${product.id}" data-change="1" aria-label="Agregar una unidad de ${product.name}">+</button>
        </div>
      </div>
      <span class="cart-item-total">${money.format(product.price * cart[product.id])}</span>
    </article>
  `).join("");
}

function addToCart(id, amount = 1) {
  cart[id] = Math.min(99, (cart[id] || 0) + amount);
  saveCart();
  updateCart();
  showToast(`${products.find(product => product.id === id).name} agregado al carrito`);
}

function changeQuantity(id, amount) {
  cart[id] = (cart[id] || 0) + amount;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  updateCart();
}

function openCart() {
  cartPanel.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add("visible"));
  document.body.classList.add("modal-open");
  cartPanel.querySelector(".close-button").focus();
}

function closeCart() {
  cartPanel.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  overlay.classList.remove("visible");
  document.body.classList.remove("modal-open");
  window.setTimeout(() => {
    if (!cartPanel.classList.contains("open")) overlay.hidden = true;
  }, 250);
}

function showDialog(dialog) {
  closeCart();
  dialog.showModal();
  document.body.classList.add("modal-open");
}

function closeDialog(dialog) {
  dialog.close();
  document.body.classList.remove("modal-open");
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2500);
}

function sendToWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

document.querySelector("#year").textContent = new Date().getFullYear();
renderProducts();
updateCart();

document.querySelectorAll(".category-tab").forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    document.querySelectorAll(".category-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    renderProducts();
  });
});
document.querySelector("#product-search").addEventListener("input", renderProducts);
productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(button.dataset.add);
});
document.querySelector(".cart-trigger").addEventListener("click", openCart);
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closeCart));
overlay.addEventListener("click", closeCart);
document.querySelector("#cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-quantity]");
  if (button) changeQuantity(button.dataset.quantity, Number(button.dataset.change));
});
document.querySelector("#cart-empty .button").addEventListener("click", () => {
  closeCart();
  document.querySelector("#productos").scrollIntoView({ behavior: "smooth" });
});
document.querySelector(".checkout-trigger").addEventListener("click", () => {
  if (!Object.keys(cart).length) return;
  document.querySelector("#checkout-total").textContent = document.querySelector("#cart-subtotal").textContent;
  showDialog(checkoutDialog);
});
document.querySelectorAll(".reserve-trigger").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  const date = reservationDialog.querySelector('[name="date"]');
  date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  showDialog(reservationDialog);
}));
document.querySelectorAll("[data-dialog-close]").forEach(button => button.addEventListener("click", () => {
  closeDialog(button.closest("dialog"));
}));
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("click", event => {
  if (event.target === dialog) closeDialog(dialog);
}));
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
}));

document.querySelector("#checkout-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const orderLines = products.filter(product => cart[product.id]).map(product =>
    `• ${cart[product.id]} x ${product.name} — ${money.format(product.price * cart[product.id])}`
  );
  const subtotal = products.reduce((sum, product) => sum + product.price * (cart[product.id] || 0), 0);
  const message = [
    "¡Hola! Quiero consultar y confirmar este pedido:",
    ...orderLines,
    `Total estimado: ${money.format(subtotal)}`,
    `Nombre: ${form.get("name")}`,
    `Teléfono: ${form.get("phone")}`,
    `Entrega: ${form.get("delivery")}`,
    `Forma de pago: ${form.get("payment")}`,
    form.get("note") ? `Nota: ${form.get("note")}` : ""
  ].filter(Boolean).join("\n");
  closeDialog(checkoutDialog);
  sendToWhatsApp(message);
});

document.querySelector("#reservation-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const message = [
    "¡Hola! Quiero consultar una reserva:",
    `Nombre: ${form.get("name")}`,
    `Teléfono: ${form.get("phone")}`,
    `Fecha: ${form.get("date")}`,
    `Personas: ${form.get("guests")}`,
    `Detalles: ${form.get("details")}`
  ].join("\n");
  closeDialog(reservationDialog);
  sendToWhatsApp(message);
});

const menuToggle = document.querySelector(".menu-toggle");
menuToggle.addEventListener("click", () => {
  const isOpen = document.querySelector(".main-nav").classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
});
document.querySelectorAll(".main-nav a").forEach(link => link.addEventListener("click", () => {
  document.querySelector(".main-nav").classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menú");
}));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && cartPanel.classList.contains("open")) closeCart();
});
