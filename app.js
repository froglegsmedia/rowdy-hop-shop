const API_BASE =
  window.location.hostname === "rowdy-hop-shop-preview.froglegsmedia.workers.dev" ||
  window.location.hostname === "rowdy-hop-shop.pages.dev" ||
  window.location.hostname.endsWith(".rowdy-hop-shop.pages.dev")
    ? ""
    : "https://rowdy-hop-shop-preview.froglegsmedia.workers.dev";

const CART_KEY = "rowdyhop-preview-cart";
const main = document.getElementById("main");
const cartCount = document.getElementById("cart-count");
const menuBtn = document.getElementById("menu-btn");
const mobileNav = document.getElementById("mobile-nav");

let catalog = null;

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

function minPrice(product) {
  return Math.min(...product.variants.map((variant) => Number(variant.price)));
}

function productByHandle(handle) {
  return catalog.products.find((product) => product.handle === handle);
}

function collectionByHandle(handle) {
  if (handle === "all") {
    return { handle: "all", title: "Catalog", products: catalog.products.map((product) => product.handle) };
  }
  return catalog.collections.find((collection) => collection.handle === handle);
}

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = readCart().reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = String(count);
  cartCount.dataset.empty = count === 0 ? "true" : "false";
}

function findVariant(product, selected) {
  return product.variants.find((variant) =>
    product.options.every((option, index) => variant[`option${index + 1}`] === selected[option.name]),
  );
}

function sanitizeHtml(html) {
  const template = document.createElement("template");
  template.innerHTML = html || "";
  const allowed = new Set(["P", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "BR", "SPAN"]);
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!allowed.has(child.tagName)) {
          child.replaceWith(...child.childNodes);
          return;
        }
        [...child.attributes].forEach((attr) => child.removeAttribute(attr.name));
        walk(child);
      }
    });
  };
  walk(template.content);
  return template.innerHTML;
}

function card(product, showAddToCart = false) {
  const image = product.images[0]?.src || "";
  const from = product.variants.length > 1 && new Set(product.variants.map((variant) => variant.price)).size > 1;
  const available = product.variants.filter((variant) => variant.available !== false);
  let addButton = "";
  if (showAddToCart) {
    if (available.length === 1) {
      addButton = `<button type="button" class="button card-add" data-card-add="${available[0].id}">Add to cart</button>`;
    } else {
      addButton = `<a class="button card-add" href="/products/${product.handle}">Add to cart</a>`;
    }
  }
  return `
    <article class="card">
      <a href="/products/${product.handle}">
        <img src="${image}" alt="${product.title}">
        <h3>${product.title}</h3>
        <div class="price">${from ? "From " : ""}${money(minPrice(product))}</div>
      </a>
      ${addButton}
    </article>
  `;
}

function renderHome() {
  const best = catalog.homepage.bestSellers.map(productByHandle).filter(Boolean);
  const country = catalog.homepage.countryStyle.map(productByHandle).filter(Boolean);
  const rowdyland = catalog.homepage.rowdyland.map(productByHandle).filter(Boolean);
  main.innerHTML = `
    <section class="hero">
      <video playsinline autoplay loop muted poster="/assets/brand/hero-poster.jpg">
        <source src="/assets/brand/hero.mp4" type="video/mp4">
      </video>
    </section>
    <section class="section banner-block rowdyland-banner">
      <img src="/assets/brand/rowdyland-logo.png" alt="Rowdyland">
      <h2>Rowdyland™ Collection Now Live</h2>
      <a class="button" href="/collections/rowdyland">Shop the Rowdyland Collection</a>
    </section>
    <section class="section">
      <h3>Best Sellers</h3>
      <div class="grid">${best.map((product) => card(product, true)).join("")}</div>
    </section>
    <section class="section">
      <h3>Country Style</h3>
      <div class="grid">${country.map((product) => card(product, true)).join("")}</div>
    </section>
    <section class="section">
      <h3>ROWDYLAND™</h3>
      <div class="grid">${rowdyland.map((product) => card(product, true)).join("")}</div>
    </section>
    <section class="section banner-block">
      <h2>Follow the ride on TikTok</h2>
      <p>New drops, live sets and Rowdy Hop dances at @rowdyhop.</p>
      <a class="button" href="https://www.tiktok.com/@rowdyhop" target="_blank" rel="noopener noreferrer">Follow @rowdyhop</a>
    </section>
  `;
}

