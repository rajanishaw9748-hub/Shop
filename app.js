let currentUser = null;
let allPanels = [];
let allHeadings = [];
let allHeadCategories = [];
let allCategories = [];
let allGlobalSteps = [];
let allWarehouses = [];
let allPartners = [];
let allProducts = [];
let allCustomers = [];
let currentCartItems = [];
let currentCartGrandTotal = 0;

let activePage = 'home';
let pageHistory = [];
let activeProductFilter = 'all';
let activeWarehouseFilter = 'ALL';
let activeSplitCatId = '';
let activeSplitVarietyId = '';
let activeSplitStepName = '';
let activeManageCatId = '';

let createProdImages = [];
let createProdSelectedWhIds = [];
let editProdImages = [];
let editProdSelectedWhIds = [];
let purchaseEntries = [];
let cartWeightEditorOpen = {};

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function api(url, opts = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (currentUser?.id) headers['x-user-id'] = currentUser.id;
  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid JSON response' }));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function isCustomerRole() {
  return currentUser && currentUser.role === 'customer';
}

function isAdminRole() {
  return currentUser && currentUser.role === 'admin';
}

function getStockStatus(p) {
  const total = Number(p.totalStock || 0);
  const thr = Number(p.lowStockThreshold || 0);
  if (total <= 0) return { label: 'Out of Stock', cls: 'stock-out', key: 'out' };
  if (total <= thr) return { label: 'Low Stock', cls: 'stock-low', key: 'low' };
  return { label: 'In Stock', cls: 'stock-ok', key: 'ok' };
}

function formatWeight(grams) {
  const g = Math.max(0, Math.round(Number(grams || 0)));
  if (g >= 1000) {
    const kg = Math.floor(g / 1000);
    const rem = g % 1000;
    return rem ? `${kg}kg ${rem}g` : `${kg}kg`;
  }
  return `${g}g`;
}

function formatStock(p) {
  return p.unitMode === 'weight' ? formatWeight(p.totalStock) : `${Number(p.totalStock || 0)} pcs`;
}

function getMatchedWeightSlab(prod, grams) {
  const slabs = prod?.purchaseEntries?.[0]?.slabs || [];
  const toGrams = (val, unit) => (unit === 'kg' ? Number(val || 0) * 1000 : Number(val || 0));
  const matched = slabs.find((s) => {
    const minG = toGrams(s.min, s.minUnit || 'g');
    const maxG = toGrams(s.max, s.maxUnit || 'g');
    return grams >= minG && grams <= maxG;
  }) || slabs[slabs.length - 1] || slabs[0];
  const ratePerKg = Number(matched?.ratePerKg ?? prod?.mrp ?? 100);
  const amount = Math.round((grams / 1000) * ratePerKg * 100) / 100;
  const label = matched
    ? `${matched.min}${matched.minUnit || 'g'} to ${matched.max}${matched.maxUnit || 'g'} → ₹${ratePerKg}/kg`
    : `₹${ratePerKg}/kg`;
  return { ratePerKg, amount, label };
}

function getMatchedPieceSlab(prod, qty) {
  const slabs = prod?.purchaseEntries?.[0]?.slabs || [];
  const matched = slabs.find((s) => qty >= Number(s.min || 0) && qty <= Number(s.max || Infinity))
    || slabs[slabs.length - 1]
    || slabs[0];
  const rate = Number(matched?.rate ?? prod?.mrp ?? 10);
  const amount = Math.round(qty * rate * 100) / 100;
  const label = matched
    ? `${matched.min} to ${matched.max} pcs → ₹${rate}/pc`
    : `₹${rate}/pc`;
  return { rate, amount, label };
}

function getCartItemForProduct(productId) {
  return (currentCartItems || []).find((i) => i.productId === productId) || null;
}

// ==================== STRICT KG/G & PIECE INPUT HELPERS ====================
function syncProductWeightInputs(prodId, source) {
  const prod = allProducts.find((p) => p.id === prodId);
  if (!prod) return;
  const kgEl = document.getElementById(`pw_kg_${prodId}`);
  const gEl = document.getElementById(`pw_g_${prodId}`);
  const amtEl = document.getElementById(`pw_amt_${prodId}`);
  const lineEl = document.getElementById(`pw_line_${prodId}`);
  if (!kgEl || !gEl) return;

  // Keep kg strictly in kg field and gram strictly in gram field (no auto-carry/conversion)
  let kgVal = parseFloat(kgEl.value);
  let gVal = parseFloat(gEl.value);
  if (!Number.isFinite(kgVal) || kgVal < 0) kgVal = 0;
  if (!Number.isFinite(gVal) || gVal < 0) gVal = 0;

  if (source === 'kg' && kgEl.value !== '') kgEl.value = String(kgVal);
  if (source === 'g' && gEl.value !== '') gEl.value = String(gVal);

  const totalGrams = Math.round((kgVal * 1000) + gVal);
  const calc = getMatchedWeightSlab(prod, Math.max(0, totalGrams));
  if (amtEl) amtEl.value = totalGrams >= 10 ? calc.amount.toFixed(2) : '0.00';
  if (lineEl) {
    lineEl.textContent = totalGrams >= 10
      ? `Total: ${kgVal}kg ${gVal}g → ₹${calc.amount.toFixed(2)} (${calc.label})`
      : 'Minimum 10g required';
  }
}

function stepProductPieceQty(prodId, delta) {
  const prod = allProducts.find((p) => p.id === prodId);
  if (!prod) return;
  const valEl = document.getElementById(`pp_val_${prodId}`);
  const lineEl = document.getElementById(`pp_line_${prodId}`);
  if (!valEl) return;
  let qty = parseInt(valEl.textContent, 10) || 1;
  qty = Math.max(1, qty + delta);
  valEl.textContent = String(qty);
  if (lineEl) {
    const calc = getMatchedPieceSlab(prod, qty);
    lineEl.textContent = `${qty} pcs → ₹${calc.amount.toFixed(2)} (${calc.label})`;
  }
}

