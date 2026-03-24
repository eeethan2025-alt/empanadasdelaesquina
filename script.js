// Configuración de negocio (edita según necesites)
const PRICES = {
  empanada: 80,
  tarta: 280,
  tortilla: 315,
  promo: 220 // 3 empanadas surtidas
};

// Teléfono de WhatsApp (formato internacional sin +)
const whatsappNumber = "59893574391"; // Reemplaza por tu número

// Estado del carrito
let cart = [];

// Utilidades
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function formatCurrency(value) {
  return `UYU ${value.toFixed(0)}`;
}

function showToast(msg) {
  const toast = $("#toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}

function updateCartButtonCount() {
  const count = cart.reduce((acc, item) => acc + item.qty, 0);
  $(".cart-count").textContent = count;
}

// Drawer toggle
const cartToggleBtn = $(".cart-toggle");
const cartDrawer = $("#cartDrawer");
const closeCartBtn = $(".close-cart");

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  cartToggleBtn.setAttribute("aria-expanded", "true");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  cartToggleBtn.setAttribute("aria-expanded", "false");
}

cartToggleBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);

// Gestos táctiles para abrir/cerrar (mobile-friendly)
let startX = null;
document.addEventListener("touchstart", (e) => {
  if (e.touches.length === 1) startX = e.touches[0].clientX;
}, { passive: true });
document.addEventListener("touchmove", (e) => {
  if (startX == null) return;
  const currentX = e.touches[0].clientX;
  const dx = currentX - startX;
  // Deslizar desde derecha: si drawer abierto y deslizas hacia la derecha, cierra
  if (cartDrawer.classList.contains("open") && dx > 50) {
    closeCart();
    startX = null;
  }
  // Deslizar desde borde derecho para abrir
  if (!cartDrawer.classList.contains("open") && startX > window.innerWidth - 40 && dx < -50) {
    openCart();
    startX = null;
  }
}, { passive: true });
document.addEventListener("touchend", () => { startX = null; });

// Render del carrito
function renderCart() {
  const list = $(".cart-list");
  list.innerHTML = "";

  cart.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "cart-item";

    const title = `${item.productLabel} • ${item.type}`;
    const metaParts = [];
    if (item.style) metaParts.push(item.style);
    if (item.point) metaParts.push(item.point);
    const meta = metaParts.join(" • ");

    li.innerHTML = `
      <div class="cart-main">
        <div class="cart-title">${title}</div>
        <div class="cart-meta">${meta || ""}</div>
        <div class="cart-meta">Precio unitario: ${formatCurrency(item.price)}</div>
        <div class="cart-meta">Parcial: ${formatCurrency(item.price * item.qty)}</div>
      </div>
      <div class="cart-actions">
        <div class="qty-row">
          <button class="qty-btn" data-action="dec">−</button>
          <div aria-live="polite">x${item.qty}</div>
          <button class="qty-btn" data-action="inc">+</button>
        </div>
        <div class="option-row">
          ${item.product === "empanada" || item.product === "promo" ? `
            <select data-opt="style">
              <option value="al horno" ${item.style === "al horno" ? "selected" : ""}>Al horno</option>
              <option value="fritas" ${item.style === "fritas" ? "selected" : ""}>Fritas</option>
            </select>` : ""}
          ${item.product === "tortilla" ? `
            <select data-opt="point">
              <option value="a punto" ${item.point === "a punto" ? "selected" : ""}>A punto</option>
              <option value="babe" ${item.point === "babe" ? "selected" : ""}>Babe</option>
            </select>` : ""}
        </div>
        <button class="remove-btn">Quitar</button>
      </div>
    `;

    // Eventos de cantidad
    const decBtn = li.querySelector('[data-action="dec"]');
    const incBtn = li.querySelector('[data-action="inc"]');
    decBtn.addEventListener("click", () => {
      if (item.qty > 1) {
        item.qty -= 1;
        renderCart();
        updateTotals();
        updateCartButtonCount();
      } else {
        showToast("Cantidad mínima: 1");
      }
    });
    incBtn.addEventListener("click", () => {
      item.qty += 1;
      renderCart();
      updateTotals();
      updateCartButtonCount();
    });

    // Eventos de edición de opciones
    const styleSel = li.querySelector('select[data-opt="style"]');
    const pointSel = li.querySelector('select[data-opt="point"]');
    if (styleSel) {
      styleSel.addEventListener("change", (e) => {
        item.style = e.target.value;
        renderCart();
      });
    }
    if (pointSel) {
      pointSel.addEventListener("change", (e) => {
        item.point = e.target.value;
        renderCart();
      });
    }

    // Quitar
    li.querySelector(".remove-btn").addEventListener("click", () => {
      cart.splice(index, 1);
      renderCart();
      updateTotals();
      updateCartButtonCount();
      if (cart.length === 0) showToast("Carrito vacío");
    });

    list.appendChild(li);
  });

  updateTotals();
  updateCartButtonCount();
}