function renderCollection(handle) {
  const collection = collectionByHandle(handle);
  if (!collection) {
    main.innerHTML = `<section class="section"><h1 class="page-title">Collection not found</h1></section>`;
    return;
  }
  const products = collection.products.map(productByHandle).filter(Boolean);
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">${collection.title}</h1>
      ${products.length ? `<div class="grid">${products.map(card).join("")}</div>` : `<p class="empty">No products in this collection yet.</p>`}
    </section>
  `;
}

function renderProduct(handle) {
  const product = productByHandle(handle);
  if (!product) {
    main.innerHTML = `<section class="section"><h1 class="page-title">Product not found</h1></section>`;
    return;
  }
  const selected = {};
  product.options.forEach((option) => {
    selected[option.name] = option.values[0];
  });

  const paint = () => {
    const variant = findVariant(product, selected) || product.variants[0];
    const image = variant.image || product.images[0]?.src;
    const fulfillmentNote =
      product.fulfillment === "manual"
        ? "This is the one-of-a-kind original painting. Shipping is arranged after purchase. It is not printed on demand."
        : "Printed on demand just for you. Ships in 3 to 7 business days.";
    main.innerHTML = `
      <section class="section product-layout">
        <div>
          <div class="gallery-main"><img id="main-image" src="${image}" alt="${product.title}"></div>
          <div class="thumbs">
            ${product.images
              .map(
                (item) => `<button type="button" data-image="${item.src}"><img src="${item.src}" alt="${item.alt || product.title}"></button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="product-info">
          <h1>${product.title}</h1>
          <p class="price" id="product-price">${money(variant.price)}</p>
          <p class="note">${fulfillmentNote}</p>
          ${product.options
            .filter((option) => !(option.name === "Title" && option.values[0] === "Default Title"))
            .map(
              (option) => `
                <div class="option-group">
                  <p>${option.name}</p>
                  <div class="choices">
                    ${option.values
                      .map(
                        (value) =>
                          `<button type="button" data-option="${option.name}" data-value="${value}" class="${selected[option.name] === value ? "active" : ""}">${value}</button>`,
                      )
                      .join("")}
                  </div>
                </div>
              `,
            )
            .join("")}
          <p><button class="button" id="add-to-cart" ${variant ? "" : "disabled"}>Add to cart</button></p>
          <div class="desc">${sanitizeHtml(product.descriptionHtml)}</div>
        </div>
      </section>
    `;

    main.querySelectorAll("[data-image]").forEach((button) => {
      button.addEventListener("click", () => {
        document.getElementById("main-image").src = button.dataset.image;
      });
    });
    main.querySelectorAll("[data-option]").forEach((button) => {
      button.addEventListener("click", () => {
        selected[button.dataset.option] = button.dataset.value;
        paint();
      });
    });
    document.getElementById("add-to-cart")?.addEventListener("click", () => {
      const current = findVariant(product, selected);
      if (!current) return;
      const cart = readCart();
      const existing = cart.find((item) => item.variantId === current.id);
      if (existing) existing.quantity += 1;
      else cart.push({ variantId: current.id, quantity: 1 });
      writeCart(cart);
      window.location.href = "/cart";
    });
  };

  paint();
}

async function pricedCart() {
  const cart = readCart();
  if (!cart.length) return { lines: [], subtotal: "0.00", total: "0.00", discount: "0.00" };
  const response = await fetch(`${API_BASE}/api/quote`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      items: cart,
      discountCode: sessionStorage.getItem("discountCode") || "",
      country: "US",
    }),
  });
  return response.json();
}