function syncCartWeightInputs(prodId, source) {
  const prod = allProducts.find((p) => p.id === prodId);
  if (!prod) return;
  const kgEl = document.getElementById(`cw_kg_${prodId}`);
  const gEl = document.getElementById(`cw_g_${prodId}`);
  const amtEl = document.getElementById(`cw_amt_${prodId}`);
  const lineEl = document.getElementById(`cw_line_${prodId}`);
  if (!kgEl || !gEl) return;

  // Keep kg strictly in kg field and gram strictly in gram field (no auto-carry/conversion)
  let kgVal = parseFloat(kgEl.value);
  let gVal = parseFloat(gEl.value);
  if (!Number.isFinite(kgVal) || kgVal < 0) kgVal = 0;
  if (!Number.isFinite(gVal) || gVal < 0) gVal = 0;

  if (source === 'kg' && kgEl.value !== '') kgEl.value = String(kgVal);
  if (source === 'g' && gEl.value !== '') gEl.value = String(gVal);

  const totalGrams = Math.round((kgVal * 1000) + gVal);
  const calc = getMatchedWeightSlab(prod, Math.max(0, totalGrams));
  if (amtEl) amtEl.value = totalGrams >= 10 ? calc.amount.toFixed(2) : '0.00';
  if (lineEl) {
    lineEl.textContent = totalGrams >= 10
      ? `Total: ${kgVal}kg ${gVal}g → ₹${calc.amount.toFixed(2)} (${calc.label})`
      : 'Minimum 10g required';
  }
}

function toggleCartWeightEditor(prodId) {
  cartWeightEditorOpen[prodId] = !cartWeightEditorOpen[prodId];
  renderCartPage();
}

async function applyCartWeightUpdate(prodId) {
  const kgEl = document.getElementById(`cw_kg_${prodId}`);
  const gEl = document.getElementById(`cw_g_${prodId}`);
  const kgVal = Math.max(0, parseFloat(kgEl?.value || '0') || 0);
  const gVal = Math.max(0, parseFloat(gEl?.value || '0') || 0);
  const totalGrams = Math.round((kgVal * 1000) + gVal);
  if (totalGrams < 10) {
    showToast('Minimum weight 10g required');
    return;
  }
  try {
    await api('/api/cart/update', {
      method: 'POST',
      body: JSON.stringify({ productId: prodId, qty: totalGrams })
    });
    cartWeightEditorOpen[prodId] = false;
    await refreshCart();
    renderAllProducts();
    if (activePage === 'categories' && activeSplitCatId) renderCustomerSplitView();
    showToast(`Cart updated to ${kgVal}kg ${gVal}g`);
  } catch (err) {
    showToast(err.message);
  }
}

async function addToCartExact(prodId) {
  const prod = allProducts.find((p) => p.id === prodId);
  if (!prod) return;
  let qty = 1;
  if (prod.unitMode === 'weight') {
    const kgEl = document.getElementById(`pw_kg_${prodId}`);
    const gEl = document.getElementById(`pw_g_${prodId}`);
    const kgVal = Math.max(0, parseFloat(kgEl?.value || '0') || 0);
    const gVal = Math.max(0, parseFloat(gEl?.value || '0') || 0);
    qty = Math.round((kgVal * 1000) + gVal);
    if (qty < 10) {
      showToast('Minimum weight 10g required');
      return;
    }
  } else {
    const valEl = document.getElementById(`pp_val_${prodId}`);
    qty = Math.max(1, parseInt(valEl?.textContent || '1', 10) || 1);
  }

  try {
    await api('/api/cart/add', {
      method: 'POST',
      body: JSON.stringify({ productId: prodId, qty })
    });
    await refreshCart();
    if (prod.unitMode === 'weight') {
      const kgVal = Math.max(0, parseFloat(document.getElementById(`pw_kg_${prodId}`)?.value || '0') || 0);
      const gVal = Math.max(0, parseFloat(document.getElementById(`pw_g_${prodId}`)?.value || '0') || 0);
      showToast(`Cart set to ${kgVal}kg ${gVal}g`);
    } else {
      showToast(`Cart set to ${qty} pcs`);
    }
  } catch (err) {
    showToast(err.message);
  }
}

async function updateCartQtyDelta(prodId, delta) {
  const item = getCartItemForProduct(prodId);
  if (!item) return;
  const prod = allProducts.find((p) => p.id === prodId);
  const step = prod?.unitMode === 'weight' ? 100 : 1;
  const nextQty = Number(item.qty || 0) + (delta * step);
  if (nextQty <= 0) {
    await removeFromCart(prodId);
    return;
  }
  try {
    await api('/api/cart/update', {
      method: 'POST',
      body: JSON.stringify({ productId: prodId, qty: nextQty })
    });
    await refreshCart();
    renderAllProducts();
    if (activePage === 'categories' && activeSplitCatId) renderCustomerSplitView();
  } catch (err) {
    showToast(err.message);
  }
}

async function removeFromCart(prodId) {
  try {
    await api('/api/cart/remove', {
      method: 'POST',
      body: JSON.stringify({ productId: prodId })
    });
    await refreshCart();
    renderAllProducts();
    if (activePage === 'categories' && activeSplitCatId) renderCustomerSplitView();
    showToast('Item removed from cart');
  } catch (err) {
    showToast(err.message);
  }
}

