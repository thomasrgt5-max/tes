/* ═══════════════════════════════════════
   SOMI Theme — JavaScript
   ═══════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  // ── HEADER SCROLL ──
  const header = document.getElementById('site-header');
  window.addEventListener('scroll', () => {
    header && header.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  // ── CART DRAWER ──
  const cartDrawer  = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-overlay');
  const cartToggle  = document.getElementById('cart-toggle');
  const cartClose   = document.getElementById('cart-close');

  const openCart  = () => { cartDrawer?.classList.add('open');  cartOverlay?.classList.add('open');  document.body.style.overflow = 'hidden'; };
  const closeCart = () => { cartDrawer?.classList.remove('open'); cartOverlay?.classList.remove('open'); document.body.style.overflow = ''; };

  cartToggle?.addEventListener('click', openCart);
  cartClose?.addEventListener('click', closeCart);
  cartOverlay?.addEventListener('click', closeCart);

  // ── CART STATE ──
  let cart = { items: [], total: 0 };

  window.refreshCart = async () => {
    try {
      const res  = await fetch('/cart.js');
      const data = await res.json();
      cart = data;
      updateCartUI(data);
    } catch (e) {
      console.warn('Cart fetch failed', e);
    }
  };

  function updateCartUI(data) {
    const count     = document.getElementById('cart-count');
    const empty     = document.getElementById('cart-empty');
    const itemsWrap = document.getElementById('cart-items');
    const footer    = document.getElementById('cart-footer');
    const subtotal  = document.getElementById('cart-subtotal-price');

    if (!count) return;

    const itemCount = data.item_count || 0;
    count.textContent = itemCount;

    if (itemCount === 0) {
      empty && (empty.style.display = 'flex');
      itemsWrap && (itemsWrap.style.display = 'none');
      footer && (footer.style.display = 'none');
    } else {
      empty && (empty.style.display = 'none');
      itemsWrap && (itemsWrap.style.display = 'block');
      footer && (footer.style.display = 'block');
      if (subtotal) subtotal.textContent = formatMoney(data.total_price);
      renderCartItems(data.items, itemsWrap);
    }
  }

  function renderCartItems(items, container) {
    container.innerHTML = items.map(item => `
      <div class="cart-item" data-key="${item.key}">
        ${item.image
          ? `<img class="cart-item__img" src="${item.image}" alt="${escapeHtml(item.product_title)}" loading="lazy">`
          : `<div class="cart-item__img" style="background:var(--mist);display:flex;align-items:center;justify-content:center;font-size:28px">🧴</div>`}
        <div class="cart-item__details">
          <div class="cart-item__name">${escapeHtml(item.product_title)}</div>
          ${item.variant_title !== 'Default Title'
            ? `<div class="cart-item__variant">${escapeHtml(item.variant_title)}</div>` : ''}
          <div style="display:flex;align-items:center;gap:12px;margin-top:8px">
            <div class="product-qty" style="transform:scale(0.85);transform-origin:left">
              <button class="qty-btn" onclick="updateQty('${item.key}', ${item.quantity - 1})">−</button>
              <input class="qty-input" value="${item.quantity}" readonly style="width:36px">
              <button class="qty-btn" onclick="updateQty('${item.key}', ${item.quantity + 1})">+</button>
            </div>
            <div class="cart-item__price">${formatMoney(item.final_line_price)}</div>
          </div>
        </div>
        <button class="cart-item__remove" onclick="removeItem('${item.key}')" aria-label="Supprimer">✕</button>
      </div>
    `).join('');
  }

  function formatMoney(cents) {
    return (cents / 100).toFixed(2).replace('.', ',') + ' €';
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(str || ''));
    return d.innerHTML;
  }

  // ── ADD TO CART ──
  window.addToCart = async (event, btn) => {
    event.preventDefault();
    event.stopPropagation();
    const variantId = btn.dataset.productId;
    if (!variantId) return;

    const original = btn.textContent;
    btn.textContent = '✓ Ajouté !';
    btn.style.background = 'rgba(181,196,177,0.95)';

    try {
      await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: parseInt(variantId), quantity: 1 })
      });
      await window.refreshCart();
      setTimeout(openCart, 200);
    } catch (e) {
      console.warn('Add to cart failed', e);
    }

    setTimeout(() => {
      btn.textContent = original;
      btn.style.background = '';
    }, 1800);
  };

  // ── UPDATE QUANTITY ──
  window.updateQty = async (key, qty) => {
    if (qty < 1) { removeItem(key); return; }
    try {
      await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: qty })
      });
      await window.refreshCart();
    } catch (e) { console.warn(e); }
  };

  window.removeItem = async (key) => {
    try {
      await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: 0 })
      });
      await window.refreshCart();
    } catch (e) { console.warn(e); }
  };

  // ── CHECKOUT ──
  document.getElementById('cart-checkout')?.addEventListener('click', () => {
    window.location.href = '/checkout';
  });

  // ── INITIAL CART LOAD ──
  window.refreshCart();

  // ── MOBILE NAV ──
  const navToggle  = document.getElementById('nav-toggle');
  const navLinks   = document.querySelector('.nav-links');
  navToggle?.addEventListener('click', () => {
    const open = navLinks?.style.display === 'flex';
    if (navLinks) {
      navLinks.style.display = open ? 'none' : 'flex';
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '100%';
      navLinks.style.left = '0';
      navLinks.style.right = '0';
      navLinks.style.background = 'var(--cream)';
      navLinks.style.padding = '24px 60px';
      navLinks.style.borderBottom = '1px solid var(--border)';
      navLinks.style.gap = '20px';
    }
  });

  // ── SCROLL REVEAL ──
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.product-card, .ritual-step, .testimonial-card, .brand-stat').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity .6s ease, transform .6s ease';
    observer.observe(el);
  });

});