async function renderCart() {
  const quote = await pricedCart();
  if (!quote.lines?.length) {
    main.innerHTML = `
      <section class="section">
        <h1 class="page-title">Your cart is empty</h1>
        <p><a class="button" href="/collections/all">Continue shopping</a></p>
      </section>
    `;
    return;
  }
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Cart</h1>
      <table class="cart-table">
        <thead><tr><th>Item</th><th>Quantity</th><th>Price</th><th></th></tr></thead>
        <tbody>
          ${quote.lines
            .map(
              (line) => `
                <tr>
                  <td>
                    <div class="cart-item">
                      <img src="${line.image}" alt="${line.title}">
                      <div>
                        <a href="/products/${line.handle}"><strong>${line.title}</strong></a>
                        <div class="note">${line.variantTitle === "Default Title" ? "" : line.variantTitle}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="qty">
                      <button type="button" data-qty="${line.variantId}" data-delta="-1">-</button>
                      <span>${line.quantity}</span>
                      <button type="button" data-qty="${line.variantId}" data-delta="1">+</button>
                    </div>
                  </td>
                  <td>${money(line.linePrice)}</td>
                  <td><button class="text-btn" type="button" data-remove="${line.variantId}">Remove</button></td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
      <div class="summary">
        <p><span>Subtotal</span><strong>${money(quote.subtotal)}</strong></p>
        ${Number(quote.discount) > 0 ? `<p><span>Discount ${quote.discountCode}</span><strong>-${money(quote.discount)}</strong></p>` : ""}
        <p><span>US shipping</span><strong>${quote.shipping == null ? "Unavailable" : money(quote.shipping)}</strong></p>
        <p><span>Tax</span><strong>${quote.tax == null ? "Not confirmed" : money(quote.tax)}</strong></p>
        <p><span>Total</span><strong>${money(quote.total)}</strong></p>
        <p><a class="button" href="/checkout">Checkout</a></p>
      </div>
    </section>
  `;

  main.querySelectorAll("[data-qty]").forEach((button) => {
    button.addEventListener("click", () => {
      const cart = readCart();
      const item = cart.find((entry) => entry.variantId === button.dataset.qty);
      if (!item) return;
      item.quantity += Number(button.dataset.delta);
      writeCart(cart.filter((entry) => entry.quantity > 0));
      renderCart();
    });
  });
  main.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      writeCart(readCart().filter((entry) => entry.variantId !== button.dataset.remove));
      renderCart();
    });
  });
}