// ==================== PRODUCT CARD RENDERING ====================
function buildProductPhotoHtml(p) {
  const imgs = Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);
  const sticker = String(p.sticker || '').trim();
  const stickerCls = sticker === 'Non-Veg' ? 'non-veg' : (sticker === 'Egg' ? 'egg' : '');
  const badgeHtml = sticker ? `<span class="prod-sticker-badge ${stickerCls}">${escapeHtml(sticker)}</span>` : '';

  if (imgs.length > 1) {
    return `<div class="prod-photo-scroll-wrap prod-clickable-area" onclick="openProductModal('${p.id}')">
      <div class="prod-photo-scroll-track">
        ${imgs.map((src) => `<img src="${src}" class="prod-photo-scroll-item" alt="${escapeHtml(p.name)}" />`).join('')}
      </div>
      ${badgeHtml}
    </div>`;
  }
  if (imgs.length === 1) {
    return `<div class="prod-photo-box prod-clickable-area" style="position:relative;" onclick="openProductModal('${p.id}')">
      <img src="${imgs[0]}" alt="${escapeHtml(p.name)}" />
      ${badgeHtml}
    </div>`;
  }
  return `<div class="prod-photo-box prod-clickable-area" style="position:relative;" onclick="openProductModal('${p.id}')">
    <span class="prod-photo-placeholder">No Photo</span>
    ${badgeHtml}
  </div>`;
}

function buildProductCardHtml(p) {
  const st = getStockStatus(p);
  const priceLabel = p.priceLabel === 'Price' ? 'Price' : 'MRP';
  const mrpCls = p.priceCrossed ? 'prod-price-crossed' : '';
  const whNames = (p.warehouseNames && p.warehouseNames.length) ? p.warehouseNames.join(', ') : (p.warehouseName || '-');
  const slabs = p.purchaseEntries?.[0]?.slabs || [];
  const slabHtml = slabs.length
    ? slabs.map((s) => p.unitMode === 'weight'
      ? `<div>${s.min}${s.minUnit || 'g'} to ${s.max}${s.maxUnit || 'g'} → ₹${s.ratePerKg}/kg</div>`
      : `<div>${s.min} to ${s.max} pcs → ₹${s.rate}/pc</div>`).join('')
    : '<div>Standard pricing</div>';

  let actionHtml = '';
  if (isCustomerRole()) {
    const existingCartItem = getCartItemForProduct(p.id);
    if (p.unitMode === 'weight') {
      const initGrams = existingCartItem ? Number(existingCartItem.qty || 100) : 100;
      const initKg = Math.floor(initGrams / 1000);
      const initG = initGrams % 1000;
      const calc = getMatchedWeightSlab(p, initGrams);
      actionHtml = `
        <div class="cust-weight-3box">
          <label>kg <input type="number" min="0" step="1" id="pw_kg_${p.id}" value="${initKg}" oninput="syncProductWeightInputs('${p.id}','kg')" /></label>
          <label>gram <input type="number" min="0" step="10" id="pw_g_${p.id}" value="${initG}" oninput="syncProductWeightInputs('${p.id}','g')" /></label>
          <label>amount (₹) <input type="text" class="cust-amt-readonly" id="pw_amt_${p.id}" value="${calc.amount.toFixed(2)}" readonly /></label>
        </div>
        <div class="cust-calc-line" id="pw_line_${p.id}">Total: ${initKg}kg ${initG}g → ₹${calc.amount.toFixed(2)} (${calc.label})</div>
        <button type="button" class="btn primary small" style="width:100%;" onclick="addToCartExact('${p.id}')">Add to Cart</button>
      `;
    } else {
      const initQty = existingCartItem ? Math.max(1, Number(existingCartItem.qty || 1)) : 1;
      const calc = getMatchedPieceSlab(p, initQty);
      actionHtml = `
        <div class="cust-qty-stepper">
          <button type="button" class="cust-qty-btn minus" onclick="stepProductPieceQty('${p.id}', -1)">−</button>
          <span class="cust-qty-val" id="pp_val_${p.id}">${initQty}</span>
          <button type="button" class="cust-qty-btn plus" onclick="stepProductPieceQty('${p.id}', 1)">+</button>
        </div>
        <div class="cust-calc-line" id="pp_line_${p.id}">${initQty} pcs → ₹${calc.amount.toFixed(2)} (${calc.label})</div>
        <button type="button" class="btn primary small" style="width:100%;" onclick="addToCartExact('${p.id}')">Add to Cart</button>
      `;
    }
  } else if (isAdminRole()) {
    actionHtml = `
      <div class="form-actions">
        <button type="button" class="btn small" onclick="openEditProduct('${p.id}')">Edit</button>
        <button type="button" class="btn danger small" onclick="deleteProduct('${p.id}')">Delete</button>
      </div>
    `;
  }

  return `
    <div class="prod-card">
      <div>
        ${buildProductPhotoHtml(p)}
        <div class="prod-clickable-area" onclick="openProductModal('${p.id}')">
          <div style="display:flex;justify-content:space-between;align-items:start;gap:6px;">
            <strong style="font-size:0.95rem;">${escapeHtml(p.name)}</strong>
            <span class="stock-tag ${st.cls}">${st.label}</span>
          </div>
          ${p.size ? `<div class="prod-size-tag">${escapeHtml(p.size)}</div>` : ''}
          <div class="muted">${escapeHtml(p.category || '-')} ${p.variety ? `• ${escapeHtml(p.variety)}` : ''} ${p.step ? `• ${escapeHtml(p.step)}` : ''}</div>
          <div class="price mt-8">${priceLabel}: <span class="${mrpCls}">₹${Number(p.mrp || 0).toFixed(2)}</span></div>
          <div class="muted">Stock: ${formatStock(p)}</div>
          <div class="muted" style="font-size:0.72rem;">WH: ${escapeHtml(whNames)}</div>
        </div>
        <div class="slab-list mt-8">${slabHtml}</div>
      </div>
      <div class="mt-8">${actionHtml}</div>
    </div>
  `;
}

