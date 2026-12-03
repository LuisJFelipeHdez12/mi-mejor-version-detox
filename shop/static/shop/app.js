const WHATSAPP_NUMBER = "18098780029";
const productData = document.querySelector("#product-data");
const products = JSON.parse(productData.textContent);

const money = new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP", maximumFractionDigits: 0 });
const productGrid = document.querySelector("#product-grid");
const cartPanel = document.querySelector("#cart-panel");
const overlay = document.querySelector("#overlay");
const checkoutDialog = document.querySelector("#checkout-dialog");
const reservationDialog = document.querySelector("#reservation-dialog");
const cart = loadCart();
let activeCategory = "Todos";
let currentProductPage = 0;
const productsPerPage = 5;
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

function bottleMarkup(product) {
  return `<img class="cart-product-photo" src="${product.image}" alt="">`;
}

function renderProducts() {
  const query = document.querySelector("#product-search").value.trim().toLocaleLowerCase("es");
  const filtered = products.filter(product =>
    (activeCategory === "Todos" || product.collections.includes(activeCategory)) &&
    `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase("es").includes(query)
  );
  const pageCount = Math.ceil(filtered.length / productsPerPage);
  currentProductPage = Math.min(currentProductPage, Math.max(0, pageCount - 1));
  const visible = filtered.slice(currentProductPage * productsPerPage, (currentProductPage + 1) * productsPerPage);
  productGrid.innerHTML = visible.map(product => `
    <article class="product-card">
      <div class="product-visual">
        <span class="product-badge">${product.category}</span>
        <img class="product-photo" src="${product.image}" alt="${product.name}, ${product.category.toLocaleLowerCase("es")}" loading="lazy">
        <button class="add-product" type="button" data-add="${product.id}" aria-label="Agregar ${product.name} al carrito">Agregar al carrito <span aria-hidden="true">+</span></button>
      </div>
      <div class="product-info">
        <p class="product-category">${product.category}</p>
        <div class="product-title-row"><h3>${product.name}</h3><span class="product-price">${money.format(product.price)}</span></div>
        <p class="product-description">${product.description}</p>
      </div>
    </article>
  `).join("");
  document.querySelector("#empty-state").hidden = filtered.length > 0;
  const pagination = document.querySelector("#product-carousel-controls");
  pagination.hidden = pageCount < 2;
  document.querySelector("#products-previous").disabled = currentProductPage === 0;
  document.querySelector("#products-next").disabled = currentProductPage >= pageCount - 1;
  document.querySelector("#product-carousel-dots").innerHTML = Array.from({ length: pageCount }, (_, index) =>
    `<button class="carousel-dot${index === currentProductPage ? " active" : ""}" type="button" data-product-page="${index}" aria-label="Ver página ${index + 1} de productos" aria-pressed="${index === currentProductPage}"></button>`
  ).join("");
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
    currentProductPage = 0;
    document.querySelector(".show-all-products").classList.remove("active");
    document.querySelectorAll(".category-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    renderProducts();
  });
});
document.querySelector(".show-all-products").addEventListener("click", () => {
  activeCategory = "Todos";
  currentProductPage = 0;
  document.querySelectorAll(".category-tab").forEach(tab => tab.classList.remove("active"));
  renderProducts();
});
document.querySelector("#product-search").addEventListener("input", () => {
  currentProductPage = 0;
  renderProducts();
});
document.querySelector("#products-previous").addEventListener("click", () => {
  currentProductPage = Math.max(0, currentProductPage - 1);
  renderProducts();
});
document.querySelector("#products-next").addEventListener("click", () => {
  currentProductPage += 1;
  renderProducts();
});
document.querySelector("#product-carousel-dots").addEventListener("click", event => {
  const button = event.target.closest("[data-product-page]");
  if (!button) return;
  currentProductPage = Number(button.dataset.productPage);
  renderProducts();
});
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
  document.querySelector("#checkout-form").hidden = false;
  document.querySelector("#order-success").hidden = true;
  document.querySelector("#checkout-error").hidden = true;
  showDialog(checkoutDialog);
});
document.querySelectorAll(".reserve-trigger").forEach(button => button.addEventListener("click", event => {
  event.preventDefault();
  document.querySelector("#reservation-form").hidden = false;
  document.querySelector("#reservation-success").hidden = true;
  document.querySelector("#reservation-error").hidden = true;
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
  const checkoutForm = event.currentTarget;
  const form = new FormData(checkoutForm);
  const submitButton = event.currentTarget.querySelector(".submit-button");
  const errorMessage = document.querySelector("#checkout-error");
  const orderSuccess = document.querySelector("#order-success");
  const payload = {
    customer_name: form.get("name"),
    phone: form.get("phone"),
    delivery: form.get("delivery"),
    payment_method: form.get("payment"),
    note: form.get("note"),
    items: Object.entries(cart).map(([product_id, quantity]) => ({ product_id, quantity }))
  };
  errorMessage.hidden = true;
  submitButton.disabled = true;
  submitButton.textContent = "Guardando pedido…";
  fetch("/api/orders/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": checkoutForm.querySelector("[name=csrfmiddlewaretoken]").value
    },
    body: JSON.stringify(payload)
  })
    .then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No pudimos guardar tu pedido. Inténtalo de nuevo.");
      return result;
    })
    .then(order => {
      for (const id of Object.keys(cart)) delete cart[id];
      saveCart();
      updateCart();
      checkoutForm.reset();
      checkoutForm.hidden = true;
      document.querySelector("#order-success-message").textContent =
        `Tu número de pedido es ${order.reference}. Subtotal guardado (sin entrega): ${money.format(order.total)}. El negocio te contactará para confirmar disponibilidad y pago.`;
      document.querySelector("#order-whatsapp").href =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola, quiero confirmar mi pedido ${order.reference}.`)}`;
      orderSuccess.hidden = false;
      showToast("Tu pedido se guardó correctamente.");
    })
    .catch(error => {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
    })
    .finally(() => {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Guardar pedido <span>↗</span>';
    });
});

document.querySelector("#reservation-form").addEventListener("submit", event => {
  event.preventDefault();
  const reservationForm = event.currentTarget;
  const form = new FormData(reservationForm);
  const errorMessage = document.querySelector("#reservation-error");
  const successMessage = document.querySelector("#reservation-success");
  const submitButton = reservationForm.querySelector(".submit-button");
  errorMessage.hidden = true;
  submitButton.disabled = true;
  fetch("/api/reservations/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": reservationForm.querySelector("[name=csrfmiddlewaretoken]").value
    },
    body: JSON.stringify({
      customer_name: form.get("name"),
      phone: form.get("phone"),
      date: form.get("date"),
      guests: form.get("guests"),
      details: form.get("details")
    })
  })
    .then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No pudimos guardar la solicitud.");
      return result;
    })
    .then(reservation => {
      reservationForm.reset();
      reservationForm.hidden = true;
      document.querySelector("#reservation-success-message").textContent =
        `Solicitud ${reservation.reference}. Te contactaremos para confirmar disponibilidad.`;
      document.querySelector("#reservation-whatsapp").href =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola, quiero confirmar mi reserva ${reservation.reference}.`)}`;
      successMessage.hidden = false;
    })
    .catch(error => {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
    })
    .finally(() => {
      submitButton.disabled = false;
    });
});

document.querySelector("#newsletter-form").addEventListener("submit", event => {
  event.preventDefault();
  const email = new FormData(event.currentTarget).get("email");
  sendToWhatsApp(`Hola, me gustaría consultar novedades y promociones de Mi Mejor Version Detox.\nMi correo electrónico es: ${email}`);
  showToast("Se abrirá WhatsApp para enviar tu solicitud de novedades.");
  event.currentTarget.reset();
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
  document.querySelectorAll(".nav-dropdown .dropdown-menu").forEach(menu => menu.classList.remove("show"));
  document.querySelectorAll(".nav-dropdown-toggle").forEach(toggle => toggle.setAttribute("aria-expanded", "false"));
}));
document.querySelectorAll(".main-nav .dropdown-toggle").forEach(toggle => {
  toggle.addEventListener("click", event => {
    event.preventDefault();
    const menu = toggle.nextElementSibling;
    document.querySelectorAll(".nav-dropdown .dropdown-menu").forEach(otherMenu => {
      if (otherMenu !== menu) otherMenu.classList.remove("show");
    });
    document.querySelectorAll(".nav-dropdown-toggle").forEach(otherToggle => {
      if (otherToggle !== toggle) otherToggle.setAttribute("aria-expanded", "false");
    });
    const isOpen = menu.classList.toggle("show");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
});
document.addEventListener("click", event => {
  if (event.target.closest(".nav-dropdown")) return;
  document.querySelectorAll(".nav-dropdown .dropdown-menu").forEach(menu => menu.classList.remove("show"));
  document.querySelectorAll(".nav-dropdown-toggle").forEach(toggle => toggle.setAttribute("aria-expanded", "false"));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && cartPanel.classList.contains("open")) closeCart();
  if (event.key === "Escape") {
    document.querySelectorAll(".nav-dropdown .dropdown-menu").forEach(menu => menu.classList.remove("show"));
    document.querySelectorAll(".nav-dropdown-toggle").forEach(toggle => toggle.setAttribute("aria-expanded", "false"));
  }
});