async function renderCheckout() {
  const quote = await pricedCart();
  if (!quote.lines?.length) {
    window.location.href = "/cart";
    return;
  }
  const mode = await fetch(`${API_BASE}/api/checkout-mode`).then((response) => response.json());
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Checkout</h1>
      ${Array.isArray(mode.blockers) && mode.blockers.length ? `<ul class="note">${mode.blockers.map((item) => `<li>${item}</li>`).join("")}</ul>` : ""}
      ${Array.isArray(mode.fulfillmentBlockers) && mode.fulfillmentBlockers.length ? `<ul class="note">${mode.fulfillmentBlockers.map((item) => `<li>${item}</li>`).join("")}</ul>` : ""}
      <div class="summary" style="margin-left:0">
        ${quote.lines.map((line) => `<p><span>${line.title} x ${line.quantity}</span><strong>${money(line.linePrice)}</strong></p>`).join("")}
        <p><span>Subtotal</span><strong>${money(quote.subtotal)}</strong></p>
        <p><span>US shipping</span><strong>${quote.shipping == null ? "Unavailable" : money(quote.shipping)}</strong></p>
        <p><span>Tax</span><strong>${quote.tax == null ? "Not confirmed" : money(quote.tax)}</strong></p>
        <p><span>Total</span><strong>${money(quote.total)}</strong></p>
        ${quote.paintingShippingArranged ? `<p class="note">Original painting shipping is arranged after purchase.</p>` : ""}
      </div>
      <form class="form" id="checkout-form">
        <label>Discount code
          <input name="discountCode" value="${sessionStorage.getItem("discountCode") || ""}" placeholder="FIREFLY15">
        </label>
        <button class="button secondary" type="button" id="apply-discount">Apply code</button>
        ${Number(quote.discount) > 0 ? `<p>Discount ${quote.discountCode}: -${money(quote.discount)}</p><p><strong>Total ${money(quote.total)}</strong></p>` : ""}
        <label>Name
          <input name="name" required>
        </label>
        <label>Email
          <input name="email" type="email" required>
        </label>
        <button class="button" type="submit">${mode.mode === "live" ? "Pay with Stripe" : "Continue to preview checkout"}</button>
      </form>
    </section>
  `;

  document.getElementById("apply-discount").addEventListener("click", () => {
    const code = document.querySelector('#checkout-form [name="discountCode"]').value;
    sessionStorage.setItem("discountCode", code);
    renderCheckout();
  });

  document.getElementById("checkout-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const discountCode = String(form.get("discountCode") || "");
    sessionStorage.setItem("discountCode", discountCode);
    const payload = {
      items: readCart(),
      discountCode,
      country: "US",
      name: form.get("name"),
      email: form.get("email"),
    };
    const response = await fetch(`${API_BASE}/api/checkout`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      alert(data.error || "Checkout could not start.");
      return;
    }
    if (data.mode === "live" && data.url) {
      window.location.href = data.url;
      return;
    }
    sessionStorage.setItem("previewCustomer", JSON.stringify({ name: payload.name, email: payload.email, discountCode }));
    window.location.href = "/checkout/preview";
  });
}

async function renderPreviewCheckout() {
  const customer = JSON.parse(sessionStorage.getItem("previewCustomer") || "{}");
  const quote = await pricedCart();
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Preview checkout</h1>
      <div class="notice">
        This is a labeled preview. No card is charged, no Stripe payment is created, and nothing is sent to Printify.
      </div>
      <div class="summary" style="margin-left:0">
        ${quote.lines.map((line) => `<p><span>${line.title} x ${line.quantity}</span><strong>${money(line.linePrice)}</strong></p>`).join("")}
        ${Number(quote.discount) > 0 ? `<p><span>Discount ${quote.discountCode}</span><strong>-${money(quote.discount)}</strong></p>` : ""}
        <p><span>US shipping</span><strong>${quote.shipping == null ? "Unavailable" : money(quote.shipping)}</strong></p>
        <p><span>Tax</span><strong>${quote.tax == null ? "Not confirmed" : money(quote.tax)}</strong></p>
        <p><span>Total</span><strong>${money(quote.total)}</strong></p>
      </div>
      <p class="note">Name: ${customer.name || ""}<br>Email: ${customer.email || ""}</p>
      ${quote.hasManualItem ? `<p class="note">The original painting stays in this order for manual follow-up. It is not a Printify item.</p>` : ""}
      <p><button class="button" id="finish-preview">Complete preview order</button></p>
    </section>
  `;
  document.getElementById("finish-preview").addEventListener("click", async () => {
    const response = await fetch(`${API_BASE}/api/preview-order`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: readCart(),
        discountCode: customer.discountCode || "",
        name: customer.name || "",
        email: customer.email || "",
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      alert(data.error || "Preview order could not be saved.");
      return;
    }
    writeCart([]);
    sessionStorage.setItem("previewResult", JSON.stringify(data));
    window.location.href = "/checkout/preview-complete";
  });
}

function renderPreviewComplete() {
  const data = JSON.parse(sessionStorage.getItem("previewResult") || "{}");
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Preview order recorded</h1>
      <div class="notice">
        ${data.note || "Preview only. No payment was taken and nothing was sent to Printify."}
      </div>
      <p>Preview reference: ${data.orderId || "none"}</p>
      <p>Payment taken: no</p>
      <p>Printify order submitted: no</p>
      <p><a class="button" href="/collections/all">Continue shopping</a></p>
    </section>
  `;
}

async function renderSuccess() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id");
  const status = await fetch(`${API_BASE}/api/order-status?session_id=${encodeURIComponent(sessionId || "")}`).then((response) => response.json());
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Order status</h1>
      <div class="notice">
        ${
          status.paymentTaken
            ? "Stripe reports this checkout as paid."
            : "Payment is not confirmed. This page does not treat an unpaid checkout as a completed order."
        }
      </div>
      <p>Payment taken: ${status.paymentTaken ? "yes" : "no"}</p>
      <p>Printify submitted: ${status.fulfillment?.printifySubmitted ? "yes" : "no"}</p>
    </section>
  `;
}