function openProductModal(prodId) {
  const p = allProducts.find((x) => x.id === prodId);
  if (!p) return;
  document.getElementById('prodFsTitle').textContent = p.name;
  const body = document.getElementById('prodFsBody');
  const slabs = p.purchaseEntries?.[0]?.slabs || [];
  const slabHtml = slabs.length
    ? slabs.map((s) => p.unitMode === 'weight'
      ? `<div>${s.min}${s.minUnit || 'g'} to ${s.max}${s.maxUnit || 'g'} → ₹${s.ratePerKg}/kg</div>`
      : `<div>${s.min} to ${s.max} pcs → ₹${s.rate}/pc</div>`).join('')
    : '<div>Standard pricing</div>';
  body.innerHTML = `
    ${buildProductPhotoHtml(p)}
    <div>
      <h3 style="font-size:1.15rem;">${escapeHtml(p.name)}</h3>
      ${p.size ? `<div class="prod-size-tag">${escapeHtml(p.size)}</div>` : ''}
      <div class="muted mt-8">${escapeHtml(p.category || '')} ${p.variety ? `• ${escapeHtml(p.variety)}` : ''} ${p.step ? `• ${escapeHtml(p.step)}` : ''}</div>
      <div class="price mt-8">${p.priceLabel === 'Price' ? 'Price' : 'MRP'}: <span class="${p.priceCrossed ? 'prod-price-crossed' : ''}">₹${Number(p.mrp || 0).toFixed(2)}</span></div>
      ${p.replacementTime ? `<div class="prod-fs-replacement-box mt-8">Replacement: ${escapeHtml(p.replacementTime)}</div>` : ''}
      <div class="slab-list mt-12">${slabHtml}</div>
    </div>
  `;
  document.getElementById('prodFullScreenModal').classList.remove('hidden');
}

function closeProductModal() {
  document.getElementById('prodFullScreenModal').classList.add('hidden');
}

// ==================== CART RENDERING ====================
async function refreshCart() {
  if (!currentUser) return;
  try {
    const res = await api('/api/cart');
    currentCartItems = res.items || [];
    currentCartGrandTotal = Number(res.grandTotal || 0);
    updateFloatingCartUi();
    if (activePage === 'cart') renderCartPage();
  } catch (err) {
    console.error(err);
  }
}

function updateFloatingCartUi() {
  const pill = document.getElementById('custFloatingCart');
  const offer = document.getElementById('custOfferStrip');
  if (!pill) return;
  if (isCustomerRole() && currentCartItems.length > 0 && activePage !== 'cart') {
    document.getElementById('custFloatingCartCount').textContent = `${currentCartItems.length} item${currentCartItems.length > 1 ? 's' : ''}`;
    document.getElementById('custFloatingCartTotal').textContent = `₹${currentCartGrandTotal.toFixed(2)}`;
    pill.classList.remove('hidden');
    if (offer) offer.classList.remove('hidden');
  } else {
    pill.classList.add('hidden');
    if (offer) offer.classList.add('hidden');
  }
}

function renderCartPage() {
  const wrap = document.getElementById('cartItemsContainer');
  if (!wrap) return;
  if (!currentCartItems.length) {
    wrap.innerHTML = `<div class="card"><p class="muted">Your shopping cart is empty.</p><button type="button" class="btn primary small mt-12" onclick="navigateTo('all_products')">Browse Products</button></div>`;
    return;
  }

  let itemsHtml = '<div class="cart-items-card-list">';
  currentCartItems.forEach((item) => {
    const prod = allProducts.find((p) => p.id === item.productId) || {};
    const img = (prod.images && prod.images[0]) || prod.image || '';
    const thumbHtml = img ? `<img src="${img}" alt="${escapeHtml(item.name)}" />` : escapeHtml((item.name || '?')[0].toUpperCase());
    const isWeight = item.unitMode === 'weight' || prod.unitMode === 'weight';
    const editorOpen = Boolean(cartWeightEditorOpen[item.productId]);
    let editorHtml = '';
    if (isWeight && editorOpen) {
      const totalG = Number(item.qty || 0);
      const kgPart = Math.floor(totalG / 1000);
      const gPart = totalG % 1000;
      const calc = getMatchedWeightSlab(prod, totalG);
      editorHtml = `
        <div class="cart-row-editor-wrap">
          <div class="cart-weight-editor">
            <div class="cust-weight-3box">
              <label>kg <input type="number" min="0" step="1" id="cw_kg_${item.productId}" value="${kgPart}" oninput="syncCartWeightInputs('${item.productId}','kg')" /></label>
              <label>gram <input type="number" min="0" step="10" id="cw_g_${item.productId}" value="${gPart}" oninput="syncCartWeightInputs('${item.productId}','g')" /></label>
              <label>amount (₹) <input type="text" class="cust-amt-readonly" id="cw_amt_${item.productId}" value="${calc.amount.toFixed(2)}" readonly /></label>
            </div>
            <div class="cust-calc-line" id="cw_line_${item.productId}">Total: ${kgPart}kg ${gPart}g → ₹${calc.amount.toFixed(2)} (${calc.label})</div>
            <div class="form-actions">
              <button type="button" class="btn primary small" onclick="applyCartWeightUpdate('${item.productId}')">Update Weight</button>
              <button type="button" class="btn small" onclick="toggleCartWeightEditor('${item.productId}')">Cancel</button>
            </div>
          </div>
        </div>
      `;
    }

    itemsHtml += `
      <div class="cart-row-card">
        <button type="button" class="cart-row-remove" onclick="removeFromCart('${item.productId}')" title="Remove">×</button>
        <div class="cart-row-thumb">${thumbHtml}</div>
        <div class="cart-row-body">
          <div class="cart-row-title">${escapeHtml(item.name)}</div>
          <div class="cart-row-meta">${escapeHtml(item.unitLabel || '')}</div>
          ${item.slabLabel ? `<span class="cart-slab-badge">${escapeHtml(item.slabLabel)}</span>` : ''}
          ${isWeight ? `<div class="cart-row-links"><button type="button" class="cart-dashed-link" onclick="toggleCartWeightEditor('${item.productId}')">${editorOpen ? 'Hide weight editor' : 'Edit kg / gram'}</button></div>` : ''}
        </div>
        <div class="cart-row-right">
          <div class="cart-green-stepper">
            <button type="button" onclick="updateCartQtyDelta('${item.productId}', -1)">−</button>
            <span>${isWeight ? escapeHtml(item.unitLabel || formatWeight(item.qty)) : item.qty}</span>
            <button type="button" onclick="updateCartQtyDelta('${item.productId}', 1)">+</button>
          </div>
          <div class="cart-row-price-wrap">
            <span class="cart-row-price">₹${Number(item.lineTotal || 0).toFixed(2)}</span>
          </div>
        </div>
        ${editorHtml}
      </div>
    `;
  });
  itemsHtml += '</div>';

  const billHtml = `
    <div class="cart-bill-card">
      <h3>Bill Details</h3>
      <div class="cart-bill-row">
        <span class="cart-bill-left"><span class="cart-bill-icon">🧾</span> Items total</span>
        <span class="cart-bill-right">₹${currentCartGrandTotal.toFixed(2)}</span>
      </div>
      <div class="cart-bill-row">
        <span class="cart-bill-left"><span class="cart-bill-icon">🚚</span> Delivery charge</span>
        <span class="cart-bill-right"><span class="cart-bill-free">FREE</span></span>
      </div>
      <div class="cart-bill-divider"></div>
      <div class="cart-bill-grand">
        <span>Grand total</span>
        <span>₹${currentCartGrandTotal.toFixed(2)}</span>
      </div>
    </div>
    <div class="cart-checkout-bar">
      <button type="button" class="btn primary" onclick="checkoutCart()">Place Order (₹${currentCartGrandTotal.toFixed(2)}) →</button>
    </div>
  `;

  wrap.innerHTML = itemsHtml + billHtml;
}