function updateTotals() {
  const subtotal = cart.reduce((sum, it) => sum + it.price * it.qty, 0);
  $(".subtotal").textContent = formatCurrency(subtotal);
}

// Agregar al carrito desde cards
function addCardEvents() {
  $$(".card").forEach((card) => {
    const addBtn = card.querySelector(".add-btn");
    addBtn.addEventListener("click", () => {
      try {
        const product = card.dataset.product; // empanada, tarta, tortilla, promo
        const type = card.dataset.type;
        const qtyInput = card.querySelector('input[type="number"]');
        const select = card.querySelector("select");

        const qty = parseInt(qtyInput?.value || "0", 10);
        if (!Number.isFinite(qty) || qty < 1) {
          showToast("Cantidad inválida");
          return;
        }

        let style = null;
        let point = null;

        if (product === "empanada" || product === "promo") {
          style = select?.value || "al horno";
        } else if (product === "tortilla") {
          point = select?.value || "a punto";
        }

        const price = PRICES[product];
        if (!price) {
          showToast("Producto sin precio");
          return;
        }

        // Intentar mergear ítems iguales
        const existingIndex = cart.findIndex((it) =>
          it.product === product &&
          it.type === type &&
          it.style === style &&
          it.point === point
        );
        if (existingIndex >= 0) {
          cart[existingIndex].qty += qty;
        } else {
          cart.push({
            product,
            productLabel: productLabel(product),
            type,
            style,
            point,
            qty,
            price
          });
        }

        renderCart();
        openCart();
        showToast("Agregado al carrito");
      } catch (err) {
        console.error(err);
        showToast("Error al agregar. Intenta de nuevo.");
      }
    });
  });
}

function productLabel(key) {
  switch (key) {
    case "empanada": return "Empanada";
    case "tarta": return "Tarta";
    case "tortilla": return "Tortilla";
    case "promo": return "Promo 3 Empanadas";
    default: return "Producto";
  }
}

// Pedido por WhatsApp
$(".order-btn").addEventListener("click", () => {
  try {
    if (cart.length === 0) {
      showToast("Agrega productos al carrito");
      return;
    }

    const name = ($("#customerName").value || "").trim();
    const notes = ($("#orderNotes").value || "").trim();

    const lines = [];
    lines.push("Pedido Rotisería Sabor Local:");
    if (name) lines.push(`Nombre: ${name}`);
    if (notes) lines.push(`Aclaraciones: ${notes}`);
    lines.push("");

    cart.forEach((it) => {
      const opts = [];
      if (it.style) opts.push(it.style);
      if (it.point) opts.push(it.point);
      const optStr = opts.length ? ` (${opts.join(" / ")})` : "";
      lines.push(`- ${it.productLabel} ${it.type}${optStr} x${it.qty} = ${formatCurrency(it.price * it.qty)}`);
    });

    const total = cart.reduce((sum, it) => sum + it.price * it.qty, 0);
    lines.push("");
    lines.push(`Total estimado: ${formatCurrency(total)}`);

    const text = encodeURIComponent(lines.join("\n"));
    const url = `https://wa.me/${whatsappNumber}?text=${text}`;

    window.open(url, "_blank", "noopener");
    showToast("Abriendo WhatsApp...");
  } catch (err) {
    console.error(err);
    showToast("Error al generar el pedido");
  }
});

// Iniciar
addCardEvents();
renderCart();
updateCartButtonCount();