function renderContact() {
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Contact</h1>
      <p>New drops, live sets and Rowdy Hop dances at <a href="https://www.tiktok.com/@rowdyhop">@rowdyhop</a>.</p>
    </section>
  `;
}

function renderAccount() {
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Account</h1>
      <p>Checkout is guest checkout. There is no separate customer login on this store.</p>
      <p><a class="button" href="/cart">View cart</a></p>
    </section>
  `;
}

function renderSearch() {
  const query = new URLSearchParams(window.location.search).get("q") || "";
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? catalog.products.filter((product) => `${product.title} ${product.handle}`.toLowerCase().includes(needle))
    : catalog.products;
  main.innerHTML = `
    <section class="section">
      <h1 class="page-title">Search</h1>
      <form class="form" id="search-form">
        <label>Search products
          <input name="q" value="${query.replace(/"/g, "&quot;")}" placeholder="Search">
        </label>
        <button class="button" type="submit">Search</button>
      </form>
      <div class="grid" style="margin-top:28px">${matches.map(card).join("") || `<p class="empty">No products match that search.</p>`}</div>
    </section>
  `;
  document.getElementById("search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const next = String(new FormData(event.target).get("q") || "").trim();
    history.pushState({}, "", next ? `/search?q=${encodeURIComponent(next)}` : "/search");
    renderSearch();
  });
}

function markCurrentNav(path) {
  document.querySelectorAll(".desktop-nav a, .mobile-nav a").forEach((link) => {
    const href = link.getAttribute("href");
    const current = href === path || (path === "/" && href === "/");
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

async function route() {
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  markCurrentNav(path);
  mobileNav.classList.remove("open");
  mobileNav.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  if (path === "/") renderHome();
  else if (path.startsWith("/collections/")) renderCollection(path.split("/")[2]);
  else if (path.startsWith("/products/")) renderProduct(path.split("/")[2]);
  else if (path === "/cart") await renderCart();
  else if (path === "/checkout") await renderCheckout();
  else if (path === "/checkout/preview") await renderPreviewCheckout();
  else if (path === "/checkout/preview-complete") renderPreviewComplete();
  else if (path === "/checkout/success") await renderSuccess();
  else if (path === "/pages/contact") renderContact();
  else if (path === "/pages/account") renderAccount();
  else if (path === "/search") renderSearch();
  else main.innerHTML = `<section class="section"><h1 class="page-title">Page not found</h1></section>`;
  window.scrollTo(0, 0);
}

function navigate(event) {
  const link = event.target.closest("a");
  if (!link || link.target === "_blank" || link.origin !== window.location.origin) return;
  if (link.pathname.startsWith("/api/")) return;
  event.preventDefault();
  history.pushState({}, "", link.href);
  route();
}

menuBtn.addEventListener("click", () => {
  const open = mobileNav.classList.toggle("open");
  mobileNav.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
});

document.body.addEventListener("click", (event) => {
  const button = event.target.closest("[data-card-add]");
  if (!button) return;
  event.preventDefault();
  const cart = readCart();
  const existing = cart.find((item) => item.variantId === button.dataset.cardAdd);
  if (existing) existing.quantity += 1;
  else cart.push({ variantId: button.dataset.cardAdd, quantity: 1 });
  writeCart(cart);
  button.textContent = "Added to cart";
});

document.body.addEventListener("click", navigate);
window.addEventListener("popstate", route);

catalog = await fetch("/data/catalog.json").then((response) => response.json());
updateCartCount();
await route();