async function checkoutCart() {
  try {
    await api('/api/cart/checkout-with-payment', {
      method: 'POST',
      body: JSON.stringify({ paymentMethod: 'COD', deliveryCharge: 0, taxAmount: 0 })
    });
    await refreshCart();
    showToast('Order placed successfully!');
    navigateTo('profile');
  } catch (err) {
    showToast(err.message);
  }
}

// ==================== NAVIGATION & PAGES ====================
function getNavItems() {
  if (isCustomerRole()) {
    return [
      { id: 'home', label: 'Home' },
      { id: 'categories', label: 'Categories' },
      { id: 'all_products', label: 'Products' },
      { id: 'cart', label: 'Cart' },
      { id: 'profile', label: 'Profile' }
    ];
  }
  const items = [
    { id: 'home', label: 'Home' },
    { id: 'all_products', label: 'Products' },
    { id: 'categories', label: 'Categories' },
    { id: 'orders', label: 'Orders' }
  ];
  if (isAdminRole()) {
    items.push(
      { id: 'create_product', label: '+ Product' },
      { id: 'create_category', label: '+ Category' },
      { id: 'warehouses', label: 'Warehouses' },
      { id: 'partners', label: 'Partners' },
      { id: 'customers', label: 'Customers' },
      { id: 'payments', label: 'Payments' },
      { id: 'pnl', label: 'P&L' },
      { id: 'credentials', label: 'Credentials' }
    );
  }
  return items;
}

function navigateTo(pageId, pushHistory = true) {
  if (pushHistory && activePage && activePage !== pageId) pageHistory.push(activePage);
  activePage = pageId;
  document.querySelectorAll('.app-page').forEach((el) => el.classList.add('hidden'));
  const target = document.getElementById(`page_${pageId}`);
  if (target) target.classList.remove('hidden');

  document.body.classList.toggle('cust-split-active', isCustomerRole() && pageId === 'categories' && Boolean(activeSplitCatId));

  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.page === pageId));
  document.querySelectorAll('.cust-bottom-btn').forEach((b) => b.classList.toggle('active', b.dataset.custNav === pageId));
  document.getElementById('breadcrumbTrail').textContent = pageId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  if (pageId === 'all_products') renderAllProducts();
  if (pageId === 'categories') renderCategoriesPage();
  if (pageId === 'cart') refreshCart();
  if (pageId === 'orders') loadScopedOrdersPage();
  if (pageId === 'profile') loadProfilePage();
  if (pageId === 'create_product') initCreateProductForm();
  if (pageId === 'create_category') initCreateCategoryForm();
  if (pageId === 'warehouses') renderWarehousesPage();
  if (pageId === 'partners') renderPartnersPage();
  if (pageId === 'customers') loadCustomersPage();
  if (pageId === 'payments') loadPaymentsPage();
  if (pageId === 'pnl') loadPnlPage();
  if (pageId === 'credentials') loadCredentialsPage();

  updateFloatingCartUi();
}

function renderAllProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  const q = String(document.getElementById('productSearchInput')?.value || '').trim().toLowerCase();
  const list = allProducts.filter((p) => {
    if (activeWarehouseFilter && activeWarehouseFilter !== 'ALL') {
      if (!(p.warehouseIds || []).includes(activeWarehouseFilter)) return false;
    }
    const st = getStockStatus(p);
    if (activeProductFilter === 'low' && st.key !== 'low') return false;
    if (activeProductFilter === 'out' && st.key !== 'out') return false;
    if (q) {
      const hay = `${p.name} ${p.code} ${p.category} ${p.variety} ${p.step}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  grid.innerHTML = list.length ? list.map(buildProductCardHtml).join('') : '<p class="muted">No products found.</p>';
}

function renderCategoriesPage() {
  const wrap = document.getElementById('categoriesBrowseContent');
  if (!wrap) return;
  const adminBox = document.getElementById('adminCatHeadingControls');
  if (adminBox) adminBox.classList.toggle('hidden', !isAdminRole());

  if (isCustomerRole() && activeSplitCatId) {
    renderCustomerSplitView();
    return;
  }
  document.body.classList.remove('cust-split-active');

  const q = String(document.getElementById('catBrowseSearchInput')?.value || '').trim().toLowerCase();
  const filteredCats = allCategories.filter((c) => !q || String(c.name || '').toLowerCase().includes(q));
  const pastels = ['pastel-mint', 'pastel-peach', 'pastel-lavender', 'pastel-sage', 'pastel-amber', 'pastel-sky'];

  wrap.innerHTML = `
    <div class="cat-screenshot-heading">All Categories</div>
    <div class="cat-screenshot-grid">
      ${filteredCats.map((c, idx) => `
        <button type="button" class="cat-screenshot-card" onclick="openCategory('${c.id}')">
          <div class="cat-screenshot-thumb ${pastels[idx % pastels.length]}">
            ${c.image ? `<img src="${c.image}" class="cat-screenshot-img" alt="${escapeHtml(c.name)}" />` : `<strong style="font-size:1.3rem;">${escapeHtml((c.name || '?')[0])}</strong>`}
          </div>
          <span class="cat-screenshot-label">${escapeHtml(c.name)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function openCategory(catId) {
  if (isCustomerRole()) {
    activeSplitCatId = catId;
    activeSplitVarietyId = '';
    activeSplitStepName = '';
    document.body.classList.add('cust-split-active');
    renderCustomerSplitView();
  } else if (isAdminRole()) {
    activeManageCatId = catId;
    renderManageCategoryPage();
    navigateTo('manage_category');
  }
}

function renderCustomerSplitView() {
  const wrap = document.getElementById('categoriesBrowseContent');
  if (!wrap) return;
  const cat = allCategories.find((c) => c.id === activeSplitCatId) || allCategories[0];
  if (!cat) {
    wrap.innerHTML = '<p class="muted">No categories available.</p>';
    return;
  }
  activeSplitCatId = cat.id;
  const varieties = Array.isArray(cat.varieties) ? cat.varieties : [];
  if (activeSplitVarietyId && !varieties.some((v) => v.id === activeSplitVarietyId)) activeSplitVarietyId = '';
  const activeVar = varieties.find((v) => v.id === activeSplitVarietyId) || null;
  const steps = activeVar ? (activeVar.steps || []) : (cat.steps || []);

  const catProducts = allProducts.filter((p) => {
    if (String(p.category || '').toLowerCase() !== String(cat.name || '').toLowerCase()) return false;
    if (activeVar && String(p.varietyId || '') !== activeVar.id && String(p.variety || '').toLowerCase() !== String(activeVar.name || '').toLowerCase()) return false;
    if (activeSplitStepName && String(p.step || '').toLowerCase() !== activeSplitStepName.toLowerCase()) return false;
    return true;
  });

  wrap.innerHTML = `
    <div class="cust-split-layout">
      <aside class="cust-split-sidebar">
        ${allCategories.map((c) => `
          <button type="button" class="cust-split-cat-item ${c.id === cat.id ? 'active' : ''}" onclick="activeSplitCatId='${c.id}';activeSplitVarietyId='';activeSplitStepName='';renderCustomerSplitView();">
            <div class="cust-split-cat-thumb">${c.image ? `<img src="${c.image}" alt="" />` : escapeHtml((c.name || '?')[0])}</div>
            <span>${escapeHtml(c.name)}</span>
          </button>
        `).join('')}
      </aside>
      <div class="cust-split-content">
        <div class="cust-split-header">
          <h3>${escapeHtml(cat.name)}</h3>
          <button type="button" class="btn small" onclick="activeSplitCatId='';document.body.classList.remove('cust-split-active');renderCategoriesPage();">All Categories</button>
        </div>
        ${varieties.length ? `
          <div class="cust-varieties-slider">
            <button type="button" class="cust-variety-chip ${!activeSplitVarietyId ? 'active' : ''}" onclick="activeSplitVarietyId='';activeSplitStepName='';renderCustomerSplitView();">All</button>
            ${varieties.map((v) => `<button type="button" class="cust-variety-chip ${activeSplitVarietyId === v.id ? 'active' : ''}" onclick="activeSplitVarietyId='${v.id}';activeSplitStepName='';renderCustomerSplitView();">${escapeHtml(v.name)}</button>`).join('')}
          </div>
        ` : ''}
        ${steps.length ? `
          <div class="cust-steps-ticker-wrap">
            <div class="cust-steps-ticker-track">
              <button type="button" class="cust-step-ticker-chip ${!activeSplitStepName ? 'active' : ''}" onclick="activeSplitStepName='';renderCustomerSplitView();">All Steps</button>
              ${steps.map((s) => `<button type="button" class="cust-step-ticker-chip ${activeSplitStepName === s.name ? 'active' : ''}" onclick="activeSplitStepName='${escapeHtml(s.name)}';renderCustomerSplitView();">${escapeHtml(s.name)}</button>`).join('')}
            </div>
          </div>
        ` : ''}
        <div class="cust-split-prod-grid">
          ${catProducts.length ? catProducts.map(buildProductCardHtml).join('') : '<p class="muted">No products found in this selection.</p>'}
        </div>
      </div>
    </div>
  `;
}

// ==================== ORDERS & PROFILE ====================
async function loadScopedOrdersPage() {
  const wrap = document.getElementById('ordersListContainer');
  if (!wrap) return;
  try {
    const res = await api('/api/orders/scoped');
    const orders = res.orders || [];
    wrap.innerHTML = orders.length ? orders.map((o) => `
      <div class="card subcard mb-16">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <strong>${escapeHtml(o.id)}</strong>
          <span class="pill">${escapeHtml(o.custodyStage || o.status)}</span>
        </div>
        <div class="muted mt-8">Customer: ${escapeHtml(o.customerName)} • Total: ₹${Number(o.totalAmount || 0).toFixed(2)}</div>
      </div>
    `).join('') : '<p class="muted">No orders yet.</p>';
  } catch (err) {
    wrap.innerHTML = `<p class="muted">${escapeHtml(err.message)}</p>`;
  }
}

async function loadProfilePage() {
  const box = document.getElementById('profileDetailsBox');
  const ordWrap = document.getElementById('profileOrdersContainer');
  if (box && currentUser) {
    box.innerHTML = `
      <strong>${escapeHtml(currentUser.name)}</strong>
      <div class="muted">User ID: ${escapeHtml(currentUser.userId || '-')} • Mobile: ${escapeHtml(currentUser.mobile || '-')}</div>
      <div class="muted">Email: ${escapeHtml(currentUser.email || '-')}</div>
    `;
  }
  if (!ordWrap) return;
  try {
    const res = await api('/api/orders/scoped');
    const orders = res.orders || [];
    ordWrap.innerHTML = orders.length ? orders.map((o) => `
      <div class="card subcard mb-16">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong>${escapeHtml(o.id)}</strong>
          <span class="pill">${escapeHtml(o.custodyStage || o.status)}</span>
        </div>
        <div class="muted mt-8">Total: ₹${Number(o.totalAmount || 0).toFixed(2)} • Payment: ${escapeHtml(o.paymentMethod || 'COD')} (${escapeHtml(o.paymentStatus || 'PENDING')})</div>
      </div>
    `).join('') : '<p class="muted">No orders placed yet.</p>';
  } catch (err) {
    ordWrap.innerHTML = `<p class="muted">${escapeHtml(err.message)}</p>`;
  }
}

// ==================== ADMIN STUBS (PRESERVED) ====================
function initCreateProductForm() {
  const catSel = document.getElementById('prodCategory');
  if (catSel) {
    catSel.innerHTML = '<option value="">-- Select Category --</option>' + allCategories.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('');
  }
  const whList = document.getElementById('prodWhChecklist');
  if (whList) {
    whList.innerHTML = allWarehouses.map((w) => `
      <label class="wh-check-item">
        <span class="wh-check-left">
          <input type="checkbox" value="${w.id}" ${createProdSelectedWhIds.includes(w.id) ? 'checked' : ''} onchange="toggleCreateProdWh('${w.id}', this.checked)" />
          <span>${escapeHtml(w.firmName || w.name)} (${escapeHtml(w.id)})</span>
        </span>
      </label>
    `).join('');
  }
  if (!purchaseEntries.length) addPurchaseEntry();
  renderPurchaseEntries();
}

function toggleCreateProdWh(id, checked) {
  if (checked && !createProdSelectedWhIds.includes(id)) createProdSelectedWhIds.push(id);
  if (!checked) createProdSelectedWhIds = createProdSelectedWhIds.filter((x) => x !== id);
  document.getElementById('prodWhSelectedCount').textContent = `${createProdSelectedWhIds.length} Selected`;
}

function addPurchaseEntry() {
  purchaseEntries.push({
    purchasePrice: 0,
    mrp: 0,
    unitMode: 'weight',
    slabs: [{ min: 100, minUnit: 'g', max: 1, maxUnit: 'kg', ratePerKg: 100 }],
    stock: 10,
    stockUnit: 'kg',
    lowStockAlertQty: 2
  });
  renderPurchaseEntries();
}

function renderPurchaseEntries() {
  const c = document.getElementById('purchaseEntriesContainer');
  if (!c) return;
  c.innerHTML = purchaseEntries.map((e, i) => `
    <div class="entry-card">
      <div class="entry-head"><strong>Entry #${i + 1}</strong></div>
      <div class="row-3">
        <label>Mode
          <select onchange="purchaseEntries[${i}].unitMode=this.value;renderPurchaseEntries();">
            <option value="weight" ${e.unitMode === 'weight' ? 'selected' : ''}>Weight (kg/g)</option>
            <option value="piece" ${e.unitMode === 'piece' ? 'selected' : ''}>Piece</option>
          </select>
        </label>
        <label>Purchase Price (₹) <input type="number" step="0.01" value="${e.purchasePrice}" onchange="purchaseEntries[${i}].purchasePrice=Number(this.value)" /></label>
        <label>MRP (₹) <input type="number" step="0.01" value="${e.mrp}" onchange="purchaseEntries[${i}].mrp=Number(this.value)" /></label>
      </div>
      <div class="row-2">
        <label>Stock Qty <input type="number" value="${e.stock}" onchange="purchaseEntries[${i}].stock=Number(this.value)" /></label>
        <label>Low Stock Alert <input type="number" value="${e.lowStockAlertQty}" onchange="purchaseEntries[${i}].lowStockAlertQty=Number(this.value)" /></label>
      </div>
    </div>
  `).join('');
}

function initCreateCategoryForm() {
  const sel = document.getElementById('catHeadCategorySelect');
  if (sel) sel.innerHTML = '<option value="">-- Select Head Category --</option>' + allHeadCategories.map((h) => `<option value="${h.id}">${escapeHtml(h.name)}</option>`).join('');
}
function renderManageCategoryPage() {}
function openEditProduct() {}
async function deleteProduct(id) {
  await api(`/api/products/${id}`, { method: 'DELETE' });
  await loadWorkspaceData();
  renderAllProducts();
}
function renderWarehousesPage() {
  const el = document.getElementById('warehousesListContainer');
  if (el) el.innerHTML = allWarehouses.map((w) => `<div class="prod-card"><strong>${escapeHtml(w.firmName || w.name)}</strong><div class="muted">${escapeHtml(w.id)}</div></div>`).join('');
}
function renderPartnersPage() {
  const el = document.getElementById('partnersListContainer');
  if (el) el.innerHTML = allPartners.map((d) => `<div class="prod-card"><strong>${escapeHtml(d.firmName || d.name)}</strong><div class="muted">${escapeHtml(d.id)}</div></div>`).join('');
}
async function loadCustomersPage() {
  const res = await api('/api/customers');
  allCustomers = res.customers || [];
  const el = document.getElementById('customersListContainer');
  if (el) el.innerHTML = `<table><thead><tr><th>Name</th><th>Mobile</th><th>Code</th></tr></thead><tbody>${allCustomers.map((c) => `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.mobile)}</td><td>${escapeHtml(c.customerCode || '-')}</td></tr>`).join('')}</tbody></table>`;
}
async function loadPaymentsPage() {}
async function loadPnlPage() {}
async function loadCredentialsPage() {}

async function loadWorkspaceData() {
  const meta = await api('/api/meta');
  allPanels = meta.panels || [];
  allHeadings = meta.headings || [];
  allHeadCategories = meta.headCategories || [];
  allCategories = meta.categories || [];
  allGlobalSteps = meta.globalStepsPool || [];
  allWarehouses = meta.warehouses || [];
  allPartners = meta.deliveryPartners || [];

  if (currentUser) {
    const pRes = await api('/api/products');
    allProducts = pRes.products || [];
    await refreshCart();
  }
}

function enterDashboard(user) {
  currentUser = user;
  document.body.classList.toggle('customer-theme', isCustomerRole());
  document.getElementById('authSection').classList.add('hidden');
  document.getElementById('dashboardSection').classList.remove('hidden');
  document.getElementById('sessionBar').innerHTML = `<span>${escapeHtml(user.name)} (${escapeHtml(user.role)})</span> <button type="button" class="btn small" onclick="logout()">Logout</button>`;
  document.getElementById('roleBadge').textContent = user.role;
  document.getElementById('panelTitle').textContent = user.name;

  const nav = document.getElementById('primaryNav');
  const items = getNavItems();
  nav.innerHTML = items.map((i) => `<button type="button" class="nav-tab" data-page="${i.id}" onclick="navigateTo('${i.id}')">${escapeHtml(i.label)}</button>`).join('');
  document.getElementById('homeActionGrid').innerHTML = items.filter((i) => i.id !== 'home').map((i) => `
    <button type="button" class="menu-card" onclick="navigateTo('${i.id}')">
      <h3>${escapeHtml(i.label)}</h3>
      <span class="go-link">Open →</span>
    </button>
  `).join('');

  loadWorkspaceData().then(() => {
    navigateTo('home', false);
  });
}

function logout() {
  currentUser = null;
  document.body.classList.remove('customer-theme', 'cust-split-active');
  document.getElementById('dashboardSection').classList.add('hidden');
  document.getElementById('authSection').classList.remove('hidden');
  document.getElementById('sessionBar').textContent = 'Not logged in';
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const meta = await fetch('/api/meta').then((r) => r.json());
    allPanels = meta.panels || [];
    const roleSel = document.getElementById('signupRole');
    if (roleSel) roleSel.innerHTML = allPanels.map((p) => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join('');
  } catch (e) {}

  const quick = document.getElementById('quickLoginButtons');
  if (quick) {
    quick.innerHTML = `
      <button type="button" class="chip" onclick="quickLogin('admin01')">Admin (admin01)</button>
      <button type="button" class="chip" onclick="quickLogin('cust01')">Customer (cust01)</button>
    `;
  }

  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: document.getElementById('loginIdentifier').value,
          password: document.getElementById('loginPassword').value
        })
      });
      enterDashboard(res.user);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('backBtn')?.addEventListener('click', () => {
    if (pageHistory.length) navigateTo(pageHistory.pop(), false);
  });
  document.getElementById('homeBtn')?.addEventListener('click', () => navigateTo('home'));
  document.getElementById('productSearchInput')?.addEventListener('input', renderAllProducts);
  document.getElementById('custStickySearchInput')?.addEventListener('input', (e) => {
    const main = document.getElementById('productSearchInput');
    if (main) main.value = e.target.value;
    if (activePage !== 'all_products') navigateTo('all_products');
    renderAllProducts();
  });
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeProductFilter = btn.dataset.filter;
      renderAllProducts();
    });
  });
  document.getElementById('addEntryBtn')?.addEventListener('click', addPurchaseEntry);
  document.getElementById('resetEntriesBtn')?.addEventListener('click', () => { purchaseEntries = []; addPurchaseEntry(); });
  document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('prodName').value,
          code: document.getElementById('prodCode').value,
          category: document.getElementById('prodCategory').value,
          variety: document.getElementById('prodVariety').value,
          step: document.getElementById('prodStep').value,
          size: document.getElementById('prodSize').value,
          sticker: document.getElementById('prodSticker').value,
          replacementTime: document.getElementById('prodReplacementTime').value,
          priceLabel: document.getElementById('prodPriceLabel').value,
          priceCrossed: document.getElementById('prodPriceCrossed').checked,
          warehouseIds: createProdSelectedWhIds,
          purchaseEntries
        })
      });
      showToast('Product saved!');
      await loadWorkspaceData();
      navigateTo('all_products');
    } catch (err) {
      showToast(err.message);
    }
  });
});

async function quickLogin(id) {
  document.getElementById('loginIdentifier').value = id;
  document.getElementById('loginPassword').value = 'Password@123';
  try {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: id, password: 'Password@123' })
    });
    enterDashboard(res.user);
  } catch (err) {
    showToast(err.message);
  }
}
