const state = {
  panels: [],
  homeDeliveryCharge: 0,
  selectedDeliveryOption: '',
  headings: [],
  headCategories: [],
  pendingHeadCatPhoto: '',
  pendingEditHeadCatPhoto: '',
  categories: [],
  globalStepsPool: [],
  openedHeadCategoryKey: null,
  activeSplitCategoryName: null,
  activeSplitVarietyId: null,
  activeSplitStepId: 'ALL',
  pausedSplitStepKeys: [],
  openedCategoryName: null,
  openedVarietyId: null,
  openedVarietyName: null,
  selectedCategoryName: null,
  selectedStepFilter: 'ALL',
  categoryBrowseSearch: '',
  warehouses: [],
  selectedAddWarehouseIds: [],
  selectedEditWarehouseIds: [],
  deliveryPartners: [],
  warehouseDeliveryBoys: [],
  customersCache: [],
  adminCredentialsCache: [],
  recoverySnapshotsCache: [],
  showAdminCredPasswords: false,
  openedWarehouseId: null,
  openedPartnerIdFromWh: null,
  openedPartnerIdFromDp: null,
  returns: [],
  user: null,
  viewingPanel: null,
  activePage: 'home',
  previousPage: 'home',
  navStack: ['home'],
  productFilter: 'all',
  productSearchQuery: '',
  publicWarehouseFilter: 'ALL',
  productData: { products: [], allProducts: [], globalAllProducts: [], lowStock: [], outOfStock: [], transfers: [], counts: {} },
  cartCount: 0,
  cartItemsMap: {},
  purchaseEntries: [],
  pendingProductPhoto: '',
  pendingEditProductPhoto: '',
  editingAdminProduct: null,
  pendingStepPhoto: '',
  pendingCatPhoto: '',
  pendingEditCatPhoto: ''
};

const PAGE_LABELS = {
  home: 'Dashboard Home',
  categories: 'Category',
  customer_profile: 'Profile Details',
  admin_credentials: 'Login IDs & Passwords',
  staff_directory: 'Staff',
  admin_backup: 'Backup, Update & Recovery',
  add_product: 'Add Product',
  admin_all_products: 'All Products (Admin Management)',
  products: 'Products & Inventory',
  transfers_log: 'Warehouse Transfer Log',
  cart: 'Shopping Cart',
  orders: 'Order & Fulfillment',
  customers: 'Customer Directory',
  admin_all_customers: 'All Customers List (Admin Management)',
  warehouses: 'Warehouses',
  partners: 'Delivery Partners',
  return_product: 'Return Product',
  refund_amount: 'Refund Amount',
  return_product: 'Return Product',
  all_received_products_settlement: 'All Received Products Payment Settlement',
  warehouse_delivery_boy: 'Warehouse Delivery Boy'
};

function getProductWarehouseList(p) {
  if (Array.isArray(p?.warehouses) && p.warehouses.length) return p.warehouses;
  const ids = Array.isArray(p?.warehouseIds) && p.warehouseIds.length
    ? p.warehouseIds
    : (p?.warehouseId ? [p.warehouseId] : []);
  return ids.map((id, i) => {
    const wh = (state.warehouses || []).find((w) => w.id === id);
    const name = wh ? (wh.firmName || wh.name || id) : (p?.warehouseNames?.[i] || p?.warehouseName || id);
    return { id, name };
  });
}

function renderWarehouseMultiPicker(mode = 'add') {
  const isEdit = mode === 'edit';
  const selectedIds = isEdit ? state.selectedEditWarehouseIds : state.selectedAddWarehouseIds;
  const searchInp = document.getElementById(isEdit ? 'editProdWhSearchInput' : 'prodWhSearchInput');
  const chipsEl = document.getElementById(isEdit ? 'editProdWhSelectedChips' : 'prodWhSelectedChips');
  const countEl = document.getElementById(isEdit ? 'editProdWhSelectedCount' : 'prodWhSelectedCount');
  const listEl = document.getElementById(isEdit ? 'editProdWhChecklist' : 'prodWhChecklist');
  if (!listEl) return;

  const q = String(searchInp?.value || '').trim().toLowerCase();
  const allWh = state.warehouses || [];

  if (countEl) countEl.textContent = `${selectedIds.length} Selected`;

  const dropEl = document.getElementById(isEdit ? 'editProdWhDropdown' : 'prodWhDropdown');
  if (dropEl) {
    dropEl.innerHTML = `<option value="">-- Select Warehouse from Dropdown --</option>` +
      allWh.map((w) => {
        const label = `${w.firmName || w.name || w.id} (${w.id})${w.city ? ' — ' + w.city : ''}`;
        const mark = selectedIds.includes(w.id) ? '✓ ' : '';
        return `<option value="${w.id}">${mark}${label}</option>`;
      }).join('');
    dropEl.value = '';
  }

  if (chipsEl) {
    chipsEl.innerHTML = selectedIds.length
      ? selectedIds.map((id) => {
          const wh = allWh.find((w) => w.id === id);
          const label = wh ? (wh.firmName || wh.name || id) : id;
          const safeId = String(id).replace(/'/g, "\\'");
          return `<span class="wh-chip">${label} (${id}) <button type="button" title="Remove" onclick="toggleWarehouseSelection('${mode}', '${safeId}')">×</button></span>`;
        }).join('')
      : '<small class="muted">Koi warehouse select nahi hua hai. Neeche list me se 1 ya multiple select karein.</small>';
  }

  const filtered = allWh.filter((w) => {
    if (!q) return true;
    const hay = `${w.id || ''} ${w.firmName || ''} ${w.name || ''} ${w.city || ''} ${w.address || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (!filtered.length) {
    listEl.innerHTML = '<div class="wh-check-item" style="cursor:default;color:#667085;">Koi matching warehouse nahi mila.</div>';
    return;
  }

  listEl.innerHTML = filtered.map((w) => {
    const checked = selectedIds.includes(w.id);
    const safeId = String(w.id).replace(/'/g, "\\'");
    const title = w.firmName || w.name || w.id;
    return `
      <label class="wh-check-item" style="margin:0;font-weight:500;">
        <span class="wh-check-left">
          <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleWarehouseSelection('${mode}', '${safeId}')" />
          <span><strong>${title}</strong> <small class="muted">(${w.id}${w.city ? ` • ${w.city}` : ''})</small></span>
        </span>
        ${checked ? '<span class="pill" style="margin:0;">Selected</span>' : ''}
      </label>
    `;
  }).join('');
}

function toggleWarehouseSelection(mode, whId) {
  const key = mode === 'edit' ? 'selectedEditWarehouseIds' : 'selectedAddWarehouseIds';
  const arr = state[key] || [];
  const idx = arr.indexOf(whId);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(whId);
  state[key] = Array.from(new Set(arr));
  renderWarehouseMultiPicker(mode);
}

function selectAllWarehouses(mode = 'add') {
  const isEdit = mode === 'edit';
  const searchInp = document.getElementById(isEdit ? 'editProdWhSearchInput' : 'prodWhSearchInput');
  const q = String(searchInp?.value || '').trim().toLowerCase();
  const matchingIds = (state.warehouses || [])
    .filter((w) => !q || `${w.id || ''} ${w.firmName || ''} ${w.name || ''} ${w.city || ''}`.toLowerCase().includes(q))
    .map((w) => w.id);
  const key = isEdit ? 'selectedEditWarehouseIds' : 'selectedAddWarehouseIds';
  state[key] = Array.from(new Set([...(state[key] || []), ...matchingIds]));
  renderWarehouseMultiPicker(mode);
}

function clearSelectedWarehouses(mode = 'add') {
  const key = mode === 'edit' ? 'selectedEditWarehouseIds' : 'selectedAddWarehouseIds';
  state[key] = [];
  renderWarehouseMultiPicker(mode);
}

function updateCustomerFloatingCart() {
  const pill = document.getElementById('custFloatingCart');
  const countEl = document.getElementById('custFloatingCartCount');
  if (!pill || !countEl) return;
  const isCustomer = (state.viewingPanel || state.user?.role) === 'customer';
  const show = isCustomer && state.cartCount > 0 && state.activePage !== 'cart';
  pill.classList.toggle('hidden', !show);
  countEl.textContent = `${state.cartCount} ${state.cartCount === 1 ? 'item' : 'items'}`;
}

function updateCustomerBottomNavActive() {
  document.querySelectorAll('#custBottomNav .cust-bottom-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cpage === state.activePage);
  });
}

function dismissCustomerOfferStrip() {
  document.getElementById('custOfferStrip')?.classList.add('hidden');
}

function handleCustomerGlobalSearch(val) {
  const q = String(val || '');
  if (state.activePage === 'categories') {
    state.categoryBrowseSearch = q;
    renderCategoriesPage();
    return;
  }
  state.productSearchQuery = q.trim().toLowerCase();
  if (state.activePage !== 'products' && q.trim().length > 0) {
    navigateTo('products');
    const pInp = document.getElementById('prodSearchInput');
    if (pInp) pInp.value = q;
    return;
  }
  const pInp = document.getElementById('prodSearchInput');
  if (pInp) pInp.value = q;
  renderProducts();
}

function applyPanelTheme() {
  const isCustomer = (state.viewingPanel || state.user?.role) === 'customer';
  document.body.classList.toggle('customer-theme', isCustomer);
  updateCustomerFloatingCart();
  updateCustomerBottomNavActive();
}

function isStrictAdminPanel() {
  return state.user?.role === 'admin' && state.viewingPanel === 'admin';
}

function createDefaultEntry(mode = 'piece') {
  if (mode === 'weight') {
    return {
      purchasePrice: '',
      showPriceToCustomer: true,
      unitMode: 'weight',
      minQty: 1,
      minQtyUnit: 'g',
      maxQty: '',
      maxQtyUnit: 'g',
      showLastSlabPlus: false,
      slabs: [
        { min: 50, minUnit: 'g', max: 100, maxUnit: 'g', ratePerKg: 200, customerVisible: true },
        { min: 101, minUnit: 'g', max: 250, maxUnit: 'g', ratePerKg: 190, customerVisible: true },
        { min: 251, minUnit: 'g', max: 500, maxUnit: 'g', ratePerKg: 180, customerVisible: true }
      ],
      stock: '',
      stockUnit: 'g',
      lowStockAlertQty: 10,
      lowStockAlertUnit: 'g',
      transfers: []
    };
  }
  return {
    purchasePrice: '',
    mrp: '',
    showPriceToCustomer: true,
    unitMode: 'piece',
    minQty: 1,
    minQtyUnit: 'piece',
    maxQty: '',
    maxQtyUnit: 'piece',
    showLastSlabPlus: false,
    slabs: [
      { min: 1, max: 3, rate: 10, customerVisible: true },
      { min: 4, max: 6, rate: 9 },
      { min: 7, max: 12, rate: 8 }
    ],
    stock: '',
    stockUnit: 'piece',
    lowStockAlertQty: 10,
    lowStockAlertUnit: 'piece',
    transfers: []
  };
}

function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.background = isError ? '#b42318' : '#101828';
  el.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.user?.id) headers['x-user-id'] = state.user.id;
  if (state.viewingPanel) headers['x-active-panel'] = state.viewingPanel;
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (_) {
    const err = new Error('Backend API did not return JSON.');
    err.status = res.status;
    throw err;
  }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function populateCategorySelects() {
  const list = state.categories || [];
  const optionsHtml =
    `<option value="">-- Select Category --</option>` +
    list.map((c) => `<option value="${c.name}">${c.name}</option>`).join('');

  const addSel = document.getElementById('prodCategory');
  if (addSel) {
    const prev = addSel.value;
    addSel.innerHTML = optionsHtml;
    if (prev && list.some((c) => c.name === prev)) addSel.value = prev;
    populateProductVarietySelect('prodCategory', 'prodVariety', 'prodStep');
  }

  const editSel = document.getElementById('editProdCategory');
  if (editSel) {
    const prev = editSel.value;
    editSel.innerHTML = optionsHtml;
    if (prev && list.some((c) => c.name === prev)) editSel.value = prev;
    populateProductVarietySelect('editProdCategory', 'editProdVariety', 'editProdStep');
  }
}

function populateProductVarietySelect(catSelectId, varietySelectId, stepSelectId, preferredVarietyId = '', preferredStep = '') {
  const catSel = document.getElementById(catSelectId);
  const varSel = document.getElementById(varietySelectId);
  const stepSel = document.getElementById(stepSelectId);
  if (!varSel) return;

  const catName = catSel ? catSel.value : '';
  const cat = (state.categories || []).find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  const varieties = (cat && Array.isArray(cat.varieties)) ? cat.varieties : [];

  if (!cat) {
    varSel.innerHTML = `<option value="">-- Select Variety --</option>`;
    varSel.value = '';
    varSel.disabled = true;
    if (stepSel) {
      stepSel.innerHTML = `<option value="">-- Select Step --</option>`;
      stepSel.value = '';
      stepSel.disabled = true;
    }
    return;
  }

  varSel.disabled = false;
  varSel.innerHTML =
    `<option value="">-- Select Variety --</option>` +
    varieties.map((v) => `<option value="${v.id}">${v.name}</option>`).join('');

  const toSelect = preferredVarietyId || varSel.value;
  if (toSelect && varieties.some((v) => v.id === toSelect)) {
    varSel.value = toSelect;
  } else {
    varSel.value = '';
  }

  populateProductStepSelect(catSelectId, stepSelectId, preferredStep, varietySelectId);
}

function populateProductStepSelect(catSelectId, stepSelectId, preferredStep = '', varietySelectId = '') {
  const catSel = document.getElementById(catSelectId);
  const stepSel = document.getElementById(stepSelectId);
  const varSel = varietySelectId ? document.getElementById(varietySelectId) : null;
  if (!stepSel) return;

  const catName = catSel ? catSel.value : '';
  const cat = (state.categories || []).find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  const varietyId = varSel ? String(varSel.value || '').trim() : '';

  if (!cat || !varietyId) {
    stepSel.innerHTML = `<option value="">-- Select Step --</option>`;
    stepSel.value = '';
    stepSel.disabled = true;
    return;
  }

  const varietyObj = (cat.varieties || []).find((v) => v.id === varietyId);
  const steps = (varietyObj && Array.isArray(varietyObj.steps)) ? varietyObj.steps : [];

  stepSel.disabled = false;
  stepSel.innerHTML =
    `<option value="">-- Select Step --</option>` +
    steps.map((s) => `<option value="${s.name}">${s.number ? `#${s.number} — ` : ''}${s.name}</option>`).join('');

  const toSelect = preferredStep || stepSel.value;
  if (toSelect && steps.some((s) => s.name === toSelect)) {
    stepSel.value = toSelect;
  } else {
    stepSel.value = '';
  }
}

function populateIdSuggestions() {
  const whOpts = state.warehouses.map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.city})</option>`).join('');
  const dpOpts = state.deliveryPartners.map((d) => `<option value="${d.id}">${d.firmName || d.name} (${d.city})</option>`).join('');

  const wh1 = document.getElementById('whIdSuggestions');
  const dp1 = document.getElementById('dpIdSuggestions');
  if (wh1) wh1.innerHTML = whOpts;
  if (dp1) dp1.innerHTML = dpOpts;

  const adminProdWhFilter = document.getElementById('adminProdWhFilter');
  if (adminProdWhFilter) {
    const prev = adminProdWhFilter.value || 'ALL';
    adminProdWhFilter.innerHTML = `<option value="ALL">All Warehouses</option>` +
      state.warehouses.map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
    adminProdWhFilter.value = prev;
  }

  const pubProdWhFilter = document.getElementById('publicProdWarehouseFilter');
  if (pubProdWhFilter) {
    const prev = pubProdWhFilter.value || 'ALL';
    pubProdWhFilter.innerHTML = `<option value="ALL">All Warehouses</option>` +
      state.warehouses.map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
    pubProdWhFilter.value = prev;
  }

  const staffWh = document.getElementById('staffWarehouse');
  if (staffWh) { const prev = staffWh.value; staffWh.innerHTML = '<option value="">Select Warehouse</option>' + state.warehouses.map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join(''); staffWh.value = prev; }
  const staffDp = document.getElementById('staffPartner');
  if (staffDp) { const prev = staffDp.value; staffDp.innerHTML = '<option value="">Select Delivery Partner</option>' + state.deliveryPartners.map((d) => `<option value="${d.id}">${d.firmName || d.name} (${d.id})</option>`).join(''); staffDp.value = prev; }
  renderWarehouseMultiPicker('add');
  renderWarehouseMultiPicker('edit');
  populateCategorySelects();
}

function getRoleMenuConfig() {
  const panel = state.viewingPanel || state.user?.role || 'customer';

  if (panel === 'customer') {
    return [
      { id: 'customer_profile', navLabel: '1. Customer Profile', cardTitle: '1. Customer Profile', cardDesc: 'Apna pura customer details dekhein.' },
      { id: 'categories', navLabel: `2. Category (${state.categories.length})`, cardTitle: '2. Category', cardDesc: 'Saare category name dekhein aur steps/products open karein.' },
      { id: 'products', navLabel: `3. All Products (${state.productData.counts?.total ?? 0})`, cardTitle: '3. All Products', cardDesc: 'Apne connected warehouse ke sabhi products dekhein.' },
      { id: 'cart', navLabel: `4. Shopping Cart (${state.cartCount})`, cardTitle: `4. Shopping Cart (${state.cartCount})`, cardDesc: 'Cart items aur total amount dekhein.' },
      { id: 'orders', navLabel: '5. Order & Fulfillment', cardTitle: '5. Order & Fulfillment', cardDesc: 'Track confirmed orders.' },
      { id: 'return_product', navLabel: '6. Return Product', cardTitle: '6. Return Product', cardDesc: 'Product return request karein.' },
      { id: 'refund_amount', navLabel: '7. Refund Amount', cardTitle: '7. Refund Amount', cardDesc: 'Refund amount aur status dekhein.' },
      { id: 'customers', navLabel: '8. Customers', cardTitle: '8. Customers', cardDesc: 'Customer add karein aur list dekhein.' },
      { id: 'warehouses', navLabel: '9. Warehouses', cardTitle: '9. Warehouses', cardDesc: 'Warehouse add karein aur list dekhein.' },
      { id: 'partners', navLabel: '10. Delivery Partners', cardTitle: '10. Delivery Partners', cardDesc: 'Delivery partner add karein aur list dekhein.' }
    ];
  }

  if (['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(panel)) {
    const dpItems = [
      { id: 'customer_profile', navLabel: 'Profile Details', cardTitle: 'Profile Details', cardDesc: 'Apni aur apne delivery partner ki complete details dekhein.' },
      { id: 'customers', navLabel: '1. Customer Directory', cardTitle: '1. Customer Directory', cardDesc: 'View all registered customer accounts.' },
      { id: 'cart', navLabel: `2. Shopping Cart (${state.cartCount})`, cardTitle: `2. Shopping Cart (${state.cartCount})`, cardDesc: 'Review cart items and checkout.' },
      { id: 'orders', navLabel: '3. Order & Fulfillment', cardTitle: '3. Order & Fulfillment', cardDesc: 'Manage assigned orders.' },
      { id: 'transfers_log', navLabel: '4. Warehouse Transfer Log', cardTitle: '4. Warehouse Transfer Log', cardDesc: 'View warehouse stock transfer logs.' },
      { id: 'return_product', navLabel: '5. Return Product', cardTitle: '5. Return Product', cardDesc: 'Manage customer return pickups.' },
      { id: 'refund_amount', navLabel: '6. Refund Amount', cardTitle: '6. Refund Amount', cardDesc: 'View and process customer refunds.' },
      { id: 'partners', navLabel: '7. Delivery Partners', cardTitle: '7. Delivery Partners', cardDesc: 'View active delivery partners.' }
    ];
    if (panel === 'delivery_partner') dpItems.splice(1, 0, { id: 'staff_directory', navLabel: 'Staff', cardTitle: 'Staff', cardDesc: 'Apne delivery partner ke under staff list dekhein.' });
    return dpItems;
  }

  if (['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel)) {
    const whItems = [
      { id: 'customer_profile', navLabel: 'Profile Details', cardTitle: 'Profile Details', cardDesc: 'Apni aur apne warehouse ki complete details dekhein.' },
      { id: 'products', navLabel: `1. Products & Inventory (${state.productData.counts?.total ?? 0})`, cardTitle: '1. Products & Inventory', cardDesc: 'Warehouse products & stock alerts.' },
      { id: 'cart', navLabel: `2. Shopping Cart (${state.cartCount})`, cardTitle: `2. Shopping Cart (${state.cartCount})`, cardDesc: 'Review cart items and checkout.' },
      { id: 'orders', navLabel: '3. Order & Fulfillment', cardTitle: '3. Order & Fulfillment', cardDesc: 'Process warehouse orders.' },
      { id: 'transfers_log', navLabel: '4. Warehouse Transfer Log', cardTitle: '4. Warehouse Transfer Log', cardDesc: 'View stock transfer records.' },
      { id: 'partners', navLabel: `5. All Delivery Partner (${state.deliveryPartners.length})`, cardTitle: '5. All Delivery Partner', cardDesc: 'View partnered logistics providers.' },
      { id: 'warehouse_delivery_boy', navLabel: `6. Warehouse Delivery Boy (${state.warehouseDeliveryBoys.length})`, cardTitle: '6. Warehouse Delivery Boy', cardDesc: 'Manage warehouse delivery boys.' }
    ];
    if (['warehouse_admin','warehouse_manager','warehouse_staff'].includes(panel)) whItems.splice(1, 0, { id: 'staff_directory', navLabel: 'Staff', cardTitle: 'Staff', cardDesc: 'Apne warehouse ke under staff list dekhein.' });
    if (['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel)) {
      whItems.push({ id: 'return_product', navLabel: 'Return Product', cardTitle: 'Return Product', cardDesc: 'Returned products dekhein aur confirm ya reject karein.' });
    }
    return whItems;
  }

  const isAdmin = isStrictAdminPanel();
  const items = [{ id: 'customer_profile', navLabel: 'Profile Details', cardTitle: 'Profile Details', cardDesc: 'Apni aur apne parent organization ki complete details dekhein.' }];
  if (isAdmin) {
    items.push({ id: 'staff_directory', navLabel: 'Staff', cardTitle: 'Staff', cardDesc: 'Admin, warehouse aur delivery partner wise sabhi staff dekhein.' });
    items.push({ id: 'categories', navLabel: `Category (${state.categories.length})`, cardTitle: 'Category', cardDesc: 'Heading, Head Category, Category & Steps manage karein.' });
    items.push({ id: 'all_received_products_settlement', navLabel: 'All Received Products Payment Settlement', cardTitle: 'All Received Products Payment Settlement', cardDesc: 'Warehouse-wise and delivery partner-wise combo settlement.' });
    items.push({ id: 'admin_backup', navLabel: 'Backup & Recovery', cardTitle: 'Data Backup, Update & Recovery', cardDesc: 'Download full data, restore JSON, and recovery snapshots.' });
    items.push({ id: 'admin_credentials', navLabel: 'Login IDs & Passwords', cardTitle: 'Login IDs & Passwords (Admin Only)', cardDesc: 'View and manage user login credentials.' });
    items.push({ id: 'add_product', navLabel: '+ Add Product', cardTitle: '1. Add Product', cardDesc: 'Add new product with multiple warehouses & slabs.' });
    items.push({ id: 'admin_all_products', navLabel: `All Products (${state.productData.globalAllProducts?.length ?? state.productData.counts?.total ?? 0})`, cardTitle: '2. All Products (Edit / Delete / Add Stock)', cardDesc: 'Admin product control.' });
  }
  items.push({ id: 'products', navLabel: `Products (${state.productData.counts?.total ?? 0})`, cardTitle: 'Products & Inventory', cardDesc: 'View products and add to cart.' });
  items.push({ id: 'cart', navLabel: `Cart (${state.cartCount})`, cardTitle: `Shopping Cart (${state.cartCount})`, cardDesc: 'Review cart items and checkout.' });
  items.push({ id: 'orders', navLabel: 'Orders', cardTitle: 'Order & Fulfillment', cardDesc: 'Track confirmed orders.' });
  items.push({ id: 'transfers_log', navLabel: 'Transfers Log', cardTitle: 'Warehouse Transfer Log', cardDesc: 'Stock transfer history.' });
  if (panel === 'admin') items.push({ id: 'return_product', navLabel: 'Return Product', cardTitle: 'Return Product', cardDesc: 'View all returned products warehouse-wise.' });
  items.push({ id: 'refund_amount', navLabel: 'Refund Amount', cardTitle: 'Refund Amount', cardDesc: 'Track and approve refunds.' });
  if (isAdmin) {
    items.push({ id: 'admin_all_customers', navLabel: `All Customers (${state.customersCache.length})`, cardTitle: 'All Customers List (Edit / Delete / Change WH & DP)', cardDesc: 'Admin customer control.' });
  }
  if (['admin', 'admin_manager', 'admin_staff'].includes(panel)) {
    items.push({ id: 'customers', navLabel: 'Add Customer', cardTitle: 'Add Customer & Directory', cardDesc: 'Add new customers.' });
  }
  items.push({ id: 'warehouses', navLabel: 'Warehouses', cardTitle: `Warehouses (${state.warehouses.length})`, cardDesc: 'Manage warehouse firms.' });
  items.push({ id: 'partners', navLabel: 'Delivery Partners', cardTitle: `Delivery Partners (${state.deliveryPartners.length})`, cardDesc: 'Manage delivery partners.' });
  items.push({ id: 'warehouse_delivery_boy', navLabel: 'WH Delivery Boys', cardTitle: `Warehouse Delivery Boy (${state.warehouseDeliveryBoys.length})`, cardDesc: 'Manage warehouse delivery boys.' });
  return items;
}

function goBackStep() {
  if (state.activePage === 'categories') {
    if (state.selectedCategoryName) { closeCategoryProductsView(); return; }
    if (state.openedCategoryName && state.openedVarietyId) { closeCategoryStepsView(); return; }
    if (state.openedCategoryName) { closeCategoryVarietiesView(); return; }
    if (state.openedHeadCategoryKey) {
      state.openedHeadCategoryKey = null;
      state.activeSplitVarietyId = null;
      state.pausedSplitStepKeys = [];
      renderCategoriesPage();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
  }
  if (state.navStack.length > 1) {
    state.navStack.pop();
    const prevPage = state.navStack[state.navStack.length - 1] || 'home';
    navigateTo(prevPage, false, true);
    return;
  }
  navigateTo('home', false, true);
}

function navigateTo(pageId, pushHistory = true, isBackNav = false) {
  if (!PAGE_LABELS[pageId]) pageId = 'home';

  const activePanel = state.viewingPanel || state.user?.role;
  const customerAllowedPages = ['home', 'categories', 'customer_profile', 'products', 'cart', 'orders', 'return_product', 'refund_amount', 'customers', 'warehouses', 'partners'];
  if (activePanel === 'customer' && !customerAllowedPages.includes(pageId)) pageId = 'home';
  if (pageId === 'categories' && !isStrictAdminPanel() && activePanel !== 'customer') {
    showToast('Category page sirf Admin aur Customer panel ke liye hai.', true);
    pageId = 'home';
  }
  const staffPanel = state.viewingPanel || state.user?.role;
  const canViewStaffDirectory = isStrictAdminPanel() || staffPanel === 'warehouse_admin' || staffPanel === 'delivery_partner';
  if (pageId === 'staff_directory' && !canViewStaffDirectory) { showToast('Access denied.', true); pageId = 'home'; }
  if ((pageId === 'admin_all_products' || pageId === 'admin_all_customers' || pageId === 'admin_credentials' || pageId === 'admin_backup' || pageId === 'all_received_products_settlement') && !isStrictAdminPanel()) {
    showToast('Access denied: Admin only.', true);
    pageId = 'home';
  }

  if (state.activePage !== pageId) {
    state.previousPage = state.activePage;
    if (!isBackNav) state.navStack.push(pageId);
  }
  state.activePage = pageId;

  document.querySelectorAll('.app-page').forEach((el) => el.classList.add('hidden'));
  const target = document.getElementById(`page_${pageId}`);
  if (target) target.classList.remove('hidden');

  const backBtn = document.getElementById('btnBackHome');
  const trail = document.getElementById('breadcrumbTrail');
  const panelObj = state.panels.find((p) => p.id === state.viewingPanel);
  const panelName = panelObj ? panelObj.label : 'Dashboard';

  if (pageId === 'home') {
    backBtn.classList.add('hidden');
    trail.textContent = `${panelName} › Home`;
  } else {
    backBtn.classList.remove('hidden');
    trail.textContent = `${panelName} › ${PAGE_LABELS[pageId]}`;
  }

  if (typeof renderPrimaryNav === 'function') renderPrimaryNav();
  updateCustomerFloatingCart();
  updateCustomerBottomNavActive();
  if (typeof populateIdSuggestions === 'function') populateIdSuggestions();
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (pushHistory) {
    try { window.history.pushState({ pageId }, '', `#${pageId}`); } catch (_) {}
  }

  if (pageId === 'categories') loadCategoriesAndRender();
  if (pageId === 'customer_profile') renderCustomerProfile();
  if (pageId === 'admin_credentials') loadAdminCredentials();
  if (pageId === 'staff_directory') loadStaffDirectory();
  if (pageId === 'admin_backup') loadRecoverySnapshots();
  if (pageId === 'products') renderProducts();
  if (pageId === 'admin_all_products') renderAdminAllProductsTable();
  if (pageId === 'transfers_log') renderTransfers();
  if (pageId === 'cart') loadCart();
  if (pageId === 'orders') loadOrders();
  if (pageId === 'all_received_products_settlement') loadOrders().then(() => renderAdminReceivedProductSettlements());
  if (pageId === 'customers') loadCustomers();
  if (pageId === 'admin_all_customers') loadAdminAllCustomers();
  if (pageId === 'warehouses') renderWarehousesTable();
  if (pageId === 'partners') renderPartnersTable();
  if (pageId === 'add_product') {
    populateCategorySelects();
    renderWarehouseMultiPicker('add');
    renderPurchaseEntries();
  }
  if (pageId === 'return_product' || pageId === 'refund_amount') loadReturnsAndRefunds();
  if (pageId === 'refund_amount') { loadRefundBankDetails(); loadAdminRefundPayoutDetails().catch(err=>showToast(err.message,true)); }
  if (pageId === 'warehouse_delivery_boy') loadWarehouseDeliveryBoys();
}

async function loadCategories() {
  try {
    const data = await api('/api/categories');
    state.headings = data.headings || [];
    state.headCategories = data.headCategories || [];
    state.categories = data.categories || [];
    if (Array.isArray(data.globalStepsPool)) state.globalStepsPool = data.globalStepsPool;
    populateCategorySelects();
    populateHeadingAndHeadCatSelects();
  } catch (_) {}
}

function populateHeadingAndHeadCatSelects() {
  const hSel = document.getElementById('headCatHeadingSelect');
  if (hSel) {
    const prev = hSel.value;
    hSel.innerHTML = `<option value="">-- Select Heading --</option>` +
      (state.headings || []).map((h) => `<option value="${h.id}">${h.name}</option>`).join('');
    if (prev && (state.headings || []).some((h) => h.id === prev)) hSel.value = prev;
  }
  const hcOpts = `<option value="">-- Select Head Category --</option>` +
    (state.headCategories || []).map((hcObj) => {
      const resolvedH = resolveHeadCategoryHeadingName(hcObj);
      const hLabel = resolvedH ? `${resolvedH} › ${hcObj.name}` : hcObj.name;
      return `<option value="${hcObj.id}">${hLabel}</option>`;
    }).join('');
  const cSel = document.getElementById('catHeadCategorySelect');
  if (cSel) {
    const prev = cSel.value;
    cSel.innerHTML = hcOpts;
    if (prev && (state.headCategories || []).some((hcObj) => hcObj.id === prev)) cSel.value = prev;
  }
  const eSel = document.getElementById('editCategoryHeadCatSelect');
  if (eSel) {
    const prev = eSel.value;
    eSel.innerHTML = hcOpts;
    if (prev && (state.headCategories || []).some((hcObj) => hcObj.id === prev)) eSel.value = prev;
  }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.hc-combo-wrap')) {
    document.getElementById('headCatDropdownList')?.classList.add('hidden');
  }
  if (!e.target.closest('.cat-step-search-wrap')) {
    document.querySelectorAll('.step-search-results').forEach((el) => el.classList.add('hidden'));
  }
});

function compressImageFile(file, callback) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const MAX_SIZE = 600;
      let width = img.width, height = img.height;
      if (width > MAX_SIZE || height > MAX_SIZE) {
        if (width > height) { height = Math.round((height * MAX_SIZE) / width); width = MAX_SIZE; }
        else { width = Math.round((width * MAX_SIZE) / height); height = MAX_SIZE; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      callback(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleHeadCatPhotoSelect(event) {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  compressImageFile(file, (dataUrl) => {
    state.pendingHeadCatPhoto = dataUrl;
    const prev = document.getElementById('headCatPhotoPreview');
    if (prev) { prev.src = dataUrl; prev.classList.remove('hidden'); }
    document.getElementById('btnRemoveHeadCatPhoto')?.classList.remove('hidden');
  });
}

function clearHeadCatPhoto() {
  state.pendingHeadCatPhoto = '';
  const inp = document.getElementById('headCatPhotoInput');
  if (inp) inp.value = '';
  const prev = document.getElementById('headCatPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById('btnRemoveHeadCatPhoto')?.classList.add('hidden');
}

async function handleAddHeading(e) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const input = document.getElementById('newHeadingName');
  const name = String(input?.value || '').trim();
  if (!name) return;
  try {
    const res = await api('/api/headings', { method: 'POST', body: JSON.stringify({ name }) });
    state.headings = res.headings || state.headings;
    input.value = '';
    populateHeadingAndHeadCatSelects();
    renderCategoriesPage();
    showToast(`Heading "${name}" save ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteHeading(id, name) {
  if (!isStrictAdminPanel() || !confirm(`Heading "${name}" delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/headings/${encodeURIComponent(id)}`, { method: 'DELETE' });
    state.headings = res.headings || [];
    const rawList = res.headCategories || state.headCategories || [];
    state.headCategories = rawList;
    populateHeadingAndHeadCatSelects();
    renderCategoriesPage();
    showToast(`Heading "${name}" deleted.`);
  } catch (err) { showToast(err.message, true); }
}

async function handleAddHeadCategory(e) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const headingId = document.getElementById('headCatHeadingSelect')?.value || '';
  const nameInput = document.getElementById('newHeadCategoryName');
  const name = String(nameInput?.value || '').trim();
  if (!headingId || !name) return;
  try {
    const res = await api('/api/head-categories', { method: 'POST', body: JSON.stringify({ headingId, name, image: state.pendingHeadCatPhoto || '' }) });
    state.headCategories = res.headCategories || state.headCategories;
    const savedHc = res.headCategory || (state.headCategories || []).find((x) => String(x.name || '').trim().toLowerCase() === name.toLowerCase());
    if (savedHc && savedHc.name) {
      state.openedHeadCategoryKey = String(savedHc.name).trim().toLowerCase();
      state.activeSplitCategoryName = null;
      state.activeSplitVarietyId = null;
      state.pausedSplitStepKeys = [];
      state.openedCategoryName = null;
      state.selectedCategoryName = null;
    }
    nameInput.value = '';
    clearHeadCatPhoto();
    populateHeadingAndHeadCatSelects();
    renderCategoriesPage();
    const listCardEl = document.getElementById('categoriesListCard');
    if (listCardEl) {
      listCardEl.classList.remove('hidden');
      listCardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast(`Head Category "${name}" save ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteHeadCategory(id, name) {
  if (!isStrictAdminPanel() || !confirm(`Head Category "${name}" delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/head-categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
    state.headCategories = res.headCategories || [];
    state.categories = res.categories || state.categories;
    populateHeadingAndHeadCatSelects();
    renderCategoriesPage();
    showToast(`Head Category "${name}" deleted.`);
  } catch (err) { showToast(err.message, true); }
}

function openEditHeadCategory(id) {
  if (!isStrictAdminPanel()) return;
  const hcObj = (state.headCategories || []).find((x) => x.id === id);
  if (!hcObj) return;
  const box = document.getElementById('adminEditHeadCategoryBox');
  document.getElementById('editHeadCatIdLabel').textContent = hcObj.name;
  document.getElementById('editHeadCatOriginalId').value = hcObj.id;
  const hSel = document.getElementById('editHeadCatHeadingSelect');
  if (hSel) {
    hSel.innerHTML = `<option value="">-- Select Heading --</option>` + (state.headings || []).map((h) => `<option value="${h.id}">${h.name}</option>`).join('');
    hSel.value = hcObj.headingId || '';
  }
  document.getElementById('editHeadCatName').value = hcObj.name || '';
  state.pendingEditHeadCatPhoto = hcObj.image || '';
  const prev = document.getElementById('editHeadCatPhotoPreview');
  const remBtn = document.getElementById('btnRemoveEditHeadCatPhoto');
  if (hcObj.image && prev) { prev.src = hcObj.image; prev.classList.remove('hidden'); remBtn?.classList.remove('hidden'); }
  else { if (prev) { prev.src = ''; prev.classList.add('hidden'); } remBtn?.classList.add('hidden'); }
  box.classList.remove('hidden');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEditHeadCategory() {
  document.getElementById('adminEditHeadCategoryBox')?.classList.add('hidden');
  state.pendingEditHeadCatPhoto = '';
}

function handleEditHeadCatPhotoSelect(event) {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  compressImageFile(file, (dataUrl) => {
    state.pendingEditHeadCatPhoto = dataUrl;
    const prev = document.getElementById('editHeadCatPhotoPreview');
    if (prev) { prev.src = dataUrl; prev.classList.remove('hidden'); }
    document.getElementById('btnRemoveEditHeadCatPhoto')?.classList.remove('hidden');
  });
}

function clearEditHeadCatPhoto() {
  state.pendingEditHeadCatPhoto = '';
  const inp = document.getElementById('editHeadCatPhotoInput');
  if (inp) inp.value = '';
  const prev = document.getElementById('editHeadCatPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById('btnRemoveEditHeadCatPhoto')?.classList.add('hidden');
}

async function handleUpdateHeadCategory(e) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const id = document.getElementById('editHeadCatOriginalId')?.value || '';
  const headingId = document.getElementById('editHeadCatHeadingSelect')?.value || '';
  const name = String(document.getElementById('editHeadCatName')?.value || '').trim();
  if (!id || !name) return;
  try {
    const res = await api(`/api/head-categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ headingId, name, image: state.pendingEditHeadCatPhoto || '' }) });
    state.headCategories = res.headCategories || state.headCategories;
    state.categories = res.categories || state.categories;
    cancelEditHeadCategory();
    populateHeadingAndHeadCatSelects();
    renderCategoriesPage();
    showToast(`Head Category "${name}" update ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

function openEditCategory(catId) {
  if (!isStrictAdminPanel()) return;
  const cat = (state.categories || []).find((c) => c.id === catId);
  if (!cat) return;
  populateHeadingAndHeadCatSelects();
  document.getElementById('editCategoryIdLabel').textContent = cat.name;
  document.getElementById('editCategoryOriginalId').value = cat.id;
  document.getElementById('editCategoryName').value = cat.name;
  state.pendingEditCatPhoto = cat.image || '';
  const prev = document.getElementById('editCatPhotoPreview');
  const remBtn = document.getElementById('btnRemoveEditCatPhoto');
  if (cat.image && prev) { prev.src = cat.image; prev.classList.remove('hidden'); remBtn?.classList.remove('hidden'); }
  else { if (prev) { prev.src = ''; prev.classList.add('hidden'); } remBtn?.classList.add('hidden'); }
  const eSel = document.getElementById('editCategoryHeadCatSelect');
  if (eSel) {
    const matched = (state.headCategories || []).find((hcObj) =>
      (cat.headCategoryId && hcObj.id === cat.headCategoryId) ||
      (cat.headCategoryName && String(hcObj.name || '').toLowerCase() === String(cat.headCategoryName || '').toLowerCase())
    );
    eSel.value = matched ? matched.id : '';
  }
  const box = document.getElementById('adminEditCategoryBox');
  box.classList.remove('hidden');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEditCategory() {
  document.getElementById('adminEditCategoryBox')?.classList.add('hidden');
  state.pendingEditCatPhoto = '';
}

async function handleUpdateCategory(e) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const catId = document.getElementById('editCategoryOriginalId')?.value;
  const name = String(document.getElementById('editCategoryName')?.value || '').trim();
  const headCategoryId = String(document.getElementById('editCategoryHeadCatSelect')?.value || '').trim();
  const hcObj = (state.headCategories || []).find((hcObj) => hcObj.id === headCategoryId);
  const headCategoryName = hcObj ? hcObj.name : '';
  if (!catId || !name || !headCategoryId) return showToast('Head Category select karein.', true);
  try {
    const res = await api(`/api/categories/${encodeURIComponent(catId)}`, { method: 'PUT', body: JSON.stringify({ name, headCategoryId, headCategoryName, image: state.pendingEditCatPhoto || '' }) });
    state.categories = res.categories || state.categories;
    cancelEditCategory();
    populateCategorySelects();
    if (res.category?.headCategoryName) state.openedHeadCategoryKey = String(res.category.headCategoryName).trim().toLowerCase();
    renderCategoriesPage();
    showToast(`Category "${name}" update ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function loadCategoriesAndRender() {
  await loadCategories();
  renderCategoriesPage();
}

function resolveHeadCategoryHeadingName(hcObj) {
  if (!hcObj) return '';
  if (hcObj.headingName && String(hcObj.headingName).trim()) return String(hcObj.headingName).trim();
  const hId = hcObj.headingId;
  if (hId) {
    const found = (state.headings || []).find((h) => String(h.id) === String(hId));
    if (found && found.name) return String(found.name).trim();
  }
  return '';
}

function renderCategoriesPage() {
  const isAdmin = isStrictAdminPanel();
  const isDrilledIn = !!state.openedHeadCategoryKey || !!state.openedCategoryName || !!state.selectedCategoryName;

  document.getElementById('adminAddHeadingBox')?.classList.toggle('hidden', !isAdmin || isDrilledIn);
  document.getElementById('adminAddHeadCategoryBox')?.classList.toggle('hidden', !isAdmin || isDrilledIn);
  document.getElementById('adminAddCategoryBox')?.classList.toggle('hidden', !isAdmin || isDrilledIn);
  if (isDrilledIn) {
    document.getElementById('adminEditHeadCategoryBox')?.classList.add('hidden');
    document.getElementById('adminEditCategoryBox')?.classList.add('hidden');
  }

  const hChips = document.getElementById('headingsListChips');
  if (hChips && isAdmin) {
    hChips.innerHTML = (state.headings || []).length
      ? state.headings.map((h) => {
          const safe = h.name.replace(/'/g, "\\'");
          return `<span class="chip">${h.name} <button type="button" style="border:none;background:none;color:#b91c1c;font-weight:700;cursor:pointer;margin-left:4px;" onclick="handleDeleteHeading('${h.id}', '${safe}')">×</button></span>`;
        }).join('')
      : '<small class="muted">Abhi koi heading add nahi hai.</small>';
  }

  const hcGridAdmin = document.getElementById('headCategoriesGridAdmin');
  if (hcGridAdmin && isAdmin) {
    hcGridAdmin.innerHTML = (state.headCategories || []).length
      ? state.headCategories.map((hcObj) => {
          const safe = hcObj.name.replace(/'/g, "\\'");
          const safeKey = String(hcObj.name || '').trim().toLowerCase().replace(/'/g, "\\'");
          const imgHtml = hcObj.image
            ? `<div class="head-cat-photo-box"><img src="${hcObj.image}" alt="${hcObj.name}" /></div>`
            : `<div class="head-cat-photo-box"><span class="prod-photo-placeholder">No Photo</span></div>`;
          return `<div class="head-cat-card">
            ${imgHtml}
            <small class="muted">${resolveHeadCategoryHeadingName(hcObj) || 'No Heading'}</small>
            <h4>${hcObj.name}</h4>
            <div class="cat-card-actions">
              <button type="button" class="btn small primary" onclick="toggleHeadCategoryGroup('${safeKey}')">Open</button>
              <button type="button" class="btn small warn" onclick="openEditHeadCategory('${hcObj.id}')">Edit</button>
              <button type="button" class="btn small danger" onclick="handleDeleteHeadCategory('${hcObj.id}', '${safe}')">Delete</button>
            </div>
          </div>`;
        }).join('')
      : '<small class="muted">Abhi koi head category add nahi hai.</small>';
  }

  const browseWrap = document.getElementById('headingsBrowseSection');
  if (browseWrap) {
    const showCustomerBrowse = !isAdmin && !isDrilledIn;
    if (showCustomerBrowse) {
      const q = String(state.categoryBrowseSearch || '').trim().toLowerCase();
      const searchHtml = `
        <div class="cat-browse-search-wrap">
          <span class="cat-browse-search-icon">🔍</span>
          <input type="text" class="cat-browse-search-input" placeholder="Search categories, sweets, atta, drinks..." value="${String(state.categoryBrowseSearch || '').replace(/"/g, '&quot;')}" oninput="handleCategoryBrowseSearch(this.value)" />
        </div>
      `;
      const pastelClasses = ['pastel-mint', 'pastel-peach', 'pastel-lavender', 'pastel-sage', 'pastel-amber', 'pastel-sky'];
      let cardIdx = 0;
      const headingsHtml = (state.headings || []).map((h) => {
        const hcs = (state.headCategories || []).filter((hcObj) => {
          if (hcObj.headingId !== h.id) return false;
          if (!q) return true;
          return String(hcObj.name || '').toLowerCase().includes(q) || String(h.name || '').toLowerCase().includes(q);
        });
        if (!hcs.length) return '';
        return `<div class="heading-group-block">
          <h3 class="cat-screenshot-heading">${h.name}</h3>
          <div class="cat-screenshot-grid">
            ${hcs.map((hcObj) => {
              const pastel = pastelClasses[(cardIdx++) % pastelClasses.length];
              const safeKey = String(hcObj.name || '').trim().toLowerCase().replace(/'/g, "\\'");
              const imgHtml = hcObj.image ? `<img src="${hcObj.image}" alt="${hcObj.name}" class="cat-screenshot-img" />` : `<span class="prod-photo-placeholder">No Photo</span>`;
              return `<button type="button" class="cat-screenshot-card" onclick="toggleHeadCategoryGroup('${safeKey}')">
                <div class="cat-screenshot-thumb ${pastel}">${imgHtml}</div>
                <span class="cat-screenshot-label">${hcObj.name}</span>
              </button>`;
            }).join('')}
          </div>
        </div>`;
      }).join('');
      browseWrap.classList.remove('hidden');
      browseWrap.innerHTML = searchHtml + (headingsHtml || '<p class="muted">Koi matching category nahi mili.</p>');
    } else {
      browseWrap.classList.add('hidden');
      browseWrap.innerHTML = '';
    }
  }

  populateHeadingAndHeadCatSelects();

  const listCard = document.getElementById('categoriesListCard');
  const stepsPanel = document.getElementById('categoryStepsInnerSection');
  const prodSection = document.getElementById('categoryProductsSection');
  const grid = document.getElementById('categoriesGrid');
  if (!grid) return;

  if (state.selectedCategoryName) {
    listCard?.classList.add('hidden');
    stepsPanel?.classList.add('hidden');
    openCategoryProducts(state.selectedCategoryName, true);
    return;
  }

  const varietiesPanel = document.getElementById('categoryVarietiesInnerSection');

  if (state.openedCategoryName && state.openedVarietyId) {
    listCard?.classList.add('hidden');
    varietiesPanel?.classList.add('hidden');
    prodSection?.classList.add('hidden');
    openCategoryStepsView(state.openedCategoryName);
    return;
  }

  if (state.openedCategoryName) {
    listCard?.classList.add('hidden');
    stepsPanel?.classList.add('hidden');
    prodSection?.classList.add('hidden');
    openCategoryVarietiesView(state.openedCategoryName);
    return;
  }

  listCard?.classList.remove('hidden');
  varietiesPanel?.classList.add('hidden');
  stepsPanel?.classList.add('hidden');
  prodSection?.classList.add('hidden');

  const sourceProducts = isAdmin ? (state.productData.globalAllProducts || state.productData.allProducts || []) : (state.productData.allProducts || []);

  if (!state.categories.length) {
    grid.innerHTML = '<p class="muted">Abhi koi category add nahi ki gayi hai.</p>';
    return;
  }

  const buildCatCardHtml = (cat) => {
    const count = sourceProducts.filter((p) => String(p.category || '').trim().toLowerCase() === cat.name.toLowerCase()).length;
    const safeName = cat.name.replace(/'/g, "\\'");
    const steps = Array.isArray(cat.steps) ? cat.steps : [];

    return `
      <div class="cat-card">
        ${cat.image ? `<div class="cat-card-thumb"><img src="${cat.image}" alt="${cat.name}" /></div>` : ''}
        <h4>${cat.name}</h4>
        <span>${count} Product${count === 1 ? '' : 's'} • ${steps.length} Step${steps.length === 1 ? '' : 's'}</span>
        <div class="cat-card-actions">
          <button type="button" class="btn small primary" onclick="openCategoryVarietiesView('${safeName}')">Add Varieties</button>
          ${isAdmin ? `<button type="button" class="btn small warn" onclick="openEditCategory('${cat.id}')">Edit</button>` : ''}
          ${isAdmin ? `<button type="button" class="btn small danger" onclick="handleDeleteCategory('${cat.id}', '${safeName}')">Delete</button>` : ''}
        </div>
      </div>
    `;
  };

  const groupsMap = new Map();
  (state.headCategories || []).forEach((hcObj) => {
    const groupTitle = String(hcObj.name || '').trim();
    if (!groupTitle) return;
    const key = groupTitle.toLowerCase();
    const resolvedHeading = resolveHeadCategoryHeadingName(hcObj);
    if (!groupsMap.has(key)) {
      groupsMap.set(key, { title: groupTitle, headingName: resolvedHeading, image: hcObj.image || '', categories: [] });
    }
  });
  state.categories.forEach((cat) => {
    const hcObj = (state.headCategories || []).find((hcObj) =>
      (cat.headCategoryId && hcObj.id === cat.headCategoryId) ||
      (cat.headCategoryName && String(hcObj.name || '').toLowerCase() === String(cat.headCategoryName || '').toLowerCase())
    );
    const groupTitle = (hcObj && hcObj.name) || cat.headCategoryName || 'Other Categories';
    const key = groupTitle.trim().toLowerCase();
    if (!groupsMap.has(key)) {
      groupsMap.set(key, { title: groupTitle, headingName: hcObj?.headingName || '', image: hcObj?.image || '', categories: [] });
    }
    groupsMap.get(key).categories.push(cat);
  });

  grid.classList.remove('category-grid');
  grid.classList.add('hc-category-groups-wrap');

  if (!isAdmin && !state.openedHeadCategoryKey && ((state.headings || []).length || (state.headCategories || []).length)) {
    grid.classList.add('hidden');
    return;
  }
  grid.classList.remove('hidden');

  const entries = Array.from(groupsMap.entries());
  const visibleEntries = state.openedHeadCategoryKey ? entries.filter(([key]) => key === state.openedHeadCategoryKey) : entries;

  if (!isAdmin && state.openedHeadCategoryKey && visibleEntries.length) {
    renderCustomerSplitView(grid, visibleEntries[0][1]);
    return;
  }
  document.body.classList.remove('cust-split-active');

  grid.innerHTML = visibleEntries.map(([key, grp]) => {
    const isOpen = state.openedHeadCategoryKey === key;
    const safeKey = key.replace(/'/g, "\\'");
    return `
      <div class="hc-category-group ${isOpen ? 'open' : ''}">
        <div class="hc-category-group-head clickable" onclick="toggleHeadCategoryGroup('${safeKey}')">
          <div style="display:flex;align-items:center;gap:12px;">
            ${grp.image ? `<img src="${grp.image}" alt="${grp.title}" class="hc-group-thumb" />` : ''}
            <div>
              <h3>${grp.title}</h3>
              <small class="muted">${grp.headingName ? `${grp.headingName} • ` : ''}${grp.categories.length} Categor${grp.categories.length === 1 ? 'y' : 'ies'}</small>
            </div>
          </div>
          <span class="hc-toggle-arrow">${isOpen ? '← Back' : 'Open →'}</span>
        </div>
        <div class="hc-category-list-body ${isOpen ? '' : 'hidden'}">
          <div class="category-grid">
            ${grp.categories.map(buildCatCardHtml).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function openCategoryStepsView(catName) {
  state.openedCategoryName = catName;
  state.selectedCategoryName = null;
  document.getElementById('categoriesListCard')?.classList.add('hidden');
  document.getElementById('categoryProductsSection')?.classList.add('hidden');

  const panel = document.getElementById('categoryStepsInnerSection');
  const titleEl = document.getElementById('openedCategoryStepsTitle');
  const subEl = document.getElementById('openedCategoryStepsSubtitle');
  const bodyEl = document.getElementById('categoryStepsInnerBody');
  if (!panel || !bodyEl) return;

  panel.classList.remove('hidden');
  const isAdmin = isStrictAdminPanel();
  const catObj = (state.categories || []).find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  const varietyObj = state.openedVarietyId && catObj ? (catObj.varieties || []).find((v) => v.id === state.openedVarietyId) : null;
  const steps = varietyObj ? (Array.isArray(varietyObj.steps) ? varietyObj.steps : []) : ((catObj && Array.isArray(catObj.steps)) ? catObj.steps : []);

  titleEl.textContent = varietyObj ? `${catName} — ${varietyObj.name} (Steps)` : `${catName} — Steps`;
  subEl.textContent = `${steps.length} step(s) available. Kisi bhi step ko Open karke uske products dekhein.`;

  const addControlsHtml = isAdmin && catObj ? `
    <div class="card subcard mb-16">
      <form class="form-grid" onsubmit="handleAddCategoryStep(event, '${catObj.id}')">
        <div class="cat-add-step-form">
          <input type="text" id="newStep_${catObj.id}" placeholder="New Step name (auto unique #)" required />
          <button type="submit" class="btn small primary">+ Add Step</button>
        </div>
        <div class="prod-photo-upload-wrap">
          <input type="file" id="newStepPhoto_${catObj.id}" accept="image/*" onchange="handleStepPhotoSelect(event, '${catObj.id}')" />
          <img id="stepPhotoPreview_${catObj.id}" class="prod-photo-preview hidden" alt="Step Preview" />
          <button type="button" id="btnRemoveStepPhoto_${catObj.id}" class="btn small danger hidden" onclick="clearStepPhoto('${catObj.id}')">Remove</button>
        </div>
      </form>
      <div class="cat-step-search-wrap">
        <input type="text" id="searchStep_${catObj.id}" placeholder="Search generated step # (e.g. 100001)" oninput="handleSearchGlobalSteps('${catObj.id}', this.value)" onfocus="handleSearchGlobalSteps('${catObj.id}', this.value)" />
        <div id="searchStepResults_${catObj.id}" class="step-search-results hidden"></div>
      </div>
    </div>
  ` : '';

  const allProds = isAdmin ? (state.productData.globalAllProducts || state.productData.allProducts || []) : (state.productData.allProducts || []);

  const rowsHtml = steps.length
    ? `<div class="step-detail-list">${steps.map((s) => {
        const stepNum = String(s.number || '').trim();
        const stepNameLower = String(s.name || '').trim().toLowerCase();
        const count = allProds.filter((p) => {
          const matchesStep = (stepNum && p.stepNumber === stepNum) || (stepNameLower && String(p.step || '').trim().toLowerCase() === stepNameLower);
          if (!matchesStep) return false;
          if (varietyObj) return p.varietyId === varietyObj.id || String(p.variety || '').trim().toLowerCase() === String(varietyObj.name || '').trim().toLowerCase();
          return true;
        }).length;
        const stepKey = String(s.number || s.name || '').trim().replace(/'/g, "\\'");
        const safeCat = String(catName).replace(/'/g, "\\'");
        const safeStep = String(s.name || '').replace(/'/g, "\\'");
        return `
          <div class="step-detail-row">
            <div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${s.image ? `<img src="${s.image}" alt="${s.name}" class="step-photo-thumb-lg" />` : ''}
                <div>
                  
                  <strong>${s.name}</strong>
                </div>
              </div>
              <div class="muted">${count} Product${count === 1 ? '' : 's'}</div>
            </div>
            <div class="toolbar-btns">
              <button type="button" class="btn small primary" onclick="openStepProductsInCategory('${safeCat}', '${stepKey}')">Open Step</button>
              ${isAdmin && catObj ? `<button type="button" class="btn small danger" onclick="handleDeleteCategoryStep('${catObj.id}', '${s.id}', '${safeStep}')">Delete</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<p class="muted">Is category ke andar abhi koi step add nahi hai.</p>`;

  bodyEl.innerHTML = addControlsHtml + rowsHtml;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeCategoryStepsView() {
  const catName = state.openedCategoryName;
  const hadVariety = !!state.openedVarietyId;
  state.selectedCategoryName = null;
  state.openedVarietyId = null;
  state.openedVarietyName = null;
  document.getElementById('categoryStepsInnerSection')?.classList.add('hidden');
  document.getElementById('categoryProductsSection')?.classList.add('hidden');
  if (hadVariety && catName) {
    openCategoryVarietiesView(catName);
  } else {
    state.openedCategoryName = null;
    document.getElementById('categoryVarietiesInnerSection')?.classList.add('hidden');
    document.getElementById('categoriesListCard')?.classList.remove('hidden');
    renderCategoriesPage();
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openStepProductsInCategory(catName, stepKey) {
  state.openedCategoryName = catName;
  state.selectedCategoryName = catName;
  state.selectedStepFilter = stepKey || 'ALL';
  document.getElementById('categoriesListCard')?.classList.add('hidden');
  document.getElementById('categoryStepsInnerSection')?.classList.add('hidden');
  openCategoryProducts(catName, true);
}

function handleCategoryBrowseSearch(val) {
  state.categoryBrowseSearch = String(val || '');
  renderCategoriesPage();
  const inp = document.querySelector('.cat-browse-search-input');
  if (inp) {
    inp.focus();
    const len = inp.value.length;
    try { inp.setSelectionRange(len, len); } catch (_) {}
  }
}

function selectCustomerSplitCategory(catName) {
  state.activeSplitCategoryName = catName;
  state.activeSplitVarietyId = null;
  state.activeSplitStepId = 'ALL';
  state.pausedSplitStepKeys = [];
  state.openedCategoryName = null;
  state.selectedCategoryName = null;
  renderCategoriesPage();
  const content = document.querySelector('.cust-split-content');
  if (content) content.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function selectCustomerSplitVariety(varietyId) {
  state.activeSplitVarietyId = varietyId || null;
  state.activeSplitStepId = 'ALL';
  state.pausedSplitStepKeys = [];
  renderCategoriesPage();
}

function selectCustomerSplitStep(stepId) {
  const nextId = stepId || 'ALL';
  if (state.activeSplitStepId === nextId) return;
  state.activeSplitStepId = nextId;
  renderCategoriesPage();
}

let __splitStepTickerTimer = null;
let __splitProductSliderTimers = [];

function clearSplitProductSliders() {
  __splitProductSliderTimers.forEach((t) => clearInterval(t));
  __splitProductSliderTimers = [];
}

function initSplitProductSliders() {
  clearSplitProductSliders();
  const pausedSet = new Set(state.pausedSplitStepKeys || []);
  const tracks = document.querySelectorAll('.cust-split-prod-grid[data-step-key]');

  tracks.forEach((track) => {
    const key = track.getAttribute('data-step-key') || '';
    if (!key || pausedSet.has(key)) return;

    const pauseThisStep = () => {
      if (!pausedSet.has(key)) {
        pausedSet.add(key);
        state.pausedSplitStepKeys = Array.from(pausedSet);
      }
      if (track.__autoTimer) {
        clearInterval(track.__autoTimer);
        track.__autoTimer = null;
      }
    };

    track.addEventListener('pointerdown', pauseThisStep, { passive: true });
    track.addEventListener('touchstart', pauseThisStep, { passive: true });
    track.addEventListener('wheel', pauseThisStep, { passive: true });

    const timer = setInterval(() => {
      if (pausedSet.has(key) || !track.isConnected) {
        clearInterval(timer);
        return;
      }
      if (track.scrollWidth <= track.clientWidth + 4) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft >= maxScroll - 2) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        track.scrollLeft += 1.2;
      }
    }, 24);

    track.__autoTimer = timer;
    __splitProductSliderTimers.push(timer);
  });
}

function initSplitStepTicker() {
  if (__splitStepTickerTimer) {
    clearInterval(__splitStepTickerTimer);
    __splitStepTickerTimer = null;
  }
  const track = document.querySelector('.cust-steps-ticker-track');
  if (!track) return;

  let paused = false;
  let resumeTimeout = null;
  const pause = () => {
    paused = true;
    clearTimeout(resumeTimeout);
  };
  const resumeLater = (delay = 1400) => {
    clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => { paused = false; }, delay);
  };

  track.addEventListener('mouseenter', pause);
  track.addEventListener('mouseleave', () => resumeLater(400));
  track.addEventListener('touchstart', pause, { passive: true });
  track.addEventListener('touchend', () => resumeLater(1800), { passive: true });
  track.addEventListener('wheel', () => { pause(); resumeLater(1200); }, { passive: true });

  // Single delegated click handler reading fixed data-step-id
  track.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step-id]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const stepId = btn.getAttribute('data-step-id') || 'ALL';
    selectCustomerSplitStep(stepId);
  });

  __splitStepTickerTimer = setInterval(() => {
    if (paused || track.scrollWidth <= track.clientWidth + 4) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft >= maxScroll - 2) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      track.scrollLeft += 1;
    }
  }, 24);
}

function renderCustomerSplitView(grid, grp) {
  const cats = grp.categories || [];
  if (!cats.length) {
    clearSplitProductSliders();
    document.body.classList.remove('cust-split-active');
    grid.innerHTML = '<p class="muted">Is Head Category ke andar abhi koi category nahi hai.</p>';
    return;
  }
  const hasActive = cats.some((c) => c.name === state.activeSplitCategoryName);
  const activeCat = hasActive ? cats.find((c) => c.name === state.activeSplitCategoryName) : cats[0];
  state.activeSplitCategoryName = activeCat.name;

  const allProds = state.productData.allProducts || [];
  const sidebarHtml = cats.map((cat) => {
    const isActive = cat.name === activeCat.name;
    const safeName = String(cat.name || '').replace(/'/g, "\\'");
    const thumbHtml = cat.image ? `<img src="${cat.image}" alt="${cat.name}" />` : String(cat.name || '?').trim().charAt(0).toUpperCase();
    return `
      <button type="button" class="cust-split-cat-item ${isActive ? 'active' : ''}" onclick="selectCustomerSplitCategory('${safeName}')">
        <div class="cust-split-cat-thumb">${thumbHtml}</div>
        <span>${cat.name}</span>
      </button>
    `;
  }).join('');

  const definedVarieties = Array.isArray(activeCat.varieties) ? activeCat.varieties : [];
  const definedSteps = Array.isArray(activeCat.steps) ? activeCat.steps : [];
  const usedIds = new Set();
  const stepsHtml = [];

  let varietiesSliderHtml = '';
  let stepsTickerHtml = '';
  let selectedVariety = null;

  const getStepKey = (s) => String(s.id || s.number || s.name || '').trim();

  if (definedVarieties.length) {
    const hasSelectedVar = definedVarieties.some((v) => v.id === state.activeSplitVarietyId);
    selectedVariety = hasSelectedVar ? definedVarieties.find((v) => v.id === state.activeSplitVarietyId) : definedVarieties[0];
    state.activeSplitVarietyId = selectedVariety.id;

    varietiesSliderHtml = `
      <div class="cust-varieties-slider">
        ${definedVarieties.map((v) => {
          const isActive = v.id === selectedVariety.id;
          const safeVarId = String(v.id || '').replace(/'/g, "\\'");
          return `<button type="button" class="cust-variety-chip ${isActive ? 'active' : ''}" onclick="selectCustomerSplitVariety('${safeVarId}')">${v.name}</button>`;
        }).join('')}
      </div>
    `;

    const vSteps = Array.isArray(selectedVariety.steps) ? selectedVariety.steps : [];
    const activeStepValid = state.activeSplitStepId === 'ALL' || vSteps.some((s) => getStepKey(s) === state.activeSplitStepId);
    if (!activeStepValid) state.activeSplitStepId = 'ALL';

    if (vSteps.length) {
      const chipSetHtml = [
        `<button type="button" class="cust-step-ticker-chip ${state.activeSplitStepId === 'ALL' ? 'active' : ''}" data-step-id="ALL">All</button>`,
        ...vSteps.map((s) => {
          const sid = getStepKey(s).replace(/"/g, '&quot;');
          const isActive = state.activeSplitStepId === getStepKey(s);
          return `<button type="button" class="cust-step-ticker-chip ${isActive ? 'active' : ''}" data-step-id="${sid}">${s.image ? `<img src="${s.image}" alt="${s.name}" class="step-photo-thumb" />` : ''}<span>${s.name}</span></button>`;
        })
      ].join('');
      stepsTickerHtml = `
        <div class="cust-steps-ticker-wrap">
          <div class="cust-steps-ticker-track">${chipSetHtml}</div>
        </div>
      `;

      const visibleSteps = state.activeSplitStepId === 'ALL'
        ? vSteps
        : vSteps.filter((s) => getStepKey(s) === state.activeSplitStepId);

      visibleSteps.forEach((step) => {
        const stepNum = String(step.number || '').trim();
        const stepNameLower = String(step.name || '').trim().toLowerCase();
        const stepTrackKey = `${activeCat.name}::${selectedVariety.id}::${getStepKey(step)}`;
        const stepProds = allProds.filter((p) => {
          const matchVar = p.varietyId === selectedVariety.id || String(p.variety || '').trim().toLowerCase() === String(selectedVariety.name || '').trim().toLowerCase();
          if (!matchVar) return false;
          return (stepNum && p.stepNumber === stepNum) || (stepNameLower && String(p.step || '').trim().toLowerCase() === stepNameLower);
        });
        stepProds.forEach((p) => usedIds.add(p.id));
        stepsHtml.push(`
          <div class="cust-split-step-block">
            <div class="cust-split-step-title"><h4>${step.image ? `<img src="${step.image}" alt="${step.name}" class="step-photo-thumb" />` : ''}<span>${step.name}</span></h4></div>
            ${stepProds.length
              ? `<div class="cust-split-prod-grid" data-step-key="${stepTrackKey.replace(/"/g, '&quot;')}">${stepProds.map((p) => buildCategoryProductCardHtml(p, { hideCustomerMeta: true })).join('')}</div>`
              : `<p class="muted" style="font-size:0.78rem;">Is step me abhi koi product nahi hai.</p>`}
          </div>
        `);
      });
    } else {
      stepsHtml.push(`<p class="muted" style="font-size:0.78rem;">Is variety me abhi koi step nahi hai.</p>`);
    }
  } else {
    const activeStepValid = state.activeSplitStepId === 'ALL' || definedSteps.some((s) => getStepKey(s) === state.activeSplitStepId);
    if (!activeStepValid) state.activeSplitStepId = 'ALL';

    if (definedSteps.length) {
      const chipSetHtml = [
        `<button type="button" class="cust-step-ticker-chip ${state.activeSplitStepId === 'ALL' ? 'active' : ''}" data-step-id="ALL">All</button>`,
        ...definedSteps.map((s) => {
          const sid = getStepKey(s).replace(/"/g, '&quot;');
          const isActive = state.activeSplitStepId === getStepKey(s);
          return `<button type="button" class="cust-step-ticker-chip ${isActive ? 'active' : ''}" data-step-id="${sid}">${s.image ? `<img src="${s.image}" alt="${s.name}" class="step-photo-thumb" />` : ''}<span>${s.name}</span></button>`;
        })
      ].join('');
      stepsTickerHtml = `
        <div class="cust-steps-ticker-wrap">
          <div class="cust-steps-ticker-track">${chipSetHtml}</div>
        </div>
      `;
    }

    const visibleSteps = state.activeSplitStepId === 'ALL'
      ? definedSteps
      : definedSteps.filter((s) => getStepKey(s) === state.activeSplitStepId);

    visibleSteps.forEach((step) => {
      const stepNum = String(step.number || '').trim();
      const stepNameLower = String(step.name || '').trim().toLowerCase();
      const stepTrackKey = `${activeCat.name}::base::${getStepKey(step)}`;
      const stepProds = allProds.filter((p) => (stepNum && p.stepNumber === stepNum) || (stepNameLower && String(p.step || '').trim().toLowerCase() === stepNameLower));
      stepProds.forEach((p) => usedIds.add(p.id));
      stepsHtml.push(`
        <div class="cust-split-step-block">
          <div class="cust-split-step-title"><h4>${step.image ? `<img src="${step.image}" alt="${step.name}" class="step-photo-thumb" />` : ''}<span>${step.name}</span></h4></div>
          ${stepProds.length
            ? `<div class="cust-split-prod-grid" data-step-key="${stepTrackKey.replace(/"/g, '&quot;')}">${stepProds.map((p) => buildCategoryProductCardHtml(p, { hideCustomerMeta: true })).join('')}</div>`
            : `<p class="muted" style="font-size:0.78rem;">Is step me abhi koi product nahi hai.</p>`}
        </div>
      `);
    });
  }

  const contentHtml = stepsHtml.length ? stepsHtml.join('') : `<p class="muted">Is category me abhi koi step ya product add nahi hai.</p>`;

  document.body.classList.add('cust-split-active');
  grid.classList.remove('category-grid', 'hc-category-groups-wrap', 'hidden');
  grid.innerHTML = `
    <div class="cust-split-layout">
      <aside class="cust-split-sidebar">${sidebarHtml}</aside>
      <div class="cust-split-content">
        <div class="cust-split-header">
          <div>
            <h3>${activeCat.name}</h3>
            <small class="muted">${grp.title} • ${definedVarieties.length} Variet${definedVarieties.length === 1 ? 'y' : 'ies'}</small>
          </div>
          <button type="button" class="btn small" onclick="toggleHeadCategoryGroup('${String(state.openedHeadCategoryKey || '').replace(/'/g, "\\'")}')">← Back</button>
        </div>
        ${varietiesSliderHtml}
        ${stepsTickerHtml}
        ${contentHtml}
      </div>
    </div>
  `;
  initSplitStepTicker();
  initSplitProductSliders();
}

function toggleHeadCategoryGroup(key) {
  clearCategorySliders();
  clearSplitProductSliders();
  state.selectedCategoryName = null;
  state.openedCategoryName = null;
  state.selectedStepFilter = 'ALL';
  state.openedHeadCategoryKey = state.openedHeadCategoryKey === key ? null : key;
  state.activeSplitCategoryName = null;
  state.activeSplitVarietyId = null;
  state.pausedSplitStepKeys = [];
  renderCategoriesPage();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function handleAddCategoryStep(e, catId) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const input = document.getElementById(`newStep_${catId}`);
  const name = String(input?.value || '').trim();
  if (!name) return;
  try {
    const payload = state.openedVarietyId ? { name, image: state.pendingStepPhoto || '', varietyId: state.openedVarietyId } : { name, image: state.pendingStepPhoto || '' };
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/steps`, { method: 'POST', body: JSON.stringify(payload) });
    state.categories = res.categories || state.categories;
    if (Array.isArray(res.globalStepsPool)) state.globalStepsPool = res.globalStepsPool;
    input.value = '';
    clearStepPhoto(catId);
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryStepsView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Step "#${res.step?.number || ''} — ${name}" create ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

function handleSearchGlobalSteps(catId, query) {
  const wrap = document.getElementById(`searchStepResults_${catId}`);
  if (!wrap) return;
  const q = String(query || '').trim().toLowerCase();
  const matches = (state.globalStepsPool || []).filter((s) => !q || String(s.number).toLowerCase().includes(q) || String(s.name).toLowerCase().includes(q));
  if (!matches.length) {
    wrap.innerHTML = `<div class="step-search-item" style="cursor:default;color:#667085;">No matching step number found</div>`;
    wrap.classList.remove('hidden');
    return;
  }
  wrap.innerHTML = matches.map((s) => `
    <div class="step-search-item" onclick="handleLinkExistingStep('${catId}', '${s.number}', '${s.name.replace(/'/g, "\\'")}')">
      <span><span class="step-num-badge">#${s.number}</span> ${s.name}</span>
      <strong style="font-size:0.72rem;color:#1d4ed8;">+ Save</strong>
    </div>
  `).join('');
  wrap.classList.remove('hidden');
}

async function handleLinkExistingStep(catId, stepNumber, stepName) {
  if (!isStrictAdminPanel()) return;
  try {
    const payload = state.openedVarietyId ? { number: stepNumber, varietyId: state.openedVarietyId } : { number: stepNumber };
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/steps`, { method: 'POST', body: JSON.stringify(payload) });
    state.categories = res.categories || state.categories;
    if (Array.isArray(res.globalStepsPool)) state.globalStepsPool = res.globalStepsPool;
    document.getElementById(`searchStepResults_${catId}`)?.classList.add('hidden');
    const linkedCat = (state.categories || []).find((c) => c.id === catId);
    if (linkedCat) state.openedCategoryName = linkedCat.name;
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryStepsView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Step "#${stepNumber} — ${stepName}" save ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteCategoryStep(catId, stepId, stepName) {
  if (!isStrictAdminPanel() || !confirm(`Kya aap step "${stepName}" delete karna chahte hain?`)) return;
  try {
    const q = state.openedVarietyId ? `?varietyId=${encodeURIComponent(state.openedVarietyId)}` : '';
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/steps/${encodeURIComponent(stepId)}${q}`, { method: 'DELETE' });
    state.categories = res.categories || state.categories;
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryStepsView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Step "${stepName}" deleted.`);
  } catch (err) { showToast(err.message, true); }
}

let __sliderTimers = [];
function clearCategorySliders() {
  __sliderTimers.forEach((t) => clearInterval(t));
  __sliderTimers = [];
}

function initCategorySliders() {
  clearCategorySliders();
  const tracks = document.querySelectorAll('.step-slider-track, .step-tabs-slider-track');
  tracks.forEach((track) => {
    let paused = false;
    let resumeTimeout = null;
    const pause = () => { paused = true; clearTimeout(resumeTimeout); };
    const resumeLater = (delay = 1400) => { clearTimeout(resumeTimeout); resumeTimeout = setTimeout(() => { paused = false; }, delay); };
    track.addEventListener('mouseenter', pause);
    track.addEventListener('mouseleave', () => resumeLater(400));
    track.addEventListener('touchstart', pause, { passive: true });
    track.addEventListener('touchend', () => resumeLater(1800), { passive: true });
    const timer = setInterval(() => {
      if (paused || track.scrollWidth <= track.clientWidth + 4) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft >= maxScroll - 2) track.scrollTo({ left: 0, behavior: 'smooth' });
      else track.scrollLeft += 1.2;
    }, 24);
    __sliderTimers.push(timer);
  });
}

async function handleAddCategory(e) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const input = document.getElementById('newCategoryName');
  const hcSelect = document.getElementById('catHeadCategorySelect');
  const name = String(input?.value || '').trim();
  const headCategoryId = String(hcSelect?.value || '').trim();
  const hcObj = (state.headCategories || []).find((hcObj) => hcObj.id === headCategoryId);
  if (!name || !headCategoryId || !hcObj) return showToast('Head Category select karein.', true);
  try {
    const res = await api('/api/categories', { method: 'POST', body: JSON.stringify({ name, headCategoryId: hcObj.id, headCategoryName: hcObj.name, image: state.pendingCatPhoto || '' }) });
    state.categories = res.categories || [...state.categories, res.category];
    input.value = '';
    clearStepPhoto(catId);
    populateCategorySelects();
    state.openedHeadCategoryKey = String(hcObj.name).trim().toLowerCase();
    renderCategoriesPage();
    renderPrimaryNav();
    renderDashboardMenuCards();
    showToast(`Category "${name}" save ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteCategory(catId, catName) {
  if (!isStrictAdminPanel() || !confirm(`Kya aap category "${catName}" delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/categories/${encodeURIComponent(catId)}`, { method: 'DELETE' });
    state.categories = res.categories || state.categories.filter((c) => c.id !== catId);
    if (state.openedCategoryName && state.openedCategoryName.toLowerCase() === catName.toLowerCase()) state.openedCategoryName = null;
    if (state.selectedCategoryName && state.selectedCategoryName.toLowerCase() === catName.toLowerCase()) state.selectedCategoryName = null;
    populateCategorySelects();
    if (res.category?.headCategoryName) state.openedHeadCategoryKey = String(res.category.headCategoryName).trim().toLowerCase();
    renderCategoriesPage();
    renderPrimaryNav();
    renderDashboardMenuCards();
    showToast(`Category "${catName}" deleted.`);
  } catch (err) { showToast(err.message, true); }
}

function buildCategoryProductCardHtml(p, opts = {}) {
  const hideCustomerMeta = !!opts.hideCustomerMeta;
  const unitLabel = p.unitMode === 'weight' ? 'kg' : 'pcs';
  const displayStock = p.unitMode === 'weight' ? `${(Number(p.totalStock || 0) / 1000).toFixed(3)} kg` : `${p.totalStock} pcs`;
  let stockBadge = `<span class="stock-tag stock-ok">Total Stock: ${displayStock}</span>`;
  if (p.totalStock <= 0) stockBadge = `<span class="stock-tag stock-out">Out of Stock (0)</span>`;
  else if (p.totalStock <= p.lowStockThreshold) stockBadge = `<span class="stock-tag stock-low">Low Stock: ${displayStock}</span>`;
  if (isStrictAdminPanel() && state.productFilter === 'admin-low-stock') {
    const adminQty = getAdminStockBaseQty(p);
    const adminLabel = p.unitMode === 'weight' ? `${(adminQty/1000).toFixed(3)} kg` : `${adminQty} pcs`;
    stockBadge = `<span class="stock-tag stock-low">Admin Low Stock Alert: ${adminLabel}</span>`;
  } else if (isStrictAdminPanel() && state.productFilter === 'admin-out-of-stock') {
    stockBadge = '<span class="stock-tag stock-out">Admin Out of Stock</span>';
  }
  const firstBatch = p.purchaseEntries?.[0];
  const slabsPreview = (p.purchaseEntries || []).map((entry, entryIdx) => {
    const visible = (entry.slabs || []).filter(s => s.customerVisible !== false);
    return visible.map((s, i, arr) => entry.unitMode === 'weight'
      ? `<div>${s.min}${s.minUnit || 'g'} to ${s.max}${s.maxUnit || 'g'}${i === arr.length - 1 && entry.showLastSlabPlus ? '+' : ''} → <strong>₹${s.ratePerKg}/kg</strong></div>`
      : `<div>${entry.showLastSlabPlus && i === arr.length - 1 ? `${s.min} pcs to ${s.max} pcs+` : `${s.min} to ${s.max} pcs`} → <strong>₹${s.rate}/pc</strong></div>`
    ).join('');
  }).join('');
  const defaultAddQty = p.unitMode === 'weight' ? 100 : 1;
  const whList = getProductWarehouseList(p);
  const whBadgesHtml = whList.length
    ? `<div class="wh-badges-wrap">${whList.map((w) => `<span class="pill" style="margin:0;">WH: ${w.name}</span>`).join('')}</div>`
    : `<div class="wh-badges-wrap"><span class="pill" style="margin:0;">WH: Unassigned</span></div>`;
  const metaHeaderHtml = hideCustomerMeta ? '' : `<div class="section-head" style="margin-bottom:4px"><small>${p.code} • ${p.category}</small>${stockBadge}</div>`;
  const whSectionHtml = hideCustomerMeta ? '' : whBadgesHtml;
  return `
    <div class="prod-card">
      <div class="prod-clickable-area" onclick="openProductFullScreen('${p.id}')">
        ${(() => {
          const imgs = Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);
          const sticker = String(p.sticker || '').trim();
          const stClass = sticker.toLowerCase() === 'non-veg' ? 'non-veg' : (sticker.toLowerCase() === 'egg' ? 'egg' : '');
          const stickerHtml = sticker ? `<span class="prod-sticker-badge ${stClass}">${sticker}</span>` : '';
          if (!imgs.length) return `<div class="prod-photo-scroll-wrap">${renderProductPhotoBox(p)}${stickerHtml}</div>`;
          return `<div class="prod-photo-scroll-wrap"><div class="prod-photo-scroll-track">${imgs.map((src) => `<img src="${src}" class="prod-photo-scroll-item" alt="${p.name}" />`).join('')}</div>${stickerHtml}</div>`;
        })()}
        ${metaHeaderHtml}
        <h4>${p.name}</h4>
        ${p.size ? `<div class="prod-size-tag">Size: ${p.size}</div>` : ''}
        ${whSectionHtml}
        ${(() => {
          const lbl = p.priceLabel === 'Price' ? 'Price' : 'MRP';
          const cls = p.priceCrossed ? 'prod-price-crossed' : '';
          const visiblePriceEntries = (p.purchaseEntries || []).filter(e => e.showPriceToCustomer !== false);
          if (p.unitMode === 'piece') return visiblePriceEntries.length ? `<div class="price"><span class="${cls}">${visiblePriceEntries.map(e=>`${lbl}: ₹${e.mrp ?? p.mrp ?? 0}`).join(' • ')}</span></div>` : '';
          return visiblePriceEntries.length ? `<div class="price"><span class="${cls}">${visiblePriceEntries.map(e=>`${lbl}: ₹${e.mrp ?? p.mrp ?? 0}/kg`).join(' • ')}</span></div>` : '';
        })()}
        ${slabsPreview ? `<div class="slab-list mt-8">${slabsPreview}</div>` : ''}
      </div>
      ${renderCustomerCartControls(p, 'cat')}
    </div>
  `;
}

function selectCategoryStepFilter(stepKey) {
  state.selectedStepFilter = stepKey || 'ALL';
  if (state.selectedCategoryName) openCategoryProducts(state.selectedCategoryName, true);
}

function openCategoryProducts(catName, preserveStepFilter = false) {
  if (!preserveStepFilter && state.selectedCategoryName !== catName) state.selectedStepFilter = 'ALL';
  state.selectedCategoryName = catName;

  const section = document.getElementById('categoryProductsSection');
  const title = document.getElementById('selectedCategoryTitle');
  const subtitle = document.getElementById('selectedCategorySubtitle');
  const tabsBar = document.getElementById('categoryStepTabsBar');
  const tabsTrack = document.getElementById('categoryStepTabsTrack');
  const grid = document.getElementById('categoryProductsGrid');
  if (!section || !grid) return;

  document.getElementById('categoriesListCard')?.classList.add('hidden');
  document.getElementById('categoryStepsInnerSection')?.classList.add('hidden');
  section.classList.remove('hidden');
  title.textContent = `${catName} — Products`;
  window.scrollTo({ top: 0, behavior: 'instant' });

  const isAdmin = isStrictAdminPanel();
  const allAccessibleProducts = isAdmin ? (state.productData.globalAllProducts || state.productData.allProducts || []) : (state.productData.allProducts || []);
  const catObj = (state.categories || []).find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  const definedSteps = (catObj && Array.isArray(catObj.steps)) ? catObj.steps : [];

  if (tabsBar && tabsTrack) {
    if (definedSteps.length) {
      tabsBar.classList.remove('hidden');
      const chipsHtml = [
        `<button type="button" class="step-tab-chip ${state.selectedStepFilter === 'ALL' ? 'active' : ''}" onclick="selectCategoryStepFilter('ALL')">All</button>`
      ];
      definedSteps.forEach((step) => {
        const key = String(step.number || step.name || '').trim();
        const safeKey = key.replace(/'/g, "\\'");
        const badge = '';
        chipsHtml.push(`<button type="button" class="step-tab-chip ${state.selectedStepFilter === key ? 'active' : ''}" onclick="selectCategoryStepFilter('${safeKey}')">${step.image ? `<img src="${step.image}" alt="${step.name}" class="step-photo-thumb" />` : ''}${badge}<span>${step.name}</span></button>`);
      });
      tabsTrack.innerHTML = chipsHtml.join('');
    } else {
      tabsBar.classList.add('hidden');
      tabsTrack.innerHTML = '';
    }
  }

  const sectionsHtml = [];
  const usedIds = new Set();
  let totalVisibleCount = 0;

  definedSteps.forEach((step) => {
    const stepNum = String(step.number || '').trim();
    const stepNameLower = String(step.name || '').trim().toLowerCase();
    const stepKey = String(step.number || step.name || '').trim();
    const stepProds = allAccessibleProducts.filter((p) => (stepNum && p.stepNumber === stepNum) || (stepNameLower && String(p.step || '').trim().toLowerCase() === stepNameLower));
    stepProds.forEach((p) => usedIds.add(p.id));
    if (state.selectedStepFilter !== 'ALL' && state.selectedStepFilter !== stepKey) return;
    totalVisibleCount += stepProds.length;
    sectionsHtml.push(`
      <div class="step-slider-section">
        <div class="step-slider-head">
          <h4>${step.name}</h4>
          <span class="pill" style="margin:0;">${stepProds.length} Product${stepProds.length === 1 ? '' : 's'}</span>
        </div>
        ${stepProds.length ? `<div class="step-slider-track">${stepProds.map(buildCategoryProductCardHtml).join('')}</div>` : `<p class="muted">Is step me abhi koi product nahi hai.</p>`}
      </div>
    `);
  });

  if (state.selectedStepFilter === 'ALL') {
    const directCatProds = allAccessibleProducts.filter((p) => !usedIds.has(p.id) && String(p.category || '').trim().toLowerCase() === String(catName).trim().toLowerCase());
    if (directCatProds.length) {
      totalVisibleCount += directCatProds.length;
      sectionsHtml.push(`
        <div class="step-slider-section">
          <div class="step-slider-head"><h4>${definedSteps.length ? 'Other Products' : 'All Products'}</h4></div>
          <div class="step-slider-track">${directCatProds.map(buildCategoryProductCardHtml).join('')}</div>
        </div>
      `);
    }
  }

  subtitle.textContent = `${totalVisibleCount} product(s) found under "${catName}"`;
  grid.innerHTML = sectionsHtml.length ? sectionsHtml.join('') : `<p class="muted">Is category ke andar abhi koi product nahi hai.</p>`;
  initCategorySliders();
}

function closeCategoryProductsView() {
  clearCategorySliders();
  state.selectedCategoryName = null;
  state.selectedStepFilter = 'ALL';
  document.getElementById('categoryProductsSection')?.classList.add('hidden');
  if (state.openedCategoryName) {
    openCategoryStepsView(state.openedCategoryName);
  } else {
    document.getElementById('categoriesListCard')?.classList.remove('hidden');
    renderCategoriesPage();
  }
}

async function addToCartFromCategory(productId, prefix = 'cat') {
  const isCust = (state.viewingPanel || state.user?.role) === 'customer';
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  const prod = all.find((x) => x.id === productId);
  let qty = 1;
  if (isCust && prod?.unitMode === 'weight') {
    const kg = Number(document.getElementById(`${prefix}Kg_${productId}`)?.value || 0);
    const g = Number(document.getElementById(`${prefix}G_${productId}`)?.value || 0);
    qty = Math.round(kg * 1000 + g);
    const limits = getProductQuantityLimits(prod);
    if (qty < limits.min) return showToast(`Minimum quantity is ${limits.min}g`, true);
    if (qty > limits.max) return showToast(`Maximum quantity is ${limits.max}g`, true);
  } else if (isCust && prod?.unitMode === 'piece') {
    qty = Math.max(0, Number(document.getElementById(`${prefix}PieceVal_${productId}`)?.textContent || 0));
    const limits = getProductQuantityLimits(prod);
    if (qty < limits.min) return showToast(`Minimum quantity is ${limits.min} piece`, true);
    if (qty > limits.max) return showToast(`Maximum quantity is ${limits.max} piece`, true);
  } else {
    qty = Math.max(1, Number(document.getElementById(`${prefix}BuyQty_${productId}`)?.value || 1));
  }
  try {
    await api('/api/cart/add', { method: 'POST', body: JSON.stringify({ productId, qty, setQty: isCust }) });
    showToast('Added to cart');
    await loadCart();
  } catch (err) { showToast(err.message, true); }
}

window.addEventListener('popstate', (e) => {
  if (state.user) navigateTo(e.state?.pageId || 'home', false, true);
});

function renderPrimaryNav() {
  const nav = document.getElementById('primaryNavBar');
  if (!nav) return;
  const items = [{ id: 'home', navLabel: 'Dashboard' }, ...getRoleMenuConfig()];
  nav.innerHTML = items.map((item) => `<button type="button" class="nav-tab ${state.activePage === item.id ? 'active' : ''}" onclick="navigateTo('${item.id}')">${item.navLabel}</button>`).join('');
}

function renderDashboardMenuCards() {
  const grid = document.getElementById('dashboardActionCards');
  if (!grid) return;
  grid.innerHTML = getRoleMenuConfig().map((c) => `
    <div class="menu-card" onclick="navigateTo('${c.id}')">
      <div><h3>${c.cardTitle}</h3><p class="mt-8">${c.cardDesc}</p></div>
      <span class="go-link">Open Page →</span>
    </div>
  `).join('');
}

function switchAuthTab(tab) {
  ['signin', 'signup', 'forgot'].forEach((t) => {
    document.getElementById('tab' + t[0].toUpperCase() + t.slice(1)).classList.toggle('active', t === tab);
    document.getElementById(t + 'Form').classList.toggle('hidden', t !== tab);
  });
}

async function loadMeta() {
  const data = await api('/api/meta');
  state.panels = data.panels;
  state.homeDeliveryCharge = Math.max(0, Number(data.homeDeliveryCharge || 0));
  const adminChargeInput = document.getElementById('adminHomeDeliveryCharge');
  if (adminChargeInput) adminChargeInput.value = state.homeDeliveryCharge;
  const customerChargeLabel = document.getElementById('customerHomeDeliveryChargeLabel');
  if (customerChargeLabel) customerChargeLabel.textContent = `₹${state.homeDeliveryCharge}`;
  state.headings = data.headings || [];
  state.headCategories = data.headCategories || [];
  state.categories = data.categories || [];
  state.globalStepsPool = data.globalStepsPool || [];
  state.warehouses = data.warehouses || [];
  if (!state.selectedAddWarehouseIds.length && state.warehouses[0]) {
    state.selectedAddWarehouseIds = [state.warehouses[0].id];
  }
  state.deliveryPartners = data.deliveryPartners || [];
  state.warehouseDeliveryBoys = data.warehouseDeliveryBoys || [];
  populateIdSuggestions();

  document.getElementById('signupRole').innerHTML = state.panels.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
  const demoAccounts = [
    { label: '1. Admin (All Panels)', id: 'admin01' }, { label: '2. Admin Manager', id: 'adminmgr01' },
    { label: '3. Admin Staff', id: 'adminstaff01' }, { label: '4. Delivery Boys Admin', id: 'deladmin01' },
    { label: '5. Warehouse Admin', id: 'whadmin01' }, { label: '6. Warehouse Manager', id: 'whmgr01' },
    { label: '7. Warehouse Staff', id: 'whstaff01' }, { label: '8. WH Delivery Boy', id: 'whboy01' },
    { label: '9. Delivery Partner', id: 'dp01' }, { label: '10. Partner Manager', id: 'dpmgr01' },
    { label: '11. Partner Staff', id: 'dpstaff01' }, { label: '12. Partner Delivery Boy', id: 'dpboy01' },
    { label: '13. Customer', id: 'cust01' }
  ];
  document.getElementById('quickDemoButtons').innerHTML = demoAccounts.map((acc) => `<button type="button" class="chip" onclick="quickLogin('${acc.id}')">${acc.label}</button>`).join('');
  resetPurchaseEntries();
}

function resetPurchaseEntries() { state.purchaseEntries = [createDefaultEntry('piece')]; renderPurchaseEntries(); }
function addPurchaseEntryBlock() { state.purchaseEntries.push(createDefaultEntry('piece')); renderPurchaseEntries(); }
function removePurchaseEntryBlock(idx) {
  if (state.purchaseEntries.length <= 1) return showToast('At least 1 purchase price entry is required.', true);
  state.purchaseEntries.splice(idx, 1); renderPurchaseEntries();
}
function setEntryUnitMode(idx, mode) {
  const entry = state.purchaseEntries[idx];
  if (!entry || entry.unitMode === mode) return;
  entry.unitMode = mode;
  if (mode === 'weight') {
    delete entry.mrp; entry.stockUnit = 'g'; entry.lowStockAlertUnit = 'g'; entry.minQtyUnit = 'g'; entry.maxQtyUnit = 'g';
    entry.slabs = [{ min: 50, minUnit: 'g', max: 100, maxUnit: 'g', ratePerKg: 200 }];
  } else {
    entry.mrp = ''; entry.stockUnit = 'piece'; entry.lowStockAlertUnit = 'piece'; entry.minQtyUnit = 'piece'; entry.maxQtyUnit = 'piece';
    entry.slabs = [{ min: 1, max: 3, rate: 10, customerVisible: true }];
  }
  renderPurchaseEntries();
}
function updateEntryField(idx, field, val) {
  const entry = state.purchaseEntries[idx];
  if (entry) { entry[field] = val; if (field === 'stock' || field === 'stockUnit') updateTotalStockDisplay(); }
}
function addSlabRow(entryIdx) {
  const entry = state.purchaseEntries[entryIdx];
  if (entry) {
    entry.slabs.push(entry.unitMode === 'weight' ? { min: '', minUnit: 'g', max: '', maxUnit: 'g', ratePerKg: '', customerVisible: true } : { min: '', max: '', rate: '', customerVisible: true });
    renderPurchaseEntries();
  }
}
function removeSlabRow(entryIdx, slabIdx) {
  const entry = state.purchaseEntries[entryIdx];
  if (entry && entry.slabs.length > 1) { entry.slabs.splice(slabIdx, 1); renderPurchaseEntries(); }
}
function updateSlabField(entryIdx, slabIdx, key, val) {
  const slab = state.purchaseEntries[entryIdx]?.slabs[slabIdx];
  if (slab) slab[key] = val;
}
function updateTotalStockDisplay() {
  const totalGrams = state.purchaseEntries.reduce((sum, e) => sum + (e.unitMode === 'weight' ? (e.stockUnit === 'kg' ? Number(e.stock || 0) * 1000 : Number(e.stock || 0)) : 0), 0);
  const totalPieces = state.purchaseEntries.reduce((sum, e) => sum + (e.unitMode === 'piece' ? Number(e.stock || 0) : 0), 0);
  const el = document.getElementById('computedTotalStockDisplay');
  const isWeightProduct = state.purchaseEntries[0]?.unitMode === 'weight';
  if (el) el.textContent = isWeightProduct ? `${(totalGrams / 1000).toFixed(3)} kg` : `${totalPieces} pcs`;
}
function renderPurchaseEntries() {
  const container = document.getElementById('purchaseEntriesContainer');
  if (!container) return;
  container.innerHTML = state.purchaseEntries.map((entry, idx) => {
    const isWeight = entry.unitMode === 'weight';
    const slabsHtml = entry.slabs.map((s, sIdx) => isWeight ? `
      <div class="slab-row">
        <label class="slab-label-nowrap">From Weight<div class="unit-input-group"><input type="number" step="any" min="0" value="${s.min}" oninput="updateSlabField(${idx}, ${sIdx}, 'min', this.value)" /><select onchange="updateSlabField(${idx}, ${sIdx}, 'minUnit', this.value)"><option value="g" ${s.minUnit === 'g' ? 'selected' : ''}>g</option><option value="kg" ${s.minUnit === 'kg' ? 'selected' : ''}>kg</option></select></div></label>
        <label class="slab-label-nowrap">To Weight<div class="unit-input-group"><input type="number" step="any" min="0" value="${s.max}" oninput="updateSlabField(${idx}, ${sIdx}, 'max', this.value)" /><select onchange="updateSlabField(${idx}, ${sIdx}, 'maxUnit', this.value)"><option value="g" ${s.maxUnit === 'g' ? 'selected' : ''}>g</option><option value="kg" ${s.maxUnit === 'kg' ? 'selected' : ''}>kg</option></select></div></label>
        <label class="slab-label-nowrap">Price per Kg (₹/kg)<input type="number" step="any" min="0" class="slab-price-input" value="${s.ratePerKg}" oninput="updateSlabField(${idx}, ${sIdx}, 'ratePerKg', this.value)" /></label><label class="slab-customer-toggle"><input type="checkbox" ${s.customerVisible !== false ? 'checked' : ''} onchange="updateSlabField(${idx}, ${sIdx}, 'customerVisible', this.checked)" /> Show to Customer</label>
        <button type="button" class="btn small danger" onclick="removeSlabRow(${idx}, ${sIdx})">✕</button>
      </div>` : `
      <div class="slab-row">
        <label>From Piece<input type="number" min="1" value="${s.min}" oninput="updateSlabField(${idx}, ${sIdx}, 'min', this.value)" /></label>
        <label>To Piece<input type="number" min="1" value="${s.max}" oninput="updateSlabField(${idx}, ${sIdx}, 'max', this.value)" /></label>
        <label>Price per Piece (₹)<input type="number" step="any" min="0" class="slab-price-input" value="${s.rate}" oninput="updateSlabField(${idx}, ${sIdx}, 'rate', this.value)" /></label><label class="slab-customer-toggle"><input type="checkbox" ${s.customerVisible !== false ? 'checked' : ''} onchange="updateSlabField(${idx}, ${sIdx}, 'customerVisible', this.checked)" /> Show to Customer</label>
        <button type="button" class="btn small danger" onclick="removeSlabRow(${idx}, ${sIdx})">✕</button>
      </div>`).join('');
    const topFieldsHtml = isWeight ? `
      <div class="row-3">
        <label>Purchase Price (₹)<input type="number" step="any" min="0" value="${entry.purchasePrice}" required oninput="updateEntryField(${idx}, 'purchasePrice', this.value)" /></label>
        <label>${(entry.priceLabel || document.getElementById('prodPriceLabel')?.value || 'MRP') === 'Price' ? 'Price (₹)' : 'MRP (₹)'}<input type="number" step="any" min="0" value="${entry.mrp ?? ''}" required oninput="updateEntryField(${idx}, 'mrp', this.value)" /></label>
        <label>Stock<div class="stock-unit-group"><input type="number" step="any" min="0" value="${entry.stock}" required oninput="updateEntryField(${idx}, 'stock', this.value)" /><select onchange="updateEntryField(${idx}, 'stockUnit', this.value)"><option value="g" ${entry.stockUnit === 'g' ? 'selected' : ''}>Gram</option><option value="kg" ${entry.stockUnit === 'kg' ? 'selected' : ''}>Kg</option></select></div></label>
        <label>Low Stock Alert<div class="stock-unit-group"><input type="number" step="any" min="0" value="${entry.lowStockAlertQty}" required oninput="updateEntryField(${idx}, 'lowStockAlertQty', this.value)" /><select onchange="updateEntryField(${idx}, 'lowStockAlertUnit', this.value)"><option value="g" ${entry.lowStockAlertUnit === 'g' ? 'selected' : ''}>Gram</option><option value="kg" ${entry.lowStockAlertUnit === 'kg' ? 'selected' : ''}>Kg</option></select></div></label>
      </div>` : `
      <div class="row-4">
        <label>Purchase Price (₹)<input type="number" step="any" min="0" value="${entry.purchasePrice}" required oninput="updateEntryField(${idx}, 'purchasePrice', this.value)" /></label>
        <label>MRP (₹)<input type="number" step="any" min="0" value="${entry.mrp ?? ''}" required oninput="updateEntryField(${idx}, 'mrp', this.value)" /></label>
        <label>Stock (pcs)<input type="number" step="any" min="0" value="${entry.stock}" required oninput="updateEntryField(${idx}, 'stock', this.value)" /></label>
        <label>Low Stock Alert<input type="number" step="any" min="0" value="${entry.lowStockAlertQty}" required oninput="updateEntryField(${idx}, 'lowStockAlertQty', this.value)" /></label>
      </div>`;
    return `
      <div class="entry-card">
        <div class="entry-head"><strong>Purchase Price Entry #${idx + 1}</strong><button type="button" class="btn small danger" onclick="removePurchaseEntryBlock(${idx})">Remove</button></div><label class="slab-customer-toggle"><input type="checkbox" ${entry.showPriceToCustomer !== false ? 'checked' : ''} onchange="updateEntryField(${idx}, 'showPriceToCustomer', this.checked)" /> Show Price / MRP to Customer</label>
        ${topFieldsHtml}
        <div class="row-2 product-quantity-limits">
          <label>Minimum Quantity<div class="stock-unit-group"><input type="number" min="0" step="any" value="${entry.minQty ?? 1}" oninput="updateEntryField(${idx}, 'minQty', this.value)" />${isWeight ? `<select onchange="updateEntryField(${idx}, 'minQtyUnit', this.value)"><option value="g" ${(entry.minQtyUnit || 'g') === 'g' ? 'selected' : ''}>Gram</option><option value="kg" ${entry.minQtyUnit === 'kg' ? 'selected' : ''}>Kg</option></select>` : '<span>Piece</span>'}</div></label>
          <label>Maximum Quantity<div class="stock-unit-group"><input type="number" min="0" step="any" placeholder="No limit" value="${entry.maxQty ?? ''}" oninput="updateEntryField(${idx}, 'maxQty', this.value)" />${isWeight ? `<select onchange="updateEntryField(${idx}, 'maxQtyUnit', this.value)"><option value="g" ${(entry.maxQtyUnit || 'g') === 'g' ? 'selected' : ''}>Gram</option><option value="kg" ${entry.maxQtyUnit === 'kg' ? 'selected' : ''}>Kg</option></select>` : '<span>Piece</span>'}</div></label>
        </div>
        <div class="mode-toggle">
          <button type="button" class="btn small ${!isWeight ? 'active' : ''}" onclick="setEntryUnitMode(${idx}, 'piece')">Piece Slabs</button>
          <button type="button" class="btn small ${isWeight ? 'active' : ''}" onclick="setEntryUnitMode(${idx}, 'weight')">Weight Slabs</button>
        </div>
        <div class="sub-box"><div class="section-head" style="margin-bottom:8px;"><strong>Slabs</strong><button type="button" class="btn small primary" onclick="addSlabRow(${idx})">+ Add More Slab</button></div>${slabsHtml}<label class="slab-plus-toggle"><input type="checkbox" ${entry.showLastSlabPlus ? 'checked' : ''} onchange="updateEntryField(${idx}, 'showLastSlabPlus', this.checked)" /> Show + after last slab quantity (ON/OFF)</label></div>
      </div>`;
  }).join('');
  updateTotalStockDisplay();
}

async function quickLogin(identifier) {
  document.getElementById('loginIdentifier').value = identifier;
  document.getElementById('loginPassword').value = 'Password@123';
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password: 'Password@123' }) });
    onAuthenticated(data.user);
  } catch (err) { showToast(err.message, true); }
}
async function handleSignin(e) {
  e.preventDefault();
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ identifier: document.getElementById('loginIdentifier').value.trim(), password: document.getElementById('loginPassword').value }) });
    onAuthenticated(data.user); showToast('Signed in successfully');
  } catch (err) { showToast(err.message, true); }
}
async function handleSignup(e) {
  e.preventDefault();
  try {
    const data = await api('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name: document.getElementById('signupName').value.trim(), userId: document.getElementById('signupUserId').value.trim(), email: document.getElementById('signupEmail').value.trim(), mobile: document.getElementById('signupMobile').value.trim(), password: document.getElementById('signupPassword').value, role: document.getElementById('signupRole').value }) });
    onAuthenticated(data.user); showToast('Account created & logged in');
  } catch (err) { showToast(err.message, true); }
}
async function handleForgotPassword(e) {
  e.preventDefault();
  try {
    const data = await api('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ identifier: document.getElementById('forgotIdentifier').value.trim(), newPassword: document.getElementById('forgotNewPassword').value }) });
    showToast(data.message); switchAuthTab('signin');
  } catch (err) { showToast(err.message, true); }
}

function onAuthenticated(user) {
  state.user = user; state.viewingPanel = user.role; state.navStack = ['home'];
  state.selectedCategoryName = null; state.openedCategoryName = null; state.openedHeadCategoryKey = null; state.activeSplitVarietyId = null; state.pausedSplitStepKeys = [];
  document.getElementById('authSection').classList.add('hidden');
  document.getElementById('workspaceSection').classList.remove('hidden');
  applyPanelTheme();
  renderSessionBar(); renderAdminPanelSwitcher(); refreshWorkspace(); navigateTo('home', true, true);
}
function logout() {
  clearSplitProductSliders();
  state.user = null; state.viewingPanel = null; state.navStack = ['home']; state.pausedSplitStepKeys = [];
  document.body.classList.remove('customer-theme');
  document.getElementById('workspaceSection').classList.add('hidden');
  document.getElementById('authSection').classList.remove('hidden');
  renderSessionBar();
}
function renderSessionBar() {
  const bar = document.getElementById('sessionBar');
  if (!state.user) return (bar.innerHTML = '<span>Not signed in</span>');
  const isAdmin = state.user.role === 'admin';
  bar.innerHTML = `<span><strong>${state.user.name}</strong>${isAdmin && state.user.userId ? ` (${state.user.userId})` : ''}</span><button class="btn small" onclick="logout()">Logout</button>`;
}
function renderAdminPanelSwitcher() {
  const switcher = document.getElementById('adminPanelSwitcher');
  if (state.user?.role !== 'admin') return switcher.classList.add('hidden');
  switcher.classList.remove('hidden');
  document.getElementById('allPanelButtons').innerHTML = state.panels.map((p, idx) => `<button class="chip ${state.viewingPanel === p.id ? 'active' : ''}" onclick="switchViewedPanel('${p.id}')">${idx + 1}. ${p.label}</button>`).join('');
}
function switchViewedPanel(panelId) {
  state.viewingPanel = panelId; state.navStack = ['home'];
  state.selectedCategoryName = null; state.openedCategoryName = null; state.openedHeadCategoryKey = null; state.activeSplitVarietyId = null; state.pausedSplitStepKeys = [];
  applyPanelTheme();
  renderAdminPanelSwitcher(); refreshWorkspace(); navigateTo('home', true, true);
}

async function refreshWorkspace() {
  applyPanelTheme();
  const panelObj = state.panels.find((p) => p.id === state.viewingPanel) || { label: state.viewingPanel, group: 'System' };
  document.getElementById('activeGroupTag').textContent = panelObj.group.toUpperCase();
  document.getElementById('activePanelTitle').textContent = panelObj.label;
  document.getElementById('activeUserMeta').textContent = `Logged in as ${state.user.name} [Role: ${state.user.role}] • Mobile: ${state.user.mobile}`;

  const isAdmin = isStrictAdminPanel();
  const isCustomerPanel = state.viewingPanel === 'customer';
  const isDpPanel = ['delivery_partner', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'].includes(state.viewingPanel);
  document.getElementById('adminAddCustomerBox').classList.toggle('hidden', isCustomerPanel);
  document.getElementById('adminAddWarehouseBox').classList.toggle('hidden', isCustomerPanel);
  document.getElementById('adminAddPartnerBox').classList.toggle('hidden', isCustomerPanel);
  const custPartnerWrap = document.getElementById('custPartnerIdWrap');
  const custWarehouseWrap = document.getElementById('custWarehouseIdWrap');
  const custPartnerInput = document.getElementById('custPartnerId');
  const custWarehouseInput = document.getElementById('custWarehouseId');
  if (custPartnerWrap) custPartnerWrap.classList.toggle('hidden', isDpPanel);
  if (custWarehouseWrap) custWarehouseWrap.classList.toggle('hidden', isDpPanel);
  if (custPartnerInput) custPartnerInput.required = !isDpPanel;
  if (custWarehouseInput) custWarehouseInput.required = !isDpPanel;
  document.getElementById('whAddDeliveryBoyBox').classList.toggle('hidden', !(isAdmin || ['warehouse_admin', 'warehouse_manager'].includes(state.viewingPanel)));

  await Promise.all([loadCategories(), loadProducts(), loadCart(), loadOrders(), loadReturnsAndRefunds(), loadWarehouseDeliveryBoys(), loadCustomers()]);
  renderPrimaryNav(); renderDashboardMenuCards(); populateIdSuggestions();
}

function setProductFilter(filter) {
  state.productFilter = filter;
  const buttons = { 'all':'btnFilterAll', 'low-stock':'btnFilterLow', 'out-of-stock':'btnFilterOut', 'admin-low-stock':'btnFilterAdminLow', 'admin-out-of-stock':'btnFilterAdminOut' };
  Object.entries(buttons).forEach(([key,id]) => document.getElementById(id)?.classList.toggle('active', filter === key));
  renderProducts();
}
function openFilteredProductsPage(filter) { navigateTo('products'); setProductFilter(filter); }
async function handlePublicWarehouseFilterChange() { state.publicWarehouseFilter = document.getElementById('publicProdWarehouseFilter')?.value || 'ALL'; await loadProducts(); }

async function loadProducts() {
  const isCustomerPanel = state.viewingPanel === 'customer';
  const isWarehousePanel = ['warehouse_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse'].includes(state.viewingPanel);
  let queryWh = '';
  if (isCustomerPanel) queryWh = `&warehouseId=${encodeURIComponent(state.user?.warehouseId || 'NONE')}`;
  else if (isWarehousePanel && state.user?.warehouseId && state.user.warehouseId !== 'ALL') queryWh = `&warehouseId=${encodeURIComponent(state.user.warehouseId)}`;
  else if (state.publicWarehouseFilter && state.publicWarehouseFilter !== 'ALL') queryWh = `&warehouseId=${encodeURIComponent(state.publicWarehouseFilter)}`;
  const data = await api(`/api/products?filter=all${queryWh}`);
  state.productData = data;
  renderStats(); renderProducts();
  if (isStrictAdminPanel()) renderAdminAllProductsTable();
  if (state.activePage === 'categories') renderCategoriesPage();
  renderTransfers(); renderPrimaryNav(); renderDashboardMenuCards();
}

async function loadStaffDirectory() {
  const wrap = document.getElementById('staffDirectoryList');
  if (!wrap) return;
  wrap.innerHTML = '<p class="muted">Loading staff...</p>';
  try {
    const data = await api('/api/staff/managed');
    const staff = data.staff || [];
    const roleLabels = { admin_manager: 'Admin Manager', admin_staff: 'Admin Staff', delivery_boys_admin: 'Admin Delivery Boy', warehouse_manager: 'Warehouse Manager', warehouse_staff: 'Warehouse Staff', delivery_boys_warehouse: 'Warehouse Delivery Boy', delivery_partner_manager: 'Delivery Partner Manager', delivery_partner_staff: 'Delivery Partner Staff', delivery_partner_boys: 'Delivery Partner Delivery Boy' };
    const functionLabels = { READY_ORDER: 'Ready order', TRANSFER_TO_DELIVERY_BOY: 'Transfer to delivery boy to delivery partner', MANAGEMENT: 'Management' };
    const isWarehouseAdmin = data.scope === 'warehouse';
    const row = (u) => {
      const assigned = Array.isArray(u.warehouseFunctions) ? u.warehouseFunctions : [];
      const functionEditor = isWarehouseAdmin ? `<div class="staff-function-options">${Object.entries(functionLabels).map(([key,label]) => `<label style="display:block;white-space:normal;margin:3px 0"><input type="checkbox" data-staff-function="${key}" data-staff-id="${u.id}" ${assigned.includes(key)?'checked':''}> ${label}</label>`).join('')}<button type="button" class="btn small mt-8" onclick="saveWarehouseStaffFunctions('${u.id}')">Save Roles</button></div>` : (assigned.map(x => functionLabels[x] || x).join(', ') || '-');
      return `<tr><td>${u.name || '-'}</td><td>${u.staffId || '-'}</td><td>${roleLabels[u.role] || u.role || '-'}</td><td>${u.userId || '-'}</td><td>${u.email || '-'}</td><td>${u.mobile || '-'}</td>${isWarehouseAdmin?`<td>${functionEditor}</td>`:''}</tr>`;
    };
    const table = (items) => items.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Staff ID</th><th>Account Role</th><th>USER ID</th><th>Email</th><th>Mobile</th>${isWarehouseAdmin?'<th>Assigned Work Roles</th>':''}</tr></thead><tbody>${items.map(row).join('')}</tbody></table></div>` : '<p class="muted">No staff created yet.</p>';
    const note = document.getElementById('staffDirectoryNote');
    if (data.scope === 'admin') {
      const groups = [
        { title: 'Admin Staff', items: staff.filter(x => x.orgType === 'admin') },
        ...((data.warehouses || []).map(w => ({ title: `Warehouse: ${w.firmName || w.name} (${w.id})`, items: staff.filter(x => x.orgType === 'warehouse' && String(x.orgId || x.warehouseId) === String(w.id)) }))),
        ...((data.deliveryPartners || []).map(d => ({ title: `Delivery Partner: ${d.firmName || d.name} (${d.id})`, items: staff.filter(x => x.orgType === 'delivery_partner' && String(x.orgId || x.partnerId) === String(d.id)) })))
      ];
      note.textContent = 'Admin view: staff are separated by Admin, Warehouse and Delivery Partner. Warehouse and Delivery Partner staff are not mixed.';
      wrap.innerHTML = groups.map(g => `<section class="card subcard mb-16"><h3>${g.title} (${g.items.length})</h3>${table(g.items)}</section>`).join('');
    } else {
      note.textContent = isWarehouseAdmin ? 'Staff work roles select karke Save Roles karein. Ek staff ko ek se zyada role diya ja sakta hai.' : 'Sirf aapke delivery partner ke under banaye gaye staff yahan dikhte hain.';
      wrap.innerHTML = `<section class="card subcard"><h3>${data.organizationName || (data.scope === 'warehouse' ? 'Your Warehouse' : 'Your Delivery Partner')} — Staff (${staff.length})</h3>${table(staff)}</section>`;
    }
  } catch (err) { wrap.innerHTML = `<p class="muted">${err.message}</p>`; }
}

async function saveWarehouseStaffFunctions(staffId) {
  const checks = [...document.querySelectorAll(`input[data-staff-id="${staffId}"][data-staff-function]:checked`)];
  const functions = checks.map(x => x.dataset.staffFunction);
  try {
    await api(`/api/staff/${encodeURIComponent(staffId)}/warehouse-functions`, { method: 'PUT', body: JSON.stringify({ functions }) });
    showToast('Staff work roles saved successfully.');
    loadStaffDirectory();
  } catch (err) { showToast(err.message, true); }
}

function renderCustomerProfile() {
  const wrap = document.getElementById('customerProfileDetails');
  if (!wrap) return;
  const u = state.user || {};
  const labels = { admin_manager: 'Admin Manager', admin_staff: 'Admin Staff', delivery_boys_admin: 'Admin Delivery Boy', warehouse_manager: 'Warehouse Manager', warehouse_staff: 'Warehouse Staff', delivery_boys_warehouse: 'Warehouse Delivery Boy', delivery_partner_manager: 'Delivery Partner Manager', delivery_partner_staff: 'Delivery Partner Staff', delivery_partner_boys: 'Delivery Partner Delivery Boy', warehouse_admin: 'Warehouse Admin', delivery_partner: 'Delivery Partner', admin: 'Admin', customer: 'Customer' };
  let parent = null, parentLabel = 'Working Under';
  if (u.orgType === 'warehouse' || (u.warehouseId && u.warehouseId !== 'ALL' && u.role.startsWith('warehouse_'))) {
    parent = (state.warehouses || []).find((x) => x.id === (u.orgId || u.warehouseId)); parentLabel = 'Warehouse Details';
  } else if (u.orgType === 'delivery_partner' || (u.partnerId && u.partnerId !== 'ALL' && u.role.startsWith('delivery_partner_'))) {
    parent = (state.deliveryPartners || []).find((x) => x.id === (u.orgId || u.partnerId)); parentLabel = 'Delivery Partner Details';
  } else if (u.parentId || ['admin_manager','admin_staff','delivery_boys_admin'].includes(u.role)) {
    parent = u.parentDetails || (state.adminCredentialsCache || []).find((x) => x.id === u.parentId) || { name: 'Super Admin', userId: 'admin01', email: 'admin@omnicart.local', mobile: '9000000001', address: '-', city: '-', state: '-', pincode: '-' };
    parentLabel = 'Admin Details';
  }
  const row = (label, value) => `<tr><th>${label}</th><td>${value || '-'}</td></tr>`;
  let html = '<table><tbody>';
  html += row('Name', u.name) + row('Role', labels[u.role] || u.role) + row('Staff ID No.', u.staffId || u.customerCode || u.id) + row('Email', u.email) + row('Mobile Number', u.mobile) + row('Alternative Mobile Number', u.alternateMobile) + row('Address', u.address) + row('Landmark', u.landmark) + row('City', u.city) + row('State', u.state) + row('Pin Code', u.pincode) + row('USER ID', u.userId);
  if (parent) {
    html += `<tr><th colspan="2" style="text-align:left;background:var(--soft-bg,#f3f5f8)">${parentLabel}</th></tr>`;
    html += row('Organization / Name', parent.firmName || parent.name) + row('Contact Person', parent.adminName || parent.name) + row('Organization ID', parent.id) + row('Email', parent.email) + row('Mobile Number', parent.mobile) + row('Address', parent.address) + row('Landmark', parent.landmark) + row('City', parent.city) + row('State', parent.state) + row('Pin Code', parent.pincode) + row('USER ID', parent.userId);
  }
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

function updateStaffOrgFields() {
  const role = document.getElementById('staffRole')?.value || '';
  document.getElementById('staffWarehouseWrap')?.classList.toggle('hidden', !(role.startsWith('warehouse_') || role === 'delivery_boys_warehouse'));
  document.getElementById('staffPartnerWrap')?.classList.toggle('hidden', !role.startsWith('delivery_partner_'));
}
async function handleAdminCreateStaff(e) {
  e.preventDefault();
  const role = document.getElementById('staffRole').value;
  const payload = {
    role, staffId: document.getElementById('staffId').value.trim(), name: document.getElementById('staffName').value.trim(),
    email: document.getElementById('staffEmail').value.trim(), mobile: document.getElementById('staffMobile').value.trim(),
    alternateMobile: document.getElementById('staffAltMobile').value.trim(), address: document.getElementById('staffAddress').value.trim(),
    landmark: document.getElementById('staffLandmark').value.trim(), city: document.getElementById('staffCity').value.trim(),
    state: document.getElementById('staffState').value.trim(), pincode: document.getElementById('staffPincode').value.trim(),
    warehouseId: document.getElementById('staffWarehouse').value, partnerId: document.getElementById('staffPartner').value,
    userId: document.getElementById('staffUserId').value.trim(), password: document.getElementById('staffPassword').value
  };
  try {
    const res = await api('/api/admin/staff', { method: 'POST', body: JSON.stringify(payload) });
    state.adminCredentialsCache = res.credentials || [...(state.adminCredentialsCache || []), res.user];
    document.getElementById('adminCreateStaffForm').reset(); updateStaffOrgFields(); renderAdminCredentialsTable();
    showToast('Staff account created successfully!');
  } catch (err) { showToast(err.message, true); }
}

function handleProductSearchInput(val) { state.productSearchQuery = String(val || '').trim().toLowerCase(); renderProducts(); }

function renderStats() {
  const panel = state.viewingPanel || state.user?.role;
  const c = state.productData.counts || {};
  const statsEl = document.getElementById('statsRow');
  if (panel === 'customer') return (statsEl.innerHTML = '');
  statsEl.innerHTML = `
    <div class="stat-box" onclick="navigateTo('categories')"><strong>${state.categories.length}</strong><span>Categories →</span></div>
    <div class="stat-box" onclick="openFilteredProductsPage('all')"><strong>${c.total ?? 0}</strong><span>All Products →</span></div>
    <div class="stat-box" onclick="openFilteredProductsPage('low-stock')"><strong>${c.lowStock ?? 0}</strong><span>Low Stock →</span></div>
    <div class="stat-box" onclick="openFilteredProductsPage('out-of-stock')"><strong>${c.outOfStock ?? 0}</strong><span>Out of Stock →</span></div>
  `;
}

function getAdminStockBaseQty(product) {
  return (product.purchaseEntries || []).reduce((sum, entry) => sum + Number(entry.stock || 0) * (entry.unitMode === 'weight' && entry.stockUnit === 'kg' ? 1000 : 1), 0);
}
function getAdminLowAlertBaseQty(product) {
  const qty = Number(product.adminLowStockAlertQty || 0);
  return product.unitMode === 'weight' && product.adminLowStockAlertUnit === 'kg' ? qty * 1000 : qty;
}
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  const panel = state.viewingPanel || state.user?.role;
  const isAdmin = isStrictAdminPanel();
  ['btnFilterAdminLow','btnFilterAdminOut'].forEach(id => document.getElementById(id)?.classList.toggle('hidden', !isAdmin));
  let list = state.productData.allProducts || [];
  if (isAdmin && ['admin-low-stock','admin-out-of-stock'].includes(state.productFilter)) list = state.productData.globalAllProducts || list;
  if (state.productFilter === 'low-stock') list = state.productData.lowStock || [];
  else if (state.productFilter === 'out-of-stock') list = state.productData.outOfStock || [];
  else if (state.productFilter === 'admin-low-stock' && isAdmin) list = list.filter(p => getAdminStockBaseQty(p) > 0 && getAdminStockBaseQty(p) <= getAdminLowAlertBaseQty(p));
  else if (state.productFilter === 'admin-out-of-stock' && isAdmin) list = list.filter(p => getAdminStockBaseQty(p) <= 0);
  else if (!['all','low-stock','out-of-stock'].includes(state.productFilter)) list = state.productData.allProducts || [];
  if (state.productSearchQuery) {
    const q = state.productSearchQuery;
    list = list.filter((p) => (p.name && p.name.toLowerCase().includes(q)) || (p.category && p.category.toLowerCase().includes(q)) || (p.code && p.code.toLowerCase().includes(q)));
  }
  const isCustPanel = panel === 'customer';
  grid.innerHTML = list.length ? list.map((p) => buildCategoryProductCardHtml(p, { hideCustomerMeta: isCustPanel })).join('') : '<p>No products found.</p>';
}

function renderAdminAllProductsTable() {
  const wrap = document.getElementById('adminAllProductsTableWrap');
  if (!wrap || !isStrictAdminPanel()) return;
  const filterWh = document.getElementById('adminProdWhFilter')?.value || 'ALL';
  const filterStock = document.getElementById('adminProdStockFilter')?.value || 'ALL';
  let list = state.productData.globalAllProducts || state.productData.allProducts || [];
  if (filterWh !== 'ALL') list = list.filter((p) => getProductWarehouseList(p).some((w) => w.id === filterWh));
  list = list.filter(p => filterStock === 'LOW' ? Number(p.totalStock||0) > 0 && Number(p.totalStock||0) <= Number(p.lowStockThreshold||0) : filterStock === 'OUT' ? Number(p.totalStock||0) <= 0 : filterStock === 'IN' ? Number(p.totalStock||0) > Number(p.lowStockThreshold||0) : true);
  wrap.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Warehouse-wise Stock</th><th>Admin Stock / Admin Low Stock Alert</th><th>Stock Status</th><th>Low / Min / Max Qty</th><th>Actions</th></tr></thead><tbody>${list.map((p) => {
    const whList = getProductWarehouseList(p);
    const whHtml = whList.length ? whList.map((w) => {
      const stock = (p.warehouseStocks || []).find(x => x.warehouseId === w.id);
      const qty = Number(stock?.qty || 0);
      const qtyLabel = p.unitMode === 'weight' ? `${(qty / 1000).toFixed(3)} kg` : `${qty} pcs`;
      return `<div style="margin:3px 0"><span class="pill">${w.name}: ${qtyLabel}</span></div>`;
    }).join('') : '-';
    const stock = Number(p.totalStock || 0);
    const stockLabel = p.unitMode === 'weight' ? `${(stock / 1000).toFixed(3)} kg` : `${stock} pcs`;
    const unit = p.unitMode === 'weight' ? 'g' : 'pcs';
    const status = stock <= 0 ? '<span class="stock-tag stock-out">Out of Stock</span>' : stock <= Number(p.lowStockThreshold||0) ? '<span class="stock-tag stock-low">Low Stock</span>' : '<span class="stock-tag stock-ok">In Stock</span>';
    const entries = p.purchaseEntries || [];
    const low = entries.length ? entries.map(e => `${e.lowStockAlertQty ?? p.lowStockThreshold ?? 0} ${e.lowStockAlertUnit || unit}`).join('<br>') : `${p.lowStockThreshold ?? 0} ${unit}`;
    const min = entries.length ? entries.map(e => `${e.minQty ?? 1} ${e.minQtyUnit || (e.unitMode==='weight'?'g':'pcs')}`).join('<br>') : '-';
    const max = entries.length ? entries.map(e => e.maxQty === '' || e.maxQty == null ? 'No limit' : `${e.maxQty} ${e.maxQtyUnit || (e.unitMode==='weight'?'g':'pcs')}`).join('<br>') : '-';
    return `<tr><td>${p.id}</td><td><strong>${p.name}</strong></td><td>${whHtml}</td><td><b>${stockLabel}</b><br><small>Admin Low Stock Alert: ${Number(p.adminLowStockAlertQty || 0) * (p.unitMode==='weight' && p.adminLowStockAlertUnit==='g' ? 0.001 : 1)} ${p.unitMode==='weight' ? (p.adminLowStockAlertUnit==='g' ? 'kg' : 'kg') : 'pcs'}</small></td><td>${status}</td><td><small>Low: ${low}<br>Min: ${min}<br>Max: ${max}</small></td><td><button class="btn small primary" onclick="openAdminEditProduct('${p.id}')">Edit</button> <button class="btn small warn" onclick="openAdminAddStock('${p.id}')">+ Stock</button> <button class="btn small danger" onclick="handleAdminDeleteProduct('${p.id}')">Delete</button></td></tr>`;
  }).join('')}</tbody></table>`;
}

function openAdminEditProduct(prodId) {
  const prod = (state.productData.globalAllProducts || []).find((p) => p.id === prodId);
  if (!prod) return;
  state.editingAdminProduct = prod;
  state.editAdminPurchaseEntries = JSON.parse(JSON.stringify(prod.purchaseEntries || []));
  if (!state.editAdminPurchaseEntries.length) state.editAdminPurchaseEntries = [createDefaultEntry(prod.unitMode || 'piece')];
  state.editAdminPurchaseEntries.forEach((e, i) => { if (!e.id) e.id = `PE-${prod.id}-${i+1}`; if (e.minQty === undefined) e.minQty = 1; if (e.maxQty === undefined) e.maxQty = ''; if (e.lowStockAlertQty === undefined) e.lowStockAlertQty = prod.lowStockThreshold || 10; if (e.showPriceToCustomer === undefined) e.showPriceToCustomer = true; });
  document.getElementById('adminEditProductBox').classList.remove('hidden');
  document.getElementById('editProdIdLabel').textContent = prod.name;
  document.getElementById('editProdOriginalId').value = prod.id;
  document.getElementById('editProdName').value = prod.name;
  document.getElementById('editProdCode').value = prod.code;
  document.getElementById('editProdCategory').value = prod.category;
  populateProductVarietySelect('editProdCategory', 'editProdVariety', 'editProdStep', prod.varietyId || '', prod.step || '');
  state.selectedEditWarehouseIds = getProductWarehouseList(prod).map((w) => w.id);
  const sInp = document.getElementById('editProdWhSearchInput');
  if (sInp) sInp.value = '';
  renderWarehouseMultiPicker('edit');
  document.getElementById('editProdPurchasePrice').value = prod.purchaseEntries?.[0]?.purchasePrice ?? 0;
  document.getElementById('editProdMrp').value = prod.mrp ?? 0;
  document.getElementById('editProdLowAlert').value = prod.lowStockThreshold ?? 10;
  if (document.getElementById('editProdSize')) document.getElementById('editProdSize').value = prod.size || '';
  if (document.getElementById('editProdSticker')) document.getElementById('editProdSticker').value = prod.sticker || '';
  if (document.getElementById('editProdPriceLabel')) document.getElementById('editProdPriceLabel').value = prod.priceLabel === 'Price' ? 'Price' : 'MRP';
  if (document.getElementById('editProdPriceCrossed')) document.getElementById('editProdPriceCrossed').checked = Boolean(prod.priceCrossed);
  if (document.getElementById('editProdReplacementTime')) document.getElementById('editProdReplacementTime').value = prod.replacementTime || '';
  const imgs = Array.isArray(prod.images) && prod.images.length ? prod.images.slice() : (prod.image ? [prod.image] : []);
  state.pendingEditProductPhotos = imgs;
  state.pendingEditProductPhoto = imgs[0] || '';
  renderProductPhotoGallery('edit');
  renderAdminEditStockDetails();
}
function adminEntryBaseQty(entry) {
  const n = Number(entry?.stock || 0);
  return entry?.unitMode === 'weight' && entry?.stockUnit === 'kg' ? n * 1000 : n;
}
function adminQtyLabel(n, isWeight) {
  return isWeight ? `${(Number(n || 0) / 1000).toFixed(3)} kg` : `${Number(n || 0)} pcs`;
}
function addAdminPurchaseEntry() {
  const mode = state.editAdminPurchaseEntries?.[0]?.unitMode || state.editingAdminProduct?.unitMode || 'piece';
  const entry = createDefaultEntry(mode);
  entry.purchasePrice = 0; entry.stock = 0;
  if (mode === 'piece') entry.mrp = Number(state.editingAdminProduct?.mrp || 0);
  entry.id = `PE-${Date.now()}-${Math.floor(Math.random()*1000)}`;
  state.editAdminPurchaseEntries.push(entry);
  renderAdminEditStockDetails();
}
function updateAdminPurchaseEntryField(idx, key, value) {
  const entry = state.editAdminPurchaseEntries?.[idx]; if (!entry) return;
  entry[key] = value;
  const total = (state.editAdminPurchaseEntries || []).reduce((sum, e) => sum + adminEntryBaseQty(e), 0);
  const totalEl = document.getElementById('adminEditPurchaseTotal');
  if (totalEl) totalEl.textContent = adminQtyLabel(total, (state.editAdminPurchaseEntries?.[0]?.unitMode || 'piece') === 'weight');
  const adminTotalEl = document.getElementById('adminEditAdminAvailable');
  if (adminTotalEl) adminTotalEl.textContent = adminQtyLabel(total, (state.editAdminPurchaseEntries?.[0]?.unitMode || 'piece') === 'weight');
}
function renderAdminEditStockDetails() {
  const box = document.getElementById('editProductStockDetails');
  const prod = state.editingAdminProduct;
  if (!box || !prod) return;
  const entries = state.editAdminPurchaseEntries || [];
  const isWeight = (entries[0]?.unitMode || prod.unitMode) === 'weight';
  const adminBase = entries.reduce((sum, e) => sum + adminEntryBaseQty(e), 0);
  const unitTxt = isWeight ? 'g / kg' : 'pcs';
  const purchaseEntriesHtml = entries.map((e, idx) => {
    const ew = e.unitMode === 'weight';
    const stockDisplay = ew ? `<div class="stock-unit-group"><input type="number" min="0" step="any" value="${e.stock ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'stock',this.value)"/><select onchange="updateAdminPurchaseEntryField(${idx},'stockUnit',this.value)"><option value="g" ${(e.stockUnit || 'g')==='g'?'selected':''}>Gram</option><option value="kg" ${e.stockUnit==='kg'?'selected':''}>Kg</option></select></div>` : `<input type="number" min="0" step="any" value="${e.stock ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'stock',this.value)"/>`;
    const lowDisplay = ew ? `<div class="stock-unit-group"><input type="number" min="0" step="any" value="${e.lowStockAlertQty ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'lowStockAlertQty',this.value)"/><select onchange="updateAdminPurchaseEntryField(${idx},'lowStockAlertUnit',this.value)"><option value="g" ${(e.lowStockAlertUnit || 'g')==='g'?'selected':''}>Gram</option><option value="kg" ${e.lowStockAlertUnit==='kg'?'selected':''}>Kg</option></select></div>` : `<input type="number" min="0" step="any" value="${e.lowStockAlertQty ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'lowStockAlertQty',this.value)"/>`;
    const minDisplay = `<div class="stock-unit-group"><input type="number" min="0" step="any" value="${e.minQty ?? 1}" oninput="updateAdminPurchaseEntryField(${idx},'minQty',this.value)"/>${ew ? `<select onchange="updateAdminPurchaseEntryField(${idx},'minQtyUnit',this.value)"><option value="g" ${(e.minQtyUnit||'g')==='g'?'selected':''}>Gram</option><option value="kg" ${e.minQtyUnit==='kg'?'selected':''}>Kg</option></select>` : '<span>Piece</span>'}</div>`;
    const maxDisplay = `<div class="stock-unit-group"><input type="number" min="0" step="any" placeholder="No limit" value="${e.maxQty ?? ''}" oninput="updateAdminPurchaseEntryField(${idx},'maxQty',this.value)"/>${ew ? `<select onchange="updateAdminPurchaseEntryField(${idx},'maxQtyUnit',this.value)"><option value="g" ${(e.maxQtyUnit||'g')==='g'?'selected':''}>Gram</option><option value="kg" ${e.maxQtyUnit==='kg'?'selected':''}>Kg</option></select>` : '<span>Piece</span>'}</div>`;
    const slabs = (e.slabs || []).map((sl, si) => `<tr><td><input style="width:65px" type="number" step="any" value="${sl.min ?? ''}" onchange="updateAdminEditSlab(${idx},${si},'min',this.value)"/>${ew ? `<select onchange="updateAdminEditSlab(${idx},${si},'minUnit',this.value)"><option value="g" ${(sl.minUnit||'g')==='g'?'selected':''}>g</option><option value="kg" ${sl.minUnit==='kg'?'selected':''}>kg</option></select>` : 'pcs'}</td><td><input style="width:65px" type="number" step="any" value="${sl.max ?? ''}" onchange="updateAdminEditSlab(${idx},${si},'max',this.value)"/>${ew ? `<select onchange="updateAdminEditSlab(${idx},${si},'maxUnit',this.value)"><option value="g" ${(sl.maxUnit||'g')==='g'?'selected':''}>g</option><option value="kg" ${sl.maxUnit==='kg'?'selected':''}>kg</option></select>` : 'pcs'}</td><td>₹<input style="width:85px" type="number" step="any" value="${sl.ratePerKg ?? sl.rate ?? ''}" onchange="updateAdminEditSlab(${idx},${si},'${ew?'ratePerKg':'rate'}',this.value)"/>${ew?'/kg':'/pc'}</td><td><input type="checkbox" ${sl.customerVisible !== false ? 'checked' : ''} onchange="updateAdminEditSlab(${idx},${si},'customerVisible',this.checked)"/></td><td><button type="button" class="btn small danger" onclick="removeAdminEditSlab(${idx},${si})">Remove</button></td></tr>`).join('');
    return `<div class="entry-card" style="margin:10px 0"><div class="entry-head"><strong>Purchase Entry #${idx+1}</strong><button type="button" class="btn small danger" onclick="removeAdminPurchaseEntry(${idx})">Remove Entry</button></div><label class="slab-customer-toggle"><input type="checkbox" ${e.showPriceToCustomer !== false ? 'checked' : ''} onchange="updateAdminPurchaseEntryField(${idx},'showPriceToCustomer',this.checked)"/> Show Price / MRP to Customer</label><div class="row-3"><label>Purchase Price (₹)<input type="number" min="0" step="any" value="${e.purchasePrice ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'purchasePrice',this.value)"/></label><label>${(e.priceLabel || prod.priceLabel) === 'Price' ? 'Price (₹)' : 'MRP (₹)'}<input type="number" min="0" step="any" value="${e.mrp ?? e.price ?? prod.mrp ?? 0}" oninput="updateAdminPurchaseEntryField(${idx},'mrp',this.value)"/></label><label>Stock (${unitTxt})${stockDisplay}</label><label>Low Stock Alert${lowDisplay}</label><label>Minimum Quantity${minDisplay}</label><label>Maximum Quantity${maxDisplay}</label></div><h4>Sale Slabs</h4>${slabs.length ? `<table><thead><tr><th>Min</th><th>Max</th><th>Sale Rate</th><th>Show to Customer</th><th></th></tr></thead><tbody>${slabs}</tbody></table>` : '<p>No sale slabs added.</p>'}<button type="button" class="btn small" onclick="addAdminEditSlab(${idx})">+ Add Slab</button><label class="slab-plus-toggle"><input type="checkbox" ${e.showLastSlabPlus ? 'checked' : ''} onchange="updateAdminPurchaseEntryField(${idx},'showLastSlabPlus',this.checked)"/> Show + after last slab quantity</label></div></div>`;
  }).join('');
  const warehouseRows = (prod.warehouseStocks || []).map(w => {
    const batches = Array.isArray(w.purchaseEntries) ? w.purchaseEntries : [];
    const batchRows = batches.map(b => {
      const label = b.purchaseEntryName || `Purchase Entry #${Number(b.purchaseEntryIndex ?? 0)+1}`;
      return `<tr><td>${label}</td><td>${adminQtyLabel(b.qty, isWeight)}</td></tr>`;
    }).join('');
    const allocated = batches.reduce((sum,b)=>sum+Number(b.qty||0),0);
    const legacy = Math.max(0, Number(w.qty||0)-allocated);
    return `<div class="entry-card" style="margin:8px 0"><strong>${w.warehouseName || w.warehouseId}</strong><p>Total Warehouse Stock: <b>${adminQtyLabel(w.qty,isWeight)}</b></p>${batchRows ? `<table><thead><tr><th>Purchase Entry</th><th>Stock</th></tr></thead><tbody>${batchRows}</tbody></table>` : ''}${legacy > 0 ? `<p>Previous / Unallocated Stock: ${adminQtyLabel(legacy,isWeight)}</p>` : ''}<div class="form-grid"><label>Select Purchase Entry<select id="whStockEntry_${w.warehouseId}">${entries.map((e,i)=>`<option value="${e.id || ''}">Purchase Entry #${i+1} — Available: ${adminQtyLabel(adminEntryBaseQty(e),isWeight)}</option>`).join('')}</select></label><label>Add Stock (${unitTxt})<div class="stock-unit-group"><input type="number" min="0.001" step="any" id="whStockQty_${w.warehouseId}" placeholder="Quantity"/><select id="whStockUnit_${w.warehouseId}" ${isWeight?'':'disabled'}><option value="g">Gram</option><option value="kg">Kg</option></select></div></label><button type="button" class="btn small primary" onclick="submitAdminWarehouseStock('${prod.id}','${w.warehouseId}')">Add Stock</button><label>Less Stock (${unitTxt})<div class="stock-unit-group"><input type="number" min="0.001" step="any" id="whLessQty_${w.warehouseId}" placeholder="Quantity"/><select id="whLessUnit_${w.warehouseId}" ${isWeight?'':'disabled'}><option value="g">Gram</option><option value="kg">Kg</option></select></div></label><button type="button" class="btn small danger" onclick="submitAdminWarehouseLessStock('${prod.id}','${w.warehouseId}')">Less Stock</button></div></div>`;
  }).join('');
  const knownIds = new Set((prod.warehouseStocks || []).map(w => w.warehouseId));
  const missingWarehouses = getProductWarehouseList(prod).filter(w => !knownIds.has(w.id)).map(w => `<div class="entry-card" style="margin:8px 0"><strong>${w.name}</strong><p>Total Warehouse Stock: <b>${adminQtyLabel(0,isWeight)}</b></p><div class="form-grid"><label>Select Purchase Entry<select id="whStockEntry_${w.id}">${entries.map((e,i)=>`<option value="${e.id || ''}">Purchase Entry #${i+1} — Available: ${adminQtyLabel(adminEntryBaseQty(e),isWeight)}</option>`).join('')}</select></label><label>Add Stock (${unitTxt})<div class="stock-unit-group"><input type="number" min="0.001" step="any" id="whStockQty_${w.id}" placeholder="Quantity"/><select id="whStockUnit_${w.id}" ${isWeight?'':'disabled'}><option value="g">Gram</option><option value="kg">Kg</option></select></div></label><button type="button" class="btn small primary" onclick="submitAdminWarehouseStock('${prod.id}','${w.id}')">Add Stock</button><label>Less Stock (${unitTxt})<div class="stock-unit-group"><input type="number" min="0.001" step="any" id="whLessQty_${w.id}" placeholder="Quantity"/><select id="whLessUnit_${w.id}" ${isWeight?'':'disabled'}><option value="g">Gram</option><option value="kg">Kg</option></select></div></label><button type="button" class="btn small danger" onclick="submitAdminWarehouseLessStock('${prod.id}','${w.id}')">Less Stock</button></div></div>`).join('');
  box.innerHTML = `<h3>Complete Product Stock & Purchase Details</h3><div class="entry-card"><h4>Admin Stock</h4><p>Available Admin Stock: <b id="adminEditAdminAvailable">${adminQtyLabel(adminBase,isWeight)}</b></p><p>Total Purchase Entries: <b>${entries.length}</b></p><div id="adminPurchaseEntriesEditor">${purchaseEntriesHtml}</div><button type="button" class="btn small primary" onclick="addAdminPurchaseEntry()">+ Add Entry</button><div class="total-stock-bar"><span>Total Admin Purchase Stock</span><b id="adminEditPurchaseTotal">${adminQtyLabel(adminBase,isWeight)}</b></div><label>Admin Low Stock Alert (${isWeight ? 'g / kg' : 'pcs'})<div class="stock-unit-group"><input type="number" min="0" step="any" value="${prod.adminLowStockAlertQty ?? 0}" oninput="state.editingAdminProduct.adminLowStockAlertQty=this.value"/>${isWeight ? `<select onchange="state.editingAdminProduct.adminLowStockAlertUnit=this.value"><option value="g" ${(prod.adminLowStockAlertUnit||'g')==='g'?'selected':''}>Gram</option><option value="kg" ${prod.adminLowStockAlertUnit==='kg'?'selected':''}>Kg</option></select>` : '<span>Piece</span>'}</div></label></div><h4>Warehouse Stock Details (Purchase Entry Wise)</h4>${warehouseRows || '<p>No warehouse stock available.</p>'}${missingWarehouses}<p style="font-size:12px;color:var(--muted)">Warehouse ke andar har purchase entry ka stock alag dikhaya gaya hai. Add Stock karne par Admin ke purchase entry stock se quantity minus hokar warehouse mein add hogi.</p>`;
}
function removeAdminPurchaseEntry(idx) {
  if ((state.editAdminPurchaseEntries || []).length <= 1) return showToast('At least 1 purchase entry required.', true);
  state.editAdminPurchaseEntries.splice(idx,1); renderAdminEditStockDetails();
}
function addAdminEditSlab(entryIdx) {
  const e = state.editAdminPurchaseEntries?.[entryIdx]; if (!e) return;
  if (!Array.isArray(e.slabs)) e.slabs = [];
  e.slabs.push(e.unitMode === 'weight' ? { min: '', minUnit: 'g', max: '', maxUnit: 'g', ratePerKg: '', customerVisible: true } : { min: '', max: '', rate: '', customerVisible: true });
  renderAdminEditStockDetails();
}
function updateAdminEditSlab(entryIdx, slabIdx, key, value) {
  const slab = state.editAdminPurchaseEntries?.[entryIdx]?.slabs?.[slabIdx];
  if (slab) slab[key] = value;
}
function removeAdminEditSlab(entryIdx, slabIdx) {
  const e = state.editAdminPurchaseEntries?.[entryIdx]; if (!e || !e.slabs) return;
  e.slabs.splice(slabIdx, 1); renderAdminEditStockDetails();
}
async function submitAdminWarehouseStock(prodId, warehouseId) {
  const qty = Number(document.getElementById(`whStockQty_${warehouseId}`)?.value || 0);
  const unit = document.getElementById(`whStockUnit_${warehouseId}`)?.value || 'piece';
  const purchaseEntryId = document.getElementById(`whStockEntry_${warehouseId}`)?.value || '';
  if (!purchaseEntryId) return showToast('Pehle Purchase Entry select karein.', true);
  if (!(qty > 0)) return showToast('Valid stock quantity enter karein.', true);
  try {
    await api(`/api/products/${encodeURIComponent(prodId)}/warehouse-stock`, { method: 'POST', body: JSON.stringify({ warehouseId, qty, unit, purchaseEntryId }) });
    await loadProducts();
    const updated = (state.productData.globalAllProducts || []).find(p => p.id === prodId);
    if (updated) { state.editingAdminProduct = updated; state.editAdminPurchaseEntries = JSON.parse(JSON.stringify(updated.purchaseEntries || [])); renderAdminEditStockDetails(); }
    showToast('Stock Admin se minus hokar Warehouse mein add ho gaya!');
  } catch (err) { showToast(err.message, true); }
}
async function submitAdminWarehouseLessStock(prodId, warehouseId) {
  const qty = Number(document.getElementById(`whLessQty_${warehouseId}`)?.value || 0);
  const unit = document.getElementById(`whLessUnit_${warehouseId}`)?.value || 'piece';
  const purchaseEntryId = document.getElementById(`whStockEntry_${warehouseId}`)?.value || '';
  if (!purchaseEntryId) return showToast('Pehle Purchase Entry select karein.', true);
  if (!(qty > 0)) return showToast('Valid less stock quantity enter karein.', true);
  try {
    await api(`/api/products/${encodeURIComponent(prodId)}/warehouse-stock-less`, { method: 'POST', body: JSON.stringify({ warehouseId, qty, unit, purchaseEntryId }) });
    await loadProducts();
    const updated = (state.productData.globalAllProducts || []).find(p => p.id === prodId);
    if (updated) { state.editingAdminProduct = updated; state.editAdminPurchaseEntries = JSON.parse(JSON.stringify(updated.purchaseEntries || [])); renderAdminEditStockDetails(); }
    showToast('Warehouse stock kam hokar Admin stock mein add ho gaya!');
  } catch (err) { showToast(err.message, true); }
}
function cancelAdminEditProduct() { document.getElementById('adminEditProductBox').classList.add('hidden'); }
async function handleAdminUpdateProduct(e) {
  e.preventDefault();
  if (!state.selectedEditWarehouseIds.length) return showToast('Kam se kam 1 warehouse select karein.', true);
  const prodId = document.getElementById('editProdOriginalId').value;
  const varSel = document.getElementById('editProdVariety');
  const varietyId = varSel?.value || '';
  const varietyName = varSel?.selectedOptions?.[0]?.textContent || '';
  await api(`/api/products/${encodeURIComponent(prodId)}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: document.getElementById('editProdName').value.trim(),
      code: document.getElementById('editProdCode').value.trim(),
      category: document.getElementById('editProdCategory').value.trim(),
      varietyId,
      variety: varietyName,
      step: document.getElementById('editProdStep')?.value || '',
      size: document.getElementById('editProdSize')?.value.trim() || '',
      sticker: document.getElementById('editProdSticker')?.value || '',
      priceLabel: document.getElementById('editProdPriceLabel')?.value || 'MRP',
      priceCrossed: Boolean(document.getElementById('editProdPriceCrossed')?.checked),
      replacementTime: document.getElementById('editProdReplacementTime')?.value.trim() || '',
      images: (state.pendingEditProductPhotos && state.pendingEditProductPhotos.length)
        ? state.pendingEditProductPhotos
        : (state.pendingEditProductPhoto ? [state.pendingEditProductPhoto] : []),
      image: (state.pendingEditProductPhotos && state.pendingEditProductPhotos[0]) || state.pendingEditProductPhoto || '',
      warehouseIds: state.selectedEditWarehouseIds,
      warehouseId: state.selectedEditWarehouseIds[0],
      purchasePrice: Number(document.getElementById('editProdPurchasePrice').value || 0),
      mrp: Number(document.getElementById('editProdMrp').value || 0),
      lowStockThreshold: Number(document.getElementById('editProdLowAlert').value || 0),
      adminLowStockAlertQty: Number(state.editingAdminProduct?.adminLowStockAlertQty || 0),
      adminLowStockAlertUnit: state.editingAdminProduct?.adminLowStockAlertUnit || (state.editingAdminProduct?.unitMode === 'weight' ? 'g' : 'piece'),
      purchaseEntries: state.editAdminPurchaseEntries || []
    })
  });
  cancelAdminEditProduct(); state.editingAdminProduct = null; await loadProducts(); showToast('Product updated!');
}
function openAdminAddStock(prodId) {
  const prod = (state.productData.globalAllProducts || []).find((p) => p.id === prodId);
  if (!prod) return;
  document.getElementById('adminAddStockBox').classList.remove('hidden');
  document.getElementById('addStockProdTitle').textContent = prod.name;
  document.getElementById('addStockProdId').value = prod.id;
}
function cancelAdminAddStock() { document.getElementById('adminAddStockBox').classList.add('hidden'); }
async function handleAdminAddStockSubmit(e) {
  e.preventDefault();
  await api(`/api/products/${encodeURIComponent(document.getElementById('addStockProdId').value)}/add-stock`, { method: 'POST', body: JSON.stringify({ qty: Number(document.getElementById('addStockQtyInput').value || 0) }) });
  cancelAdminAddStock(); await loadProducts(); showToast('Stock added!');
}
async function handleAdminDeleteProduct(prodId) {
  if (!confirm('Delete product?')) return;
  await api(`/api/products/${encodeURIComponent(prodId)}`, { method: 'DELETE' });
  await loadProducts(); showToast('Product deleted!');
}

async function loadAdminAllCustomers() { const d = await api('/api/customers'); state.customersCache = d.customers || []; renderAdminAllCustomersTable(); }
function renderAdminAllCustomersTable() {
  const wrap = document.getElementById('adminAllCustomersTableWrap');
  if (!wrap) return;
  wrap.innerHTML = `<table><thead><tr><th>Code</th><th>Name</th><th>Mobile</th><th>WH</th><th>DP</th><th>Action</th></tr></thead><tbody>${state.customersCache.map((c) => `<tr><td>${c.customerCode || c.id}</td><td>${c.name}</td><td>${c.mobile}</td><td>${c.warehouseId || '-'}</td><td>${c.partnerId || '-'}</td><td><button class="btn small danger" onclick="handleAdminDeleteCustomer('${c.id}')">Delete</button></td></tr>`).join('')}</tbody></table>`;
}
async function handleAdminDeleteCustomer(id) { if (!confirm('Delete customer?')) return; await api(`/api/customers/${encodeURIComponent(id)}`, { method: 'DELETE' }); await loadAdminAllCustomers(); showToast('Deleted'); }
function cancelAdminEditCustomer() { document.getElementById('adminEditCustomerBox')?.classList.add('hidden'); }

let transferLogSelection = { date: null, warehouseId: null };
function transferLogEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function transferLogDateKey(t) {
  const d = t.createdAt ? new Date(t.createdAt) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0,10) : 'Unknown Date';
}
function transferLogDateLabel(key) {
  if (key === 'Unknown Date') return key;
  return new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { day:'2-digit', month:'long', year:'numeric' });
}
function transferLogQty(t) { return t.unit === 'g' ? `${(Number(t.qty||0)/1000).toFixed(3)} kg` : `${t.qty ?? 0} pcs`; }
function transferLogStatus(t) {
  return t.status === 'TAKEN' ? `Confirmed Taken${t.confirmedBy ? ` — ${t.confirmedBy}` : ''}` : t.status === 'NOT_TAKEN' ? `Not Taken${t.confirmedBy ? ` — ${t.confirmedBy}` : ''}` : 'Pending Confirmation';
}
function renderTransfers() {
  const wrap = document.getElementById('transfersList');
  if (!wrap) return;
  const list = state.productData.transfers || [];
  const panel = state.viewingPanel || state.user?.role;
  const canConfirm = panel === 'warehouse_admin';
  const hint = document.getElementById('transferLogRoleHint');
  if (hint) hint.textContent = canConfirm ? 'Date → Warehouse → Products: receipt confirmation' : 'Date → Warehouse → Products';
  const dates = [...new Set(list.map(transferLogDateKey))].sort((a,b) => b.localeCompare(a));
  if (!list.length) { transferLogSelection = {date:null,warehouseId:null}; wrap.innerHTML = '<p>No transfers.</p>'; return; }
  if (!transferLogSelection.date) {
    wrap.innerHTML = `<div class="transfer-log-level"><h3>Transfer Dates</h3><div class="transfer-log-list">${dates.map(date => {
      const count = list.filter(t => transferLogDateKey(t) === date).length;
      return `<button type="button" class="btn transfer-log-row" onclick="openTransferLogDate('${transferLogEscape(date)}')"><span>${transferLogEscape(transferLogDateLabel(date))}</span><span>${count} transfer(s)　›</span></button>`;
    }).join('')}</div></div>`;
    return;
  }
  const dateItems = list.filter(t => transferLogDateKey(t) === transferLogSelection.date);
  if (!transferLogSelection.warehouseId) {
    const warehouses = [...new Map(dateItems.map(t => [String(t.warehouseId || t.warehouseName || 'unknown'), { id:String(t.warehouseId || t.warehouseName || 'unknown'), name:t.warehouseName || t.warehouseId || 'Unknown Warehouse', count:0 }])).values()];
    warehouses.forEach(w => w.count = dateItems.filter(t => String(t.warehouseId || t.warehouseName || 'unknown') === w.id).length);
    wrap.innerHTML = `<button class="btn small" onclick="backTransferLogDates()">← Back to Dates</button><div class="transfer-log-level"><h3>${transferLogEscape(transferLogDateLabel(transferLogSelection.date))} — Warehouses</h3><div class="transfer-log-list">${warehouses.map(w => `<button type="button" class="btn transfer-log-row" onclick="openTransferLogWarehouse('${transferLogEscape(w.id)}')"><span>${transferLogEscape(w.name)}</span><span>${w.count} product transfer(s)　›</span></button>`).join('')}</div></div>`;
    return;
  }
  const items = dateItems.filter(t => String(t.warehouseId || t.warehouseName || 'unknown') === transferLogSelection.warehouseId);
  const warehouseName = items[0]?.warehouseName || items[0]?.warehouseId || 'Warehouse';
  const pending = items.filter(t => !t.status || t.status === 'PENDING');
  const statusText = t => transferLogStatus(t);
  wrap.innerHTML = `<div class="transfer-log-toolbar"><button class="btn small" onclick="backTransferLogWarehouses()">← Back to Warehouses</button><div><button class="btn small" onclick="downloadTransferLog()">Download</button> <button class="btn small" onclick="printTransferLog()">Print</button></div></div>
    <div id="transferLogPrintable"><h3>Transfer List — ${transferLogEscape(warehouseName)}</h3><p>${transferLogEscape(transferLogDateLabel(transferLogSelection.date))}</p>
    ${canConfirm ? `<div class="transfer-confirm-tools"><button type="button" class="btn small" onclick="setAllTransferTaken()">All Confirm Taken</button><button type="button" class="btn small primary" onclick="submitWarehouseTransferConfirmations()">Submit</button></div>` : ''}
    <div class="table-wrap"><table><thead><tr><th>Product</th><th>Movement</th><th>Qty</th><th>Status</th>${canConfirm ? '<th>Confirm Taken / Not Taken</th>' : ''}</tr></thead><tbody>${items.map(t => `<tr><td>${transferLogEscape(t.productName || '-')}</td><td>${t.direction === 'WAREHOUSE_TO_ADMIN' ? 'Warehouse → Admin' : 'Admin → Warehouse'}</td><td>${transferLogEscape(transferLogQty(t))}</td><td>${transferLogEscape(statusText(t))}</td>${canConfirm ? `<td>${(!t.status || t.status === 'PENDING') ? `<label><input type="radio" name="transfer-confirm-${transferLogEscape(t.id)}" value="TAKEN"> Confirm Taken</label><br><label><input type="radio" name="transfer-confirm-${transferLogEscape(t.id)}" value="NOT_TAKEN"> Not Taken</label>` : 'Submitted'}</td>` : ''}</tr>`).join('')}</tbody></table></div></div>`;
}
function openTransferLogDate(date) { transferLogSelection = { date, warehouseId:null }; renderTransfers(); }
function openTransferLogWarehouse(id) { transferLogSelection.warehouseId = id; renderTransfers(); }
function backTransferLogDates() { transferLogSelection = {date:null,warehouseId:null}; renderTransfers(); }
function backTransferLogWarehouses() { transferLogSelection.warehouseId = null; renderTransfers(); }
function transferLogCurrentItems() { return (state.productData.transfers || []).filter(t => transferLogDateKey(t) === transferLogSelection.date && String(t.warehouseId || t.warehouseName || 'unknown') === transferLogSelection.warehouseId); }
function setAllTransferTaken() { transferLogCurrentItems().filter(t => !t.status || t.status === 'PENDING').forEach(t => { const radio = document.querySelector(`input[name="transfer-confirm-${CSS.escape(String(t.id))}"][value="TAKEN"]`); if (radio) radio.checked = true; }); }
async function submitWarehouseTransferConfirmations() {
  const pending = transferLogCurrentItems().filter(t => !t.status || t.status === 'PENDING');
  const choices = pending.map(t => ({ id:t.id, status:document.querySelector(`input[name="transfer-confirm-${CSS.escape(String(t.id))}"]:checked`)?.value }));
  if (choices.some(x => !x.status)) { showToast('Har product ke liye Confirm Taken ya Not Taken select karein.', true); return; }
  if (!choices.length) { showToast('Koi pending confirmation nahi hai.'); return; }
  if (!confirm('Selected warehouse transfer confirmations submit karein?')) return;
  try {
    for (const item of choices) await api(`/api/transfers/${encodeURIComponent(item.id)}/confirm`, { method:'POST', body:JSON.stringify({status:item.status}) });
    await loadProducts(); showToast('Warehouse confirmation submitted.');
  } catch (err) { await loadProducts(); showToast(err.message, true); }
}
function transferLogExportRows() {
  return transferLogCurrentItems().map(t => [transferLogDateLabel(transferLogSelection.date), t.warehouseName || t.warehouseId || '', t.productName || '', t.direction === 'WAREHOUSE_TO_ADMIN' ? 'Warehouse to Admin' : 'Admin to Warehouse', transferLogQty(t), transferLogStatus(t)]);
}
function downloadTransferLog() {
  const rows = [['Date','Warehouse','Product','Movement','Quantity','Status'], ...transferLogExportRows()];
  const csv = rows.map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'}); const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = `warehouse-transfer-${transferLogSelection.date}-${transferLogSelection.warehouseId}.csv`; a.click(); URL.revokeObjectURL(url);
}
function printTransferLog() {
  const content = document.getElementById('transferLogPrintable'); if (!content) return;
  const win = window.open('', '_blank'); if (!win) { showToast('Print window blocked. Allow pop-ups and try again.', true); return; }
  win.document.write(`<!doctype html><html><head><title>Warehouse Transfer List</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #999;padding:8px;text-align:left}button,input{display:none!important}</style></head><body>${content.innerHTML}</body></html>`);
  win.document.close(); win.focus(); win.print();
}
async function confirmWarehouseTransfer(transferId, status) {
  if (!['TAKEN','NOT_TAKEN'].includes(status)) return;
  const label = status === 'TAKEN' ? 'Confirm Taken' : 'Confirm Not Taken';
  if (!confirm(`${label} submit karein?`)) return;
  try { await api(`/api/transfers/${encodeURIComponent(transferId)}/confirm`, { method: 'POST', body: JSON.stringify({ status }) }); await loadProducts(); showToast('Warehouse confirmation submitted.'); }
  catch (err) { showToast(err.message, true); }
}

function renderWarehousesTable() {
  const wrap = document.getElementById('warehousesList');
  if (!wrap) return;
  wrap.innerHTML = `<table><thead><tr><th>ID</th><th>Firm Name</th><th>City</th><th>Action</th></tr></thead><tbody>${state.warehouses.map((w) => `<tr><td>${w.id}</td><td>${w.firmName || w.name}</td><td>${w.city}</td><td><button class="btn small" onclick="openWarehousePartners('${w.id}')">Open</button></td></tr>`).join('')}</tbody></table>`;
}
function openWarehousePartners(whId) {
  const wh = state.warehouses.find((w) => w.id === whId);
  if (!wh) return;
  document.getElementById('warehousePartnersPanel').classList.remove('hidden');
  document.getElementById('openedWhTitle').textContent = wh.firmName || wh.name;
  const list = state.deliveryPartners.filter((dp) => dp.warehouseId === whId);
  document.getElementById('warehousePartnersList').innerHTML = list.length ? `<table><thead><tr><th>ID</th><th>Firm</th></tr></thead><tbody>${list.map((d) => `<tr><td>${d.id}</td><td>${d.firmName || d.name}</td></tr>`).join('')}</tbody></table>` : '<p>No partners connected.</p>';
}
function closeWarehousePartnersPanel() { document.getElementById('warehousePartnersPanel').classList.add('hidden'); }
function closePartnerCustomersPanel() { document.getElementById('partnerCustomersPanel').classList.add('hidden'); }
function cancelEditWarehouse() { document.getElementById('warehouseEditBox').classList.add('hidden'); }
function cancelConnectDeliveryPartner() { document.getElementById('warehouseConnectDpBox').classList.add('hidden'); }
function renderPartnersTable() {
  const wrap = document.getElementById('partnersList');
  if (!wrap) return;
  wrap.innerHTML = `<table><thead><tr><th>ID</th><th>Firm</th><th>City</th><th>WH</th></tr></thead><tbody>${state.deliveryPartners.map((d) => `<tr><td>${d.id}</td><td>${d.firmName || d.name}</td><td>${d.city}</td><td>${d.warehouseId || '-'}</td></tr>`).join('')}</tbody></table>`;
}
function cancelEditDeliveryPartner() { document.getElementById('dpEditBox').classList.add('hidden'); }
function closeAllDpCustomersPanel() { document.getElementById('allDpCustomersPanel').classList.add('hidden'); }

async function loadRefundBankDetails() {
  const box = document.getElementById('customerRefundBankDetails');
  if (!box) return;
  const isCustomer = currentFulfillmentPanel() === 'customer' && state.user?.role === 'customer';
  box.classList.toggle('hidden', !isCustomer);
  if (!isCustomer) return;
  try {
    const data = await api('/api/customer/refund-bank-details');
    const d = data.bankDetails;
    const ids = { refundBankIfsc: d?.ifsc || '', refundBankName: d?.bankName || '', refundBranchName: d?.branchName || '', refundAccountHolderName: d?.accountHolderName || '', refundAccountNumber: d?.accountNumber || '' };
    Object.entries(ids).forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.value = value; });
    setRefundBankFormLocked(!!d);
  } catch (err) { showToast(err.message, true); }
}
function setRefundBankFormLocked(locked) {
  ['refundBankIfsc','refundAccountHolderName','refundAccountNumber'].forEach(id => { const el = document.getElementById(id); if (el) el.readOnly = locked; });
  const edit = document.getElementById('refundBankEditBtn'); const save = document.getElementById('refundBankSaveBtn');
  if (edit) edit.classList.toggle('hidden', !locked);
  if (save) save.classList.toggle('hidden', locked);
}
function enableRefundBankEdit() { setRefundBankFormLocked(false); document.getElementById('refundBankIfsc')?.focus(); }
document.addEventListener('input', async (event) => {
  if (event.target?.id !== 'refundBankIfsc') return;
  const input = event.target; const ifsc = input.value.trim().toUpperCase(); input.value = ifsc;
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) { document.getElementById('refundBankName').value = ''; document.getElementById('refundBranchName').value = ''; return; }
  try {
    const response = await fetch(`https://ifsc.razorpay.com/${encodeURIComponent(ifsc)}`);
    if (!response.ok) throw new Error('IFSC not found');
    const info = await response.json();
    document.getElementById('refundBankName').value = info.BANK || '';
    document.getElementById('refundBranchName').value = info.BRANCH || '';
  } catch (_) { document.getElementById('refundBankName').value = ''; document.getElementById('refundBranchName').value = ''; showToast('IFSC code nahi mila. Dobara check karein.', true); }
});
async function saveRefundBankDetails(event) {
  event.preventDefault();
  try {
    const body = { ifsc: document.getElementById('refundBankIfsc').value, bankName: document.getElementById('refundBankName').value, branchName: document.getElementById('refundBranchName').value, accountHolderName: document.getElementById('refundAccountHolderName').value, accountNumber: document.getElementById('refundAccountNumber').value };
    await api('/api/customer/refund-bank-details', { method: 'PUT', body: JSON.stringify(body) });
    setRefundBankFormLocked(true); showToast('Refund bank details saved successfully.');
  } catch (err) { showToast(err.message, true); }
}

async function loadReturnsAndRefunds() {
  try {
    const [legacy, productData] = await Promise.all([api('/api/returns'), api('/api/product-returns')]);
    state.returns = legacy.returns || [];
    state.productReturnsCache = productData.returns || [];
    renderProductReturnFolder(state.productReturnsCache);
    const refundWrap = document.getElementById('refundAmountList');
    if (refundWrap) refundWrap.innerHTML = `<table><thead><tr><th>ID</th><th>Amount</th><th>Status</th></tr></thead><tbody>${state.returns.map(r => `<tr><td>${r.id}</td><td>₹${r.refundAmount || 0}</td><td>${r.refundStatus || r.status || 'PENDING'}</td></tr>`).join('')}</tbody></table>`;
  } catch (err) {
    const wrap = document.getElementById('returnProductsList');
    if (wrap) wrap.innerHTML = `<p class="error-text">${err.message}</p>`;
  }
}
async function loadAdminRefundPayoutDetails() {
  const section = document.getElementById('adminRefundBankDetails');
  const isAdmin = currentFulfillmentPanel() === 'admin';
  if (section) section.classList.toggle('hidden', !isAdmin);
  if (!isAdmin) return null;
  const data = await api('/api/admin/refund-bank-details');
  const d = data.bankDetails || {};
  for (const [id, value] of Object.entries({adminRefundIfsc:d.ifsc||'',adminRefundBankName:d.bankName||'',adminRefundBranchName:d.branchName||'',adminRefundHolder:d.accountHolderName||'',adminRefundAccountNumber:d.accountNumber||''})) { const el=document.getElementById(id); if(el) el.value=value; }
  setAdminRefundFormLocked(!!data.bankDetails);
  return data.bankDetails;
}
function setAdminRefundFormLocked(locked) {
  ['adminRefundIfsc','adminRefundHolder','adminRefundAccountNumber'].forEach(id=>{const el=document.getElementById(id);if(el)el.readOnly=locked;});
  document.getElementById('adminRefundEditBtn')?.classList.toggle('hidden',!locked);
  document.getElementById('adminRefundSaveBtn')?.classList.toggle('hidden',locked);
}
function enableAdminRefundEdit(){setAdminRefundFormLocked(false);document.getElementById('adminRefundIfsc')?.focus();}
async function saveAdminRefundPayoutDetails(event){event.preventDefault();try{const body={ifsc:document.getElementById('adminRefundIfsc').value,bankName:document.getElementById('adminRefundBankName').value,branchName:document.getElementById('adminRefundBranchName').value,accountHolderName:document.getElementById('adminRefundHolder').value,accountNumber:document.getElementById('adminRefundAccountNumber').value};await api('/api/admin/refund-bank-details',{method:'PUT',body:JSON.stringify(body)});setAdminRefundFormLocked(true);showToast('Admin refund transfer account saved.');}catch(err){showToast(err.message,true);}}
document.addEventListener('input', async event=>{if(event.target?.id!=='adminRefundIfsc')return;const el=event.target;const code=el.value.trim().toUpperCase();el.value=code;if(!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)){document.getElementById('adminRefundBankName').value='';document.getElementById('adminRefundBranchName').value='';return;}try{const r=await fetch(`https://ifsc.razorpay.com/${encodeURIComponent(code)}`);if(!r.ok)throw Error();const d=await r.json();document.getElementById('adminRefundBankName').value=d.BANK||'';document.getElementById('adminRefundBranchName').value=d.BRANCH||'';}catch(_){showToast('IFSC code nahi mila.',true);}});
let activeReturnProductTab = 'PENDING';
let selectedReturnPartnerId = '';
const warehousePartnerReturnTabs = {};
function showWarehousePartnerReturnTab(partnerId, tab) { warehousePartnerReturnTabs[String(partnerId)] = tab === 'IN_HOUSE_WAITING' ? 'IN_HOUSE_WAITING' : 'PENDING'; renderProductReturnFolder(state.productReturnsCache || []); }
function toggleReturnPartnerGroup(partnerId) { selectedReturnPartnerId = selectedReturnPartnerId === String(partnerId) ? '' : String(partnerId); renderProductReturnFolder(state.productReturnsCache || []); }
function showReturnProductTab(tab) {
  activeReturnProductTab = ['CONFIRMED','REJECTED','STOCK_SETTLEMENT','IN_HOUSE_WAITING','IN_HOUSE_CONFIRMED','IN_HOUSE_REJECTED','IN_HOUSE_SETTLEMENT','INSIDE_WAITING','INSIDE_CONFIRMED','INSIDE_REJECTED','INSIDE_SETTLEMENT'].includes(tab) ? tab : 'PENDING';
  const panel = currentFulfillmentPanel();
  const canSeeSettlement = ['admin','warehouse_admin'].includes(panel);
  const settlementTab = document.getElementById('returnStockSettlementTab');
  const inHouseSettlementTab = document.getElementById('inHouseReturnStockSettlementTab');
  const insideSettlementTab = document.getElementById('insideReturnStockSettlementTab');
  if (settlementTab) settlementTab.classList.toggle('hidden', !canSeeSettlement);
  if (inHouseSettlementTab) inHouseSettlementTab.classList.toggle('hidden', !canSeeSettlement);
  if (insideSettlementTab) insideSettlementTab.classList.toggle('hidden', !canSeeSettlement);
  ['returnTabInsideWaiting','returnTabInsideConfirm','returnTabInsideReject'].forEach(id=>document.getElementById(id)?.classList.toggle('hidden', !['admin','warehouse_admin','warehouse_manager','warehouse_staff'].includes(panel)));
  ['returnTabInHouseWaiting','returnTabInHouseConfirm','returnTabInHouseReject'].forEach(id=>document.getElementById(id)?.classList.toggle('hidden', panel === 'warehouse_staff'));
  const inHouseOnly = ['warehouse_manager','warehouse_staff','delivery_boys_warehouse','delivery_partner_boys'].includes(panel);
  ['returnTabWaiting','returnTabConfirm','returnTabReject'].forEach(id=>document.getElementById(id)?.classList.toggle('hidden', inHouseOnly));
  ['returnTabInHouseWaiting','returnTabInHouseConfirm','returnTabInHouseReject'].forEach(id=>document.getElementById(id)?.classList.toggle('hidden', !inHouseOnly && !['admin','warehouse_admin','delivery_partner','delivery_partner_manager','delivery_partner_staff'].includes(panel)));
  document.querySelectorAll('#returnProductStatusTabs .btn').forEach(b=>b.classList.remove('active')); const activeButtonMap={PENDING:'returnTabWaiting',CONFIRMED:'returnTabConfirm',REJECTED:'returnTabReject',IN_HOUSE_WAITING:'returnTabInHouseWaiting',IN_HOUSE_CONFIRMED:'returnTabInHouseConfirm',IN_HOUSE_REJECTED:'returnTabInHouseReject',INSIDE_WAITING:'returnTabInsideWaiting',INSIDE_CONFIRMED:'returnTabInsideConfirm',INSIDE_REJECTED:'returnTabInsideReject'}; document.getElementById(activeButtonMap[activeReturnProductTab] || (activeReturnProductTab==='STOCK_SETTLEMENT'?'returnStockSettlementTab':activeReturnProductTab==='INSIDE_SETTLEMENT'?'insideReturnStockSettlementTab':'inHouseReturnStockSettlementTab'))?.classList.add('active');
  if (activeReturnProductTab === 'STOCK_SETTLEMENT') loadReturnStockSettlement('CUSTOMER');
  else if (activeReturnProductTab === 'IN_HOUSE_SETTLEMENT') loadReturnStockSettlement('IN_HOUSE');
  else if (activeReturnProductTab === 'INSIDE_SETTLEMENT') loadReturnStockSettlement('INSIDE');
  else renderProductReturnFolder(state.productReturnsCache || []);
}
function renderProductReturnFolder(allRows) {
  const wrap = document.getElementById('returnProductsList');
  if (!wrap) return;
  const admin = currentFulfillmentPanel() === 'admin';
  const panel = currentFulfillmentPanel();
  const whAdmin = panel === 'warehouse_admin';
  const canReviewInHouse = ['admin','warehouse_admin'].includes(panel);
  const settlementTab = document.getElementById('returnStockSettlementTab');
  if (settlementTab) settlementTab.classList.toggle('hidden', !['admin','warehouse_admin'].includes(panel));
  const dp = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(panel);
  const customer = panel === 'customer';
  if (['warehouse_staff','warehouse_manager'].includes(panel) && activeReturnProductTab === 'PENDING') activeReturnProductTab='INSIDE_WAITING';
  else if (['delivery_boys_warehouse','delivery_partner_boys'].includes(panel) && activeReturnProductTab === 'PENDING') activeReturnProductTab='IN_HOUSE_WAITING';
  const activeTabIds={PENDING:'returnTabWaiting',CONFIRMED:'returnTabConfirm',REJECTED:'returnTabReject',IN_HOUSE_WAITING:'returnTabInHouseWaiting',IN_HOUSE_CONFIRMED:'returnTabInHouseConfirm',IN_HOUSE_REJECTED:'returnTabInHouseReject',INSIDE_WAITING:'returnTabInsideWaiting',INSIDE_CONFIRMED:'returnTabInsideConfirm',INSIDE_REJECTED:'returnTabInsideReject'};
  document.querySelectorAll('#returnProductStatusTabs .btn').forEach(b=>b.classList.remove('active'));
  document.getElementById(activeTabIds[activeReturnProductTab])?.classList.add('active');
  const groupBy = (list, key) => list.reduce((acc, row) => { const k = String(row[key] || 'UNASSIGNED'); (acc[k] ||= []).push(row); return acc; }, {});
  const statusLabel = r => r.status === 'INSIDE_CONFIRMED' ? 'INSIDE CONFIRMED' : r.status === 'INSIDE_REJECTED' ? 'INSIDE REJECTED' : r.status === 'IN_HOUSE_CONFIRMED' ? 'IN HOUSE CONFIRMED' : r.status === 'IN_HOUSE_REJECTED' ? 'IN HOUSE REJECTED' : r.status === 'IN_HOUSE_WAITING' ? (['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(String(r.createdByRole || '')) ? 'INSIDE WAITING' : 'IN HOUSE WAITING') : r.status === 'CONFIRMED' ? 'RETURN CONFIRMED' : r.status === 'REJECTED' ? 'RETURN REJECTED' : 'WAITING';
  const productRows = list => `<div class="table-wrap mt-8"><table><thead><tr><th>Product</th><th>Product ID / Code</th><th>Category / Variety</th><th>Quantity</th><th>Unit Price</th><th>Product Amount</th><th>Product Replacement Time</th><th>Successfully Delivered Date &amp; Time</th><th>Return Status</th><th>Return Date</th><th>Reviewed By</th></tr></thead><tbody>${list.map(r => `<tr><td><strong>${r.productName || '-'}</strong></td><td>${r.productId || '-'} / ${r.productCode || '-'}</td><td>${[r.category, r.variety].filter(Boolean).join(' / ') || '-'}</td><td>${r.qty ?? '-'} ${r.unitLabel || ''}</td><td>${r.unitPrice == null ? '-' : '₹' + Number(r.unitPrice).toFixed(2)}</td><td>${r.lineTotal == null ? '-' : '₹' + Number(r.lineTotal).toFixed(2)}</td><td>${r.replacementTime || '-'}</td><td>${r.deliveredAt ? new Date(r.deliveredAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'medium'}) : '-'}</td><td>${statusLabel(r)}</td><td>${r.createdAt ? new Date(r.createdAt).toLocaleString() : '-'}</td><td>${r.reviewedBy || '-'}</td></tr>`).join('')}</tbody></table></div>`;
  const orderGroups = (list, inHouseTab = false, insideTab = false) => { const grouped = inHouseTab && activeReturnProductTab === 'IN_HOUSE_WAITING' ? list.reduce((acc, row) => { const key = String(row.returnBatchId || `${row.orderId}|LEGACY-${row.createdById || ''}`); (acc[key] ||= []).push(row); return acc; }, {}) : groupBy(list, 'orderId'); return Object.entries(grouped).map(([, orderRows]) => { const orderId = String(orderRows[0]?.orderId || '');
    const first = orderRows[0];
    const pendingStatus = (insideTab || inHouseTab) ? 'IN_HOUSE_WAITING' : 'PENDING';
    const canAction = ['admin','warehouse_admin'].includes(panel);
    const actions = canAction && orderRows.some(r => r.status === pendingStatus) ? `<div class="mt-8"><select id="return-order-action-${orderId}" onchange="handleReturnOrderDecision('${orderId}',this.value)"><option value="">Action</option><option value="${insideTab?'INSIDE_CONFIRMED':(inHouseTab?'IN_HOUSE_CONFIRMED':'CONFIRMED')}">Confirm</option><option value="${insideTab?'INSIDE_REJECTED':(inHouseTab?'IN_HOUSE_REJECTED':'REJECTED')}">Reject</option></select></div>` : '';
    const bank = whAdmin && !inHouseTab && !insideTab ? (first.refundBankDetailsSnapshot || {}) : {};
    const bankInfo = whAdmin && !inHouseTab && !insideTab ? `<div class="card subcard mt-8"><h4>Customer Refund Bank Account Details</h4><p>Account Holder: <strong>${bank.accountHolderName || '-'}</strong></p><p>Account Number: ${bank.accountNumber || '-'}</p><p>Bank: ${bank.bankName || '-'} · Branch: ${bank.branchName || '-'}</p><p>IFSC: ${bank.ifsc || '-'}</p></div>` : '';
    const creatorName = first.createdByName || first.requestedBy || 'Not available';
    const creatorRole = first.createdByRole || 'Not available';
    const openDetails = `<div class="mt-8"><button class="btn primary" onclick="openCreatedReturnBoxDetails('${String(orderId).replace(/'/g, '&#39;')}')">Open Details</button></div>`;
    const editorMap = new Map();
    if (whAdmin && inHouseTab && activeReturnProductTab === 'IN_HOUSE_WAITING') orderRows.forEach(r => { const key=String(r.createdById || `${r.createdByName || r.requestedBy || ''}|${r.createdByRole || ''}`); if(!editorMap.has(key)) editorMap.set(key,{name:r.createdByName || r.requestedBy || '-',role:r.createdByRole || '-'}); });
    const editorInfo = whAdmin && inHouseTab && activeReturnProductTab === 'IN_HOUSE_WAITING' ? [...editorMap.values()].map(editor => `<p class="muted"><strong>Bill Edited By:</strong> ${editor.name} · <strong>Role:</strong> ${editor.role}</p>`).join('') : '';
    const deliveryBoyEditedBox = inHouseTab && orderRows.some(r => String(r.createdByRole || '') === 'delivery_partner_boys');
    const isVerified = deliveryBoyEditedBox && orderRows.filter(r => String(r.createdByRole || '') === 'delivery_partner_boys').every(r => r.verifyStatus === 'VERIFIED');
    const verifyInfo = ['delivery_partner','delivery_partner_boys'].includes(panel) && activeReturnProductTab === 'IN_HOUSE_WAITING' && deliveryBoyEditedBox ? `<div class="mt-8"><p><strong>Status - ${isVerified ? 'VERIFIED' : 'UNVERIFY'}</strong></p>${panel === 'delivery_partner' ? `<button type="button" class="btn ${isVerified ? '' : 'primary'}" ${isVerified ? 'disabled' : ''} onclick="verifyInHouseWaitingBox('${String(orderId).replace(/'/g, '&#39;')}', '${String(first.returnBatchId || `LEGACY-${first.createdById || ''}`).replace(/'/g, '&#39;')}')">Verify</button>` : ''}${isVerified ? '<div style="text-align:right;color:#067647;font-size:22px;font-weight:700">✓</div>' : ''}</div>` : '';
    return `<section class="card subcard mt-12"><div class="flex-between"><div><h3>Order ID: ${orderId}</h3><p class="muted">Customer: ${first.customerName || '-'} (${first.customerId || '-'}) · Mobile: ${first.customerMobile || '-'} · Total Order: ₹${Number(first.orderTotal || 0).toFixed(2)} · Payment: ${first.paymentStatus || '-'}</p><p class="muted">Address: ${[first.customerAddress, first.customerCity, first.customerPincode].filter(Boolean).join(', ') || '-'}</p><p class="muted"><strong>Created By:</strong> ${creatorName} · <strong>Role:</strong> ${creatorRole}</p>${editorInfo}${openDetails}${verifyInfo}</div>${actions}</div>${bankInfo}${productRows(orderRows)}</section>`;
  }).join(''); };
  let html = '';
  // Admin: Warehouse -> Delivery Partner -> Waiting / In-house Waiting.
  // Warehouse Admin: Delivery Partner -> Waiting / In-house Waiting.
  if ((admin || whAdmin) && ['PENDING','IN_HOUSE_WAITING'].includes(activeReturnProductTab)) {
    const deliveryRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
    const visibleRows = (allRows || []).filter(r => activeReturnProductTab === 'IN_HOUSE_WAITING' ? (r.returnType === 'IN_HOUSE' && deliveryRoles.includes(String(r.createdByRole || ''))) : ((r.returnType || 'CUSTOMER') !== 'OTHER' && (r.returnType !== 'IN_HOUSE' || deliveryRoles.includes(String(r.createdByRole || ''))))); 
    const warehouses = admin ? Object.entries(groupBy(visibleRows, 'warehouseId')) : [['CURRENT_WAREHOUSE', visibleRows]];
    warehouses.forEach(([whId, whRows]) => {
      if (admin) html += `<section class="card subcard mt-12"><h2>Warehouse: ${whRows[0]?.warehouseName || whId}</h2>`;
      Object.entries(groupBy(whRows, 'partnerId')).forEach(([dpId, dpRows]) => {
        const partnerName = dpRows[0]?.partnerName || dpId;
        const isOpen = selectedReturnPartnerId === String(dpId);
        html += `<section class="card subcard mt-8"><button class="btn" style="width:100%;text-align:left" onclick="toggleReturnPartnerGroup('${String(dpId).replace(/'/g,"\\'")}')"><strong>Delivery Partner: ${partnerName}</strong> ${isOpen?'−':'+'}</button>`;
        if (isOpen) {
          if (whAdmin && activeReturnProductTab === 'PENDING') {
            const partnerTab = warehousePartnerReturnTabs[String(dpId)] || 'PENDING';
            const waitingRows = dpRows.filter(r => (r.returnType || 'CUSTOMER') !== 'IN_HOUSE' && r.status === 'PENDING');
            const inHouseRows = dpRows.filter(r => r.returnType === 'IN_HOUSE' && r.status === 'IN_HOUSE_WAITING' && ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(String(r.createdByRole || '')));
            html += `<div class="flex-row gap-8 mt-8 mb-8"><button type="button" class="btn ${partnerTab === 'PENDING' ? 'active' : ''}" onclick="showWarehousePartnerReturnTab('${String(dpId).replace(/'/g,"\\'")}', 'PENDING')">Waiting (${waitingRows.length})</button><button type="button" class="btn ${partnerTab === 'IN_HOUSE_WAITING' ? 'active' : ''}" onclick="showWarehousePartnerReturnTab('${String(dpId).replace(/'/g,"\\'")}', 'IN_HOUSE_WAITING')">In House Waiting (${inHouseRows.length})</button></div>`;
            html += partnerTab === 'PENDING' ? `<section class="card subcard mt-8"><h3>Waiting (${waitingRows.length})</h3>${waitingRows.length ? orderGroups(waitingRows,false) : '<p class="muted">Waiting list empty.</p>'}</section>` : `<section class="card subcard mt-8"><h3>In House Waiting (${inHouseRows.length})</h3>${inHouseRows.length ? orderGroups(inHouseRows,true) : '<p class="muted">In house waiting list empty.</p>'}</section>`;
          } else if (activeReturnProductTab === 'PENDING') {
            const waitingRows = dpRows.filter(r => (r.returnType || 'CUSTOMER') !== 'IN_HOUSE' && r.status === 'PENDING');
            html += `<section class="card subcard mt-8"><h3>Waiting (${waitingRows.length})</h3>${waitingRows.length ? orderGroups(waitingRows,false) : '<p class="muted">Waiting list empty.</p>'}</section>`;
          } else {
            const inHouseRows = dpRows.filter(r => r.returnType === 'IN_HOUSE' && r.status === 'IN_HOUSE_WAITING' && ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(String(r.createdByRole || '')));
            html += `<section class="card subcard mt-8"><h3>In House Waiting (${inHouseRows.length})</h3>${inHouseRows.length ? orderGroups(inHouseRows,true) : '<p class="muted">In house waiting list empty.</p>'}</section>`;
          }
        }
        html += '</section>';
      });
      if (admin) html += '</section>';
    });
  } else {
    const isInsideTab = activeReturnProductTab.startsWith('INSIDE_');
    const isInHouseTab = activeReturnProductTab.startsWith('IN_HOUSE_');
    const deliveryRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
    const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
    const rows = (allRows || []).filter(r => { const typeMatch = (isInsideTab || isInHouseTab) ? r.returnType === 'IN_HOUSE' : (r.returnType || 'CUSTOMER') !== 'IN_HOUSE'; const creatorRole = String(r.createdByRole || ''); const creatorMatch = isInsideTab ? (warehouseRoles.includes(creatorRole) && (['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel) ? String(r.createdById || '') === String(state.user?.id || '') : true)) : (isInHouseTab ? (deliveryRoles.includes(creatorRole) || (warehouseRoles.includes(panel) && warehouseRoles.includes(creatorRole) && String(r.createdById || '') === String(state.user?.id || ''))) : true); const statusMatch = activeReturnProductTab === 'INSIDE_WAITING' ? r.status === 'IN_HOUSE_WAITING' : String(r.status || 'PENDING') === activeReturnProductTab; return typeMatch && creatorMatch && statusMatch; });
    if (!rows.length) { wrap.innerHTML = `<p class="muted mt-12">${activeReturnProductTab==='PENDING'?'Waiting':activeReturnProductTab==='CONFIRMED'?'Confirm':activeReturnProductTab==='IN_HOUSE_WAITING'?'In house waiting':activeReturnProductTab==='IN_HOUSE_CONFIRMED'?'In house confirm':activeReturnProductTab==='INSIDE_WAITING'?'Inside waiting':activeReturnProductTab==='INSIDE_CONFIRMED'?'Inside confirm':activeReturnProductTab==='INSIDE_REJECTED'?'Inside reject':'Reject'} list abhi empty hai.</p>`; return; }
    if (admin) {
      Object.entries(groupBy(rows, 'warehouseId')).forEach(([whId, whRows]) => { html += `<section class="card subcard mt-12"><h2>Warehouse: ${whRows[0].warehouseName || whId}</h2>`; Object.entries(groupBy(whRows, 'partnerId')).forEach(([dpId, dpRows]) => { html += `<section class="card subcard mt-8"><h3>Delivery Partner: ${dpRows[0].partnerName || dpId}</h3>${orderGroups(dpRows,isInHouseTab,isInsideTab)}</section>`; }); html += '</section>'; });
    } else if (whAdmin) {
      Object.entries(groupBy(rows, 'partnerId')).forEach(([dpId, dpRows]) => { html += `<section class="card subcard mt-12"><h2>Delivery Partner: ${dpRows[0].partnerName || dpId}</h2>${orderGroups(dpRows,isInHouseTab,isInsideTab)}</section>`; });
    } else if (dp) {
      const creatorKey = r => String(r.createdById || r.requestedBy || 'UNASSIGNED');
      const creatorGroups = rows.reduce((acc,row)=>{const key=creatorKey(row);(acc[key] ||= []).push(row);return acc;},{});
      Object.entries(creatorGroups).forEach(([staffId,staffRows])=>{const staffName=staffRows[0].createdByName||staffRows[0].requestedBy||staffId;const staffRole=staffRows[0].createdByRole||panel;html+=`<section class="card subcard mt-12"><h2>${staffName}</h2><p class="muted">Role: ${staffRole}</p>${orderGroups(staffRows,isInHouseTab,isInsideTab)}</section>`;});
    } else if (customer) html = orderGroups(rows,isInHouseTab);
    else if (['warehouse_staff','warehouse_manager'].includes(panel) && isInsideTab) html = orderGroups(rows,false,true);
    else html = '<p class="muted">Return Product folder available only for Admin, Warehouse Admin, Delivery Partner and Customer.</p>';
  }
  wrap.innerHTML = html || '<p class="muted mt-12">No return records available.</p>';
}
async function openCreatedReturnBoxDetails(orderId) {
  const rows = (state.productReturnsCache || []).filter(r => String(r.orderId) === String(orderId));
  if (!rows.length) { showToast('Details nahi mile.', true); return; }
  const first = rows[0];
  const esc = value => String(value ?? '-').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const products = rows.map(r => `<tr><td>${esc(r.productName)}</td><td>${esc(r.productId)} / ${esc(r.productCode)}</td><td>${esc(r.qty)} ${esc(r.unitLabel || '')}</td><td>${r.lineTotal == null ? '-' : '₹' + Number(r.lineTotal).toFixed(2)}</td><td>${esc(r.status)}</td><td>${esc(r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN') : '-')}</td></tr>`).join('');
  let modal = document.getElementById('returnProductOrderModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'returnProductOrderModal'; modal.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px'; document.body.appendChild(modal); }
  modal.innerHTML = `<div class="card" style="width:min(900px,100%);max-height:85vh;overflow:auto"><div class="flex-between"><h2>RETURN PRODUCT — ${esc(orderId)}</h2><button class="btn" onclick="document.getElementById('returnProductOrderModal').remove()">Close</button></div><p><strong>Created By:</strong> ${esc(first.createdByName || first.requestedBy || 'Not available')}</p><p><strong>Role:</strong> ${esc(first.createdByRole || 'Not available')}</p><p>Customer: ${esc(first.customerName)} · Mobile: ${esc(first.customerMobile)}</p><div class="table-wrap mt-8"><table><thead><tr><th>Product</th><th>Product ID / Code</th><th>Quantity</th><th>Amount</th><th>Status</th><th>Created At</th></tr></thead><tbody>${products}</tbody></table></div></div>`;
}

async function verifyInHouseWaitingBox(orderId, boxId) {
  if (!confirm(`${orderId} ke In House Waiting box ko Verify karna hai?`)) return;
  try {
    await api(`/api/product-returns/order/${encodeURIComponent(orderId)}/verify-in-house/${encodeURIComponent(boxId)}`, { method: 'POST', body: JSON.stringify({}) });
    await loadReturnsAndRefunds();
    showReturnProductTab('IN_HOUSE_WAITING');
    showToast(`${orderId}: Verified.`);
  } catch (err) { showToast(err.message, true); }
}

async function handleReturnOrderDecision(orderId, status) {
  if (!status) return;
  const label = status.includes('CONFIRMED') ? 'Return Confirm' : 'Return reject';
  if (!confirm(`${orderId} ke sabhi pending returned products par ${label} lagana hai?`)) { const el = document.getElementById(`return-order-action-${orderId}`); if (el) el.value = ''; return; }
  try { await api(`/api/product-returns/order/${encodeURIComponent(orderId)}/status`, { method: 'POST', body: JSON.stringify({ status }) }); await loadReturnsAndRefunds(); showReturnProductTab(status); showToast(`${orderId}: ${label} saved.`); }
  catch (err) { showToast(err.message, true); const el = document.getElementById(`return-order-action-${orderId}`); if (el) el.value = ''; }
}
async function loadReturnStockSettlement(source = 'CUSTOMER') {
  if (typeof source === 'boolean') source = source ? 'IN_HOUSE' : 'CUSTOMER';
  const wrap = document.getElementById('returnProductsList'); if (!wrap) return;
  wrap.innerHTML = '<p class="muted">Loading return stock settlement...</p>';
  try {
    const d = await api(`/api/product-returns/settlement?source=${encodeURIComponent(source)}`);
    const rows = d.orders || [], summary = d.warehouses || [], canSettle = d.canSettle === true;
    const admin = currentFulfillmentPanel() === 'admin';
    const summaryHtml = `<h3>Warehouse-wise Return Stock Settlement Summary</h3>${summary.length ? `<div class="table-wrap mt-8"><table><thead><tr><th>Warehouse</th><th>Total Return Orders</th><th>Pending Settlement</th><th>Completed Settlement</th>${admin?'<th>Profit Reversed</th>':''}</tr></thead><tbody>${summary.map(w=>`<tr><td><strong>${w.warehouseName}</strong><br><small>${w.warehouseId}</small></td><td>${w.totalOrders}</td><td>${w.pendingOrders}</td><td>${w.settledOrders}</td>${admin?`<td>₹${Number(w.settledProfitReversed||0).toFixed(2)}</td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="muted">No warehouse return settlement records.</p>'}`;
    const controls = canSettle ? `<div class="card subcard mt-16" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" onchange="toggleReturnSettlementMarkAll(this)"> Mark All</label><button type="button" id="returnSettlementBtn" class="btn primary hidden" onclick="completeReturnStockSettlement('${source}')">Settlement</button><span class="muted">Pending confirmed returns mark karke Settlement karein.</span></div>` : '';
    const detail = rows.length ? `<div class="table-wrap mt-8"><table><thead><tr>${canSettle?'<th>Mark</th>':''}<th>Order ID</th><th>Warehouse</th><th>Customer</th><th>Returned Products / Quantity</th><th>Refund Amount</th>${admin?'<th>Profit Reversal</th>':''}<th>Settlement Status</th><th>Settlement Details</th></tr></thead><tbody>${rows.map(o=>{const products=(o.products||[]).map(x=>`${x.productName} × ${x.qty} ${x.unitLabel||''}`).join('<br>')||'-';const details=(o.settlementDetails||[]).map(x=>`${x.productName}: ${x.qty} ${x.unit}`).join('<br>');return `<tr>${canSettle?`<td>${o.settled?'—':`<input type="checkbox" class="return-settlement-mark" value="${o.orderId}" onchange="refreshReturnSettlementButton()">`}</td>`:''}<td><strong>${o.orderId}</strong></td><td>${o.warehouseName||o.warehouseId}</td><td>${o.customerName||'-'}</td><td>${products}</td><td>₹${Number(o.amount||0).toFixed(2)}</td>${admin?`<td>₹${Number(o.profitReversed||0).toFixed(2)}</td>`:''}<td>${o.settled?'<span class="pill" style="background:#ecfdf3;color:#067647">SETTLED</span>':'<span class="pill" style="background:#fffaeb;color:#b54708">PENDING</span>'}${o.settledAt?`<br><small>${new Date(o.settledAt).toLocaleString()}</small>`:''}</td><td>${details||(o.settled?'Stock restored':'Not settled yet')}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="muted mt-12">No confirmed return orders available for stock settlement.</p>';
    wrap.innerHTML = summaryHtml + controls + `<h3 class="mt-16">${source === 'INSIDE' ? 'All Inside Complete Return Stock Settlement Details' : source === 'IN_HOUSE' ? 'In house Complete Return Stock Settlement Details' : 'Complete Return Stock Settlement Details'}</h3>` + detail;
  } catch(err) { wrap.innerHTML = `<p class="error-text">${err.message}</p>`; }
}
function toggleReturnSettlementMarkAll(master){document.querySelectorAll('.return-settlement-mark').forEach(b=>b.checked=!!master.checked);refreshReturnSettlementButton();}
function refreshReturnSettlementButton(){const b=document.getElementById('returnSettlementBtn');if(b)b.classList.toggle('hidden',!document.querySelector('.return-settlement-mark:checked'));}
async function completeReturnStockSettlement(source = 'CUSTOMER'){
  if (typeof source === 'boolean') source = source ? 'IN_HOUSE' : 'CUSTOMER';const ids=[...document.querySelectorAll('.return-settlement-mark:checked')].map(b=>b.value);if(!ids.length)return showToast('Please mark at least one pending return order.',true);if(!confirm(`${ids.length} returned order(s) ka warehouse stock restore karke profit reversal settlement complete karna hai?`))return;const btn=document.getElementById('returnSettlementBtn');if(btn){btn.disabled=true;btn.textContent='Settling...';}try{const d=await api('/api/product-returns/settlement',{method:'POST',body:JSON.stringify({orderIds:ids,source})});await Promise.all([loadProducts(),loadReturnsAndRefunds(),loadReturnStockSettlement(source)]);showToast(`Return settlement complete: ${(d.completed||[]).length} order(s).${(d.skipped||[]).length?` ${(d.skipped||[]).length} skipped.`:''}`);}catch(err){showToast(err.message,true);}finally{if(btn){btn.disabled=false;btn.textContent='Settlement';}}}
function calculateProductReplacementLastDate(deliveredAt, replacementTime) {
  if (!deliveredAt || !replacementTime) return '-';
  const match = String(replacementTime).trim().match(/(\d+(?:\.\d+)?)\s*(days?|weeks?|months?|years?)/i);
  if (!match) return '-';
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount < 0) return '-';
  const date = new Date(deliveredAt);
  if (Number.isNaN(date.getTime())) return '-';
  const unit = match[2].toLowerCase();
  if (unit.startsWith('day')) date.setDate(date.getDate() + amount);
  else if (unit.startsWith('week')) date.setDate(date.getDate() + amount * 7);
  else if (unit.startsWith('month')) date.setMonth(date.getMonth() + amount);
  else if (unit.startsWith('year')) date.setFullYear(date.getFullYear() + amount);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
}

async function openReturnProductsForOrder(orderId) {
  const order = fulfillmentOrdersCache.find(o => String(o.id) === String(orderId));
  if (!order || order.fulfillmentStage !== 'DP_DELIVERED' || !['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(currentFulfillmentPanel())) return;
  try {
    const bankData = await api(`/api/orders/${encodeURIComponent(orderId)}/refund-bank-details`);
    const d = bankData.bankDetails || {};
    const details = d.ifsc ? `<div class="card subcard mt-8"><h3>Customer Refund Bank Account</h3><p>Account Holder: <strong>${d.accountHolderName || '-'}</strong></p><p>Account Number: <strong>${d.accountNumber || '-'}</strong></p><p>Bank: ${d.bankName || '-'} · Branch: ${d.branchName || '-'}</p><p>IFSC: ${d.ifsc || '-'}</p><p class="pill">${bankData.confirmed ? 'Bank details confirmed' : 'Confirmation required'}</p>${bankData.confirmed ? '' : `<button class="btn small primary mt-8" onclick="confirmCustomerRefundBankDetails('${orderId}')">Confirm Bank Details</button>`}</div>` : '<p class="error-text">Customer ne abhi refund bank details save nahi ki hain.</p>';
    const confirmed = !!bankData.confirmed;
    let html = '';
    if (confirmed) {
      const data = await api('/api/product-returns');
      state.productReturnsCache = data.returns || [];
      const existing = new Set(state.productReturnsCache.filter(r => r.orderId === orderId).map(r => Number(r.itemIndex)));
      html = (order.items || []).map((item,index)=>{const ordered=Number(item.qty||0);const returned=existing.has(index);return `<tr${returned?' style="background:#fee2e2;"':''}><td>${item.name||item.productName||item.productId||'-'}</td><td>${item.productId||'-'}</td><td>${ordered} ${item.unitLabel||''}</td><td>₹${Number(item.lineTotal||0).toFixed(2)}</td><td>${item.replacementTime||'-'}</td><td>${calculateProductReplacementLastDate(order.deliveredAt,item.replacementTime)}</td><td>${returned?'<span class="pill">Already Returned</span>':`<input id="return-qty-${index}" type="number" min="0.001" max="${ordered}" step="any" value="${ordered}" style="width:90px"><button class="btn small primary" onclick="markOrderProductReturn('${orderId}','${String(item.productId||'').replace(/'/g,"\\'")}',${index},document.getElementById('return-qty-${index}').value)">RETURN</button>`}</td></tr>`;}).join('');
    }
    let modal=document.getElementById('returnProductOrderModal');if(!modal){modal=document.createElement('div');modal.id='returnProductOrderModal';modal.style.cssText='position:fixed;inset:0;background:#0008;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';document.body.appendChild(modal);}
    const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt).toLocaleString('en-IN',{dateStyle:'full',timeStyle:'medium'}) : 'Not available';
    modal.innerHTML=`<div class="card" style="width:min(900px,100%);max-height:85vh;overflow:auto"><div class="flex-between"><h2>RETURN PRODUCT — ${orderId}</h2><button class="btn" onclick="document.getElementById('returnProductOrderModal').remove()">Close</button></div><p>Customer: ${order.customerName||'-'}</p>${details}${confirmed?`<h3 class="mt-12">Successfully Delivered Date &amp; Time: ${deliveredDate}</h3><h3 class="mt-12">Return Products</h3><div class="table-wrap"><table><thead><tr><th>Product</th><th>Product ID</th><th>Ordered Qty</th><th>Amount</th><th>Product Replacement Time</th><th>Products Replacement Last Date</th><th>Return Action</th></tr></thead><tbody>${html}</tbody></table></div>`:''}</div>`;
  } catch(err){showToast(err.message,true);}
}
async function openWarehouseReturnProductDetails(orderId) {
  if (currentFulfillmentPanel() !== 'warehouse_admin') return;
  try {
    if (!fulfillmentOrdersCache.length) { const data = await api('/api/orders/scoped'); fulfillmentOrdersCache = data.orders || []; }
    const order = fulfillmentOrdersCache.find(o => String(o.id) === String(orderId));
    if (!order) { showToast('Order details nahi mile.', true); return; }
    const returns = await api('/api/product-returns');
    const orderReturns = (returns.returns || []).filter(r => String(r.orderId) === String(orderId));
    const first = orderReturns[0] || {};
    const bank = first.refundBankDetailsSnapshot || {};
    const returnedIndexes = new Set(orderReturns.filter(r => r.returnType !== 'IN_HOUSE' && Number(r.itemIndex) >= 0).map(r => Number(r.itemIndex)));
    const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt).toLocaleString('en-IN',{dateStyle:'full',timeStyle:'medium'}) : 'Not available';
    const products = (order.items || []).map((item,index) => `<tr${returnedIndexes.has(index) ? ' style="background:#fee2e2;"' : ''}><td>${item.name || item.productName || item.productId || '-'}</td><td>${item.productId || '-'}</td><td>${Number(item.qty || 0)} ${item.unitLabel || ''}</td><td>₹${Number(item.lineTotal || 0).toFixed(2)}</td><td>${item.replacementTime || '-'}</td><td>${calculateProductReplacementLastDate(order.deliveredAt,item.replacementTime)}</td></tr>`).join('');
    let modal = document.getElementById('returnProductOrderModal');
    if (!modal) { modal = document.createElement('div'); modal.id='returnProductOrderModal'; modal.style.cssText='position:fixed;inset:0;background:#0008;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px'; document.body.appendChild(modal); }
    modal.innerHTML = `<div class="card" style="width:min(900px,100%);max-height:85vh;overflow:auto"><div class="flex-between"><h2>RETURN PRODUCT — ${orderId}</h2><button class="btn" onclick="document.getElementById('returnProductOrderModal').remove()">Close</button></div><p>Customer: ${order.customerName || first.customerName || '-'}</p><div class="card subcard mt-8"><h3>Customer Refund Bank Account</h3><p>Account Holder: <strong>${bank.accountHolderName || '-'}</strong></p><p>Account Number: <strong>${bank.accountNumber || '-'}</strong></p><p>Bank: ${bank.bankName || '-'} · Branch: ${bank.branchName || '-'}</p><p>IFSC: ${bank.ifsc || '-'}</p></div><h3 class="mt-12">Successfully Delivered Date &amp; Time: ${deliveredDate}</h3><h3 class="mt-12">Return Products</h3><div class="table-wrap"><table><thead><tr><th>Product</th><th>Product ID</th><th>Ordered Qty</th><th>Amount</th><th>Product Replacement Time</th><th>Products Replacement Last Date</th></tr></thead><tbody>${products || '<tr><td colspan="6">No product details available.</td></tr>'}</tbody></table></div></div>`;
  } catch (err) { showToast(err.message, true); }
}
async function confirmCustomerRefundBankDetails(orderId){if(!confirm('Customer ke refund bank account details verify karke confirm karein?'))return;try{await api(`/api/orders/${encodeURIComponent(orderId)}/confirm-refund-bank-details`,{method:'POST'});showToast('Customer bank details confirmed.');await openReturnProductsForOrder(orderId);}catch(err){showToast(err.message,true);}}
async function markOrderProductReturn(orderId, productId, itemIndex, selectedQty) {
  const order = fulfillmentOrdersCache.find(o => String(o.id) === String(orderId));
  const qty = Number(selectedQty ?? order?.items?.[itemIndex]?.qty ?? 0);
  if (!confirm(`${qty} quantity ko Return Product folder mein bhejna hai?`)) return;
  try { await api(`/api/orders/${encodeURIComponent(orderId)}/return-products`, { method: 'POST', body: JSON.stringify({ productId, itemIndex, qty }) }); showToast('Product Return Product folder mein chala gaya.'); await openReturnProductsForOrder(orderId); }
  catch (err) { showToast(err.message, true); }
}

async function handleCreateReturn(e) {
  e.preventDefault();
  await api('/api/returns', { method: 'POST', body: JSON.stringify({ orderId: document.getElementById('retOrderId').value, customerName: document.getElementById('retCustName').value, productName: document.getElementById('retProdName').value, qty: document.getElementById('retQty').value, reason: document.getElementById('retReason').value, refundAmount: Number(document.getElementById('retRefundAmt').value || 0) }) });
  e.target.reset(); await loadReturnsAndRefunds(); showToast('Return added');
}
async function loadWarehouseDeliveryBoys() {
  try {
    const d = await api('/api/warehouse-delivery-boys');
    state.warehouseDeliveryBoys = d.deliveryBoys || [];
    document.getElementById('warehouseDeliveryBoysList').innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Mobile</th></tr></thead><tbody>${state.warehouseDeliveryBoys.map((b) => `<tr><td>${b.id}</td><td>${b.name}</td><td>${b.mobile}</td></tr>`).join('')}</tbody></table>`;
  } catch (_) {}
}
async function handleAddWarehouseDeliveryBoy(e) {
  e.preventDefault();
  await api('/api/warehouse-delivery-boys', { method: 'POST', body: JSON.stringify({ name: document.getElementById('whdbName').value, mobile: document.getElementById('whdbMobile').value, warehouseId: document.getElementById('whdbWarehouse').value, vehicle: document.getElementById('whdbVehicle').value }) });
  e.target.reset(); await loadWarehouseDeliveryBoys(); showToast('Added');
}
async function handleAddProduct(e) {
  e.preventDefault();
  for (const entry of state.purchaseEntries) {
    const minQty = Number(entry.minQty ?? 1) * (entry.unitMode === 'weight' && entry.minQtyUnit === 'kg' ? 1000 : 1);
    const maxQty = entry.maxQty === '' || entry.maxQty === null || entry.maxQty === undefined ? Infinity : Number(entry.maxQty) * (entry.unitMode === 'weight' && entry.maxQtyUnit === 'kg' ? 1000 : 1);
    if (!Number.isFinite(minQty) || minQty < 0 || (Number.isFinite(maxQty) && maxQty < minQty)) return showToast('Maximum quantity minimum quantity se kam nahi ho sakti.', true);
  }
  if (!state.selectedAddWarehouseIds.length) return showToast('Kam se kam 1 warehouse select karein.', true);
  const varSel = document.getElementById('prodVariety');
  const varietyId = varSel?.value || '';
  const varietyName = varSel?.selectedOptions?.[0]?.textContent || '';
  await api('/api/products', {
    method: 'POST',
    body: JSON.stringify({
      name: document.getElementById('prodName').value.trim(),
      code: document.getElementById('prodCode').value.trim(),
      category: document.getElementById('prodCategory').value,
      varietyId,
      variety: varietyName,
      step: document.getElementById('prodStep')?.value || '',
      size: document.getElementById('prodSize')?.value.trim() || '',
      sticker: document.getElementById('prodSticker')?.value || '',
      priceLabel: document.getElementById('prodPriceLabel')?.value || 'MRP',
      priceCrossed: Boolean(document.getElementById('prodPriceCrossed')?.checked),
      replacementTime: document.getElementById('prodReplacementTime')?.value.trim() || '',
      images: (state.pendingProductPhotos && state.pendingProductPhotos.length)
        ? state.pendingProductPhotos
        : (state.pendingProductPhoto ? [state.pendingProductPhoto] : []),
      image: (state.pendingProductPhotos && state.pendingProductPhotos[0]) || state.pendingProductPhoto || '',
      warehouseIds: state.selectedAddWarehouseIds,
      warehouseId: state.selectedAddWarehouseIds[0],
      purchaseEntries: state.purchaseEntries
    })
  });
  e.target.reset();
  clearProductPhoto('add');
  resetPurchaseEntries();
  populateProductVarietySelect('prodCategory', 'prodVariety', 'prodStep');
  state.selectedAddWarehouseIds = state.warehouses[0] ? [state.warehouses[0].id] : [];
  renderWarehouseMultiPicker('add');
  await loadProducts();
  navigateTo('admin_all_products');
  showToast('Product saved with selected warehouses!');
}
function renderCustomersTable() {
  const wrap = document.getElementById('customersList');
  if (!wrap) return;
  const list = state.customersCache || [];
  wrap.innerHTML = list.length
    ? `<table><thead><tr><th>Code</th><th>Name</th><th>Mobile</th><th>City</th><th>WH</th><th>DP</th></tr></thead><tbody>${list.map((c) => `<tr><td>${c.customerCode || c.id}</td><td>${c.name}</td><td>${c.mobile}</td><td>${c.city || '-'}</td><td>${c.warehouseId || '-'}</td><td>${c.partnerId || '-'}</td></tr>`).join('')}</tbody></table>`
    : '<p>No customers found.</p>';
}
async function handleAddCustomer(e) {
  e.preventDefault();
  try {
    await api('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('custName').value.trim(),
        mobile: document.getElementById('custMobile').value.trim(),
        altMobile: document.getElementById('custAltMobile').value.trim(),
        email: document.getElementById('custEmail')?.value.trim() || '',
        address: document.getElementById('custAddress').value.trim(),
        landmark: document.getElementById('custLandmark').value.trim(),
        city: document.getElementById('custCity').value.trim(),
        state: document.getElementById('custState').value.trim(),
        pincode: document.getElementById('custPincode').value.trim(),
        partnerId: ['delivery_partner', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'].includes(state.viewingPanel) ? '' : document.getElementById('custPartnerId').value.trim(),
        warehouseId: ['delivery_partner', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'].includes(state.viewingPanel) ? '' : document.getElementById('custWarehouseId').value.trim(),
        customerCode: document.getElementById('custCode').value.trim(),
        userId: document.getElementById('custUserId').value.trim(),
        password: document.getElementById('custPassword').value
      })
    });
    e.target.reset();
    await loadCustomers();
    renderCustomersTable();
    renderPrimaryNav();
    renderDashboardMenuCards();
    showToast('Customer saved!');
  } catch (err) { showToast(err.message, true); }
}
async function handleAddWarehouse(e) {
  e.preventDefault();
  try {
    const res = await api('/api/warehouses', {
      method: 'POST',
      body: JSON.stringify({
        firmName: document.getElementById('whFirmName').value.trim(),
        adminName: document.getElementById('whAdminName').value.trim(),
        email: document.getElementById('whEmail').value.trim(),
        mobile: document.getElementById('whMobile').value.trim(),
        altMobile: document.getElementById('whAltMobile').value.trim(),
        address: document.getElementById('whAddress').value.trim(),
        landmark: document.getElementById('whLandmark').value.trim(),
        city: document.getElementById('whCity').value.trim(),
        state: document.getElementById('whState').value.trim(),
        pincode: document.getElementById('whPincode').value.trim(),
        id: document.getElementById('whCreateId').value.trim(),
        userId: document.getElementById('whUserId').value.trim(),
        password: document.getElementById('whPassword').value
      })
    });
    state.warehouses = res.warehouses || state.warehouses;
    e.target.reset();
    populateIdSuggestions();
    renderWarehousesTable();
    renderPrimaryNav();
    renderDashboardMenuCards();
    showToast('Warehouse saved!');
  } catch (err) { showToast(err.message, true); }
}
async function handleAddDeliveryPartner(e) {
  e.preventDefault();
  try {
    const res = await api('/api/delivery-partners', {
      method: 'POST',
      body: JSON.stringify({
        firmName: document.getElementById('dpFirmName').value.trim(),
        name: document.getElementById('dpName').value.trim(),
        email: document.getElementById('dpEmail').value.trim(),
        mobile: document.getElementById('dpMobile').value.trim(),
        altMobile: document.getElementById('dpAltMobile').value.trim(),
        address: document.getElementById('dpAddress').value.trim(),
        landmark: document.getElementById('dpLandmark').value.trim(),
        city: document.getElementById('dpCity').value.trim(),
        state: document.getElementById('dpState').value.trim(),
        pincode: document.getElementById('dpPincode').value.trim(),
        id: document.getElementById('dpCreateId').value.trim(),
        userId: document.getElementById('dpUserId').value.trim(),
        password: document.getElementById('dpPassword').value
      })
    });
    state.deliveryPartners = res.deliveryPartners || state.deliveryPartners;
    e.target.reset();
    populateIdSuggestions();
    renderPartnersTable();
    renderPrimaryNav();
    renderDashboardMenuCards();
    showToast('Delivery partner saved!');
  } catch (err) { showToast(err.message, true); }
}
async function addToCart(id) { await api('/api/cart/add', { method: 'POST', body: JSON.stringify({ productId: id, qty: Number(document.getElementById(`buyQty_${id}`)?.value || 1) }) }); await loadCart(); showToast('Added'); }
function getCartProductById(productId) {
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  return all.find((x) => x.id === productId);
}

async function updateCartItemQty(productId, qty) {
  try {
    await api('/api/cart/update', { method: 'POST', body: JSON.stringify({ productId, qty }) });
    await loadCart();
  } catch (err) { showToast(err.message, true); }
}

async function updateCartPieceQty(productId, currentQty, delta) {
  const next = Math.max(1, Number(currentQty || 1) + delta);
  await updateCartItemQty(productId, next);
}

async function removeFromCart(productId) {
  try {
    await api('/api/cart/remove', { method: 'POST', body: JSON.stringify({ productId }) });
    showToast('Removed from cart');
    await loadCart();
  } catch (err) { showToast(err.message, true); }
}

function toggleCartWeightEditor(productId, currentGrams) {
  const box = document.getElementById(`cartWeightEditor_${productId}`);
  if (!box) return;
  const isHidden = box.classList.contains('hidden');
  box.classList.toggle('hidden', !isHidden);
  if (isHidden) {
    const kgEl = document.getElementById(`cartKg_${productId}`);
    const gEl = document.getElementById(`cartG_${productId}`);
    const totalG = Math.max(0, Number(currentGrams || 0));
    if (kgEl) kgEl.value = Math.floor(totalG / 1000);
    if (gEl) gEl.value = totalG % 1000;
    onCartWeightInput(productId);
  }
}

function onCartWeightInput(productId) {
  const kgEl = document.getElementById(`cartKg_${productId}`);
  const gEl = document.getElementById(`cartG_${productId}`);
  const amtEl = document.getElementById(`cartAmt_${productId}`);
  const slabEl = document.getElementById(`cartEditSlab_${productId}`);
  const prod = getCartProductById(productId);
  if (!kgEl || !gEl || !amtEl || !prod) return;
  if (gEl.value !== '' && Number(gEl.value) > 999) gEl.value = 999;
  const totalGrams = Math.max(0, Number(kgEl.value || 0) * 1000 + Number(gEl.value || 0));
  const calc = calculateProductAmount(prod, totalGrams);
  const limits = getProductQuantityLimits(prod);
  amtEl.value = totalGrams === 0 ? '₹0' : (totalGrams < limits.min ? `Min ${limits.min}g` : (totalGrams > limits.max ? `Max ${limits.max}g` : `₹${calc.amount}`));
  if (slabEl) slabEl.textContent = totalGrams < limits.min ? `Minimum ${limits.min}g required` : (totalGrams > limits.max ? `Maximum ${limits.max}g allowed` : `Slab: ${calc.rateLabel}`);
}

async function confirmCartWeightEdit(productId) {
  const kg = Number(document.getElementById(`cartKg_${productId}`)?.value || 0);
  const g = Number(document.getElementById(`cartG_${productId}`)?.value || 0);
  const totalGrams = Math.round(kg * 1000 + g);
  const limits = getProductQuantityLimits(getCartProductById(productId));
  if (totalGrams < limits.min) return showToast(`Minimum quantity is ${limits.min}g`, true);
  if (totalGrams > limits.max) return showToast(`Maximum quantity is ${limits.max}g`, true);
  await updateCartItemQty(productId, totalGrams);
  showToast('Quantity updated');
}

async function loadCart() {
  try {
    const d = await api('/api/cart');
    const items = d.items || [];
    state.cartCount = items.length;
    const nextMap = {};
    items.forEach((it) => { if (it && it.productId) nextMap[it.productId] = it; });
    state.cartItemsMap = nextMap;
    syncCustomerProductListQuantities();
    updateCustomerFloatingCart();
    document.getElementById('cartTotalLabel').textContent = `Total: ₹${d.grandTotal}`;

    let itemsTotal = 0;
    let mrpTotal = 0;
    let hasMrpCompare = false;

    const cardsHtml = items.map((i) => {
      const safeId = String(i.productId || '').replace(/'/g, "\\'");
      const isWeight = i.unitMode === 'weight';
      const prod = getCartProductById(i.productId) || {};
      const lineTotal = Number(i.lineTotal || 0);
      itemsTotal += lineTotal;

      const qtyNum = Number(i.qty || 1);
      const unitMrp = Number(prod.mrp || 0);
      const lineMrp = !isWeight && unitMrp > 0 ? Math.round(unitMrp * qtyNum * 100) / 100 : 0;
      if (lineMrp > lineTotal) {
        mrpTotal += lineMrp;
        hasMrpCompare = true;
      } else {
        mrpTotal += lineTotal;
      }

      const imgSrc = (Array.isArray(prod.images) && prod.images[0]) || prod.image || '';
      const initials = String(i.name || '?').trim().slice(0, 2).toUpperCase();
      const thumbHtml = imgSrc
        ? `<img src="${imgSrc}" alt="${i.name}" />`
        : `<span>${initials}</span>`;

      const slabHtml = i.slabLabel
        ? `<span class="cart-slab-badge">Slab: ${i.slabLabel}</span>`
        : '';
      const sizeHtml = prod.size
        ? `<div class="cart-row-meta">Size: ${prod.size}</div>`
        : '';

      const weightEditorHtml = isWeight ? `
        <div id="cartWeightEditor_${i.productId}" class="cart-weight-editor hidden">
          <div id="cartEditSlab_${i.productId}" class="muted" style="font-weight:700;"></div>
          <div class="cust-weight-3box" style="margin-bottom:0;">
            <label>Kg<input type="number" id="cartKg_${i.productId}" min="0" step="1" value="${Math.floor(Number(i.qty || 0) / 1000)}" oninput="onCartWeightInput('${safeId}')" /></label>
            <label>Gram<input type="number" id="cartG_${i.productId}" min="0" max="999" step="1" value="${Number(i.qty || 0) % 1000}" oninput="onCartWeightInput('${safeId}')" /></label>
            <label>Amount<input type="text" id="cartAmt_${i.productId}" class="cust-amt-readonly" readonly tabindex="-1" value="₹${i.lineTotal}" /></label>
          </div>
          <button type="button" class="btn small primary" style="width:100%;" onclick="confirmCartWeightEdit('${safeId}')">Confirm Add</button>
        </div>` : '';

      const stepperHtml = isWeight
        ? `<div class="cart-green-stepper">
            <button type="button" onclick="toggleCartWeightEditor('${safeId}', ${Number(i.qty || 0)})">−</button>
            <span>${i.unitLabel}</span>
            <button type="button" onclick="toggleCartWeightEditor('${safeId}', ${Number(i.qty || 0)})">+</button>
          </div>`
        : `<div class="cart-green-stepper">
            <button type="button" onclick="updateCartPieceQty('${safeId}', ${Number(i.qty || 1)}, -1)">−</button>
            <span>${Number(i.qty || 1)}</span>
            <button type="button" onclick="updateCartPieceQty('${safeId}', ${Number(i.qty || 1)}, 1)">+</button>
          </div>`;

      const strikePriceHtml = lineMrp > lineTotal
        ? `<span class="cart-row-strike">₹${lineMrp}</span>`
        : '';

      return `
        <div class="cart-row-card">
          <button type="button" class="cart-row-remove" title="Remove" onclick="removeFromCart('${safeId}')">×</button>
          <div class="cart-row-thumb">${thumbHtml}</div>
          <div class="cart-row-body">
            <div class="cart-row-title">${i.name}</div>
            <div class="cart-row-meta">${i.unitLabel}</div>
            ${sizeHtml}
            ${slabHtml}
            <div class="cart-row-links">
              <button type="button" class="cart-dashed-link" onclick="openProductFullScreen('${safeId}')">View details</button>
              ${isWeight ? `<button type="button" class="cart-dashed-link" onclick="toggleCartWeightEditor('${safeId}', ${Number(i.qty || 0)})">Edit weight</button>` : ''}
            </div>
          </div>
          <div class="cart-row-right">
            ${stepperHtml}
            <div class="cart-row-price-wrap">
              ${strikePriceHtml}
              <span class="cart-row-price">₹${lineTotal}</span>
            </div>
          </div>
          ${weightEditorHtml ? `<div class="cart-row-editor-wrap">${weightEditorHtml}</div>` : ''}
        </div>`;
    }).join('');

    document.getElementById('cartItems').innerHTML = items.length
      ? `<div class="cart-items-card-list">${cardsHtml}</div>`
      : '<p>Cart is empty.</p>';
    document.querySelectorAll('input[name="customerDeliveryOption"]').forEach(el => { el.checked = el.value === state.selectedDeliveryOption; });
    const chargeLabel = document.getElementById('customerHomeDeliveryChargeLabel');
    if (chargeLabel) chargeLabel.textContent = `₹${Number(state.homeDeliveryCharge || 0)}`;
    const placeOrderButton = document.getElementById('btnPlaceCustomerOrder');
    if (placeOrderButton) placeOrderButton.disabled = !state.selectedDeliveryOption;

    const deliveryCharge = state.selectedDeliveryOption === 'HOME_DELIVERY' ? Number(state.homeDeliveryCharge || 0) : 0;
    const handlingCharge = Number(document.getElementById('payTaxAmount')?.value || 0);
    const grandTotal = Math.round((itemsTotal + deliveryCharge + handlingCharge) * 100) / 100;
    const savedAmt = Math.max(0, Math.round((mrpTotal - itemsTotal) * 100) / 100);

    const savedBadge = document.getElementById('cartBillSavedBadge');
    const mrpEl = document.getElementById('cartBillMrpTotal');
    const itemsEl = document.getElementById('cartBillItemsTotal');
    const delStrike = document.getElementById('cartBillDeliveryStrike');
    const delVal = document.getElementById('cartBillDeliveryVal');
    const handVal = document.getElementById('cartBillHandlingVal');
    const grandEl = document.getElementById('cartBillGrandTotal');

    if (itemsEl) itemsEl.textContent = `₹${itemsTotal}`;
    if (savedBadge) {
      savedBadge.textContent = `Saved ₹${savedAmt}`;
      savedBadge.classList.toggle('hidden', !(hasMrpCompare && savedAmt > 0));
    }
    if (mrpEl) {
      mrpEl.textContent = `₹${mrpTotal}`;
      mrpEl.classList.toggle('hidden', !(hasMrpCompare && savedAmt > 0));
    }
    if (delStrike) delStrike.classList.toggle('hidden', deliveryCharge > 0);
    if (delVal) {
      delVal.textContent = deliveryCharge > 0 ? `₹${deliveryCharge}` : 'FREE';
    }
    if (handVal) handVal.textContent = `₹${handlingCharge}`;
    if (grandEl) grandEl.textContent = `₹${grandTotal}`;

    renderPrimaryNav();
  } catch (_) {}
}
async function handleCheckout() { await api('/api/cart/checkout', { method: 'POST', body: JSON.stringify({}) }); await Promise.all([loadProducts(), loadCart(), loadOrders()]); navigateTo('orders'); showToast('Order placed!'); }
async function loadOrders() {
  try {
    const d = await api('/api/orders');
    const list = d.orders || [];
    const wrap = document.getElementById('ordersList');
    if (!wrap) return;
    wrap.innerHTML = list.length
      ? `<table><thead><tr><th>Order ID</th><th>Customer</th><th>Connected WH / DP</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>${list.map((o) => {
          const itemsStr = (o.items || []).map((i) => `${i.name} (${i.qty})`).join(', ') || '-';
          return `<tr>
            <td><strong>${o.id}</strong></td>
            <td>${o.customerName || '-'}</td>
            <td><small>WH: ${o.warehouseName || o.warehouseId || '-'}<br>DP: ${o.partnerName || o.partnerId || '-'}</small></td>
            <td><small>${itemsStr}</small></td>
            <td><strong>₹${o.totalAmount ?? 0}</strong></td>
            <td><span class="pill" style="margin:0;">${o.status || 'CONFIRMED'}</span></td>
          </tr>`;
        }).join('')}</tbody></table>`
      : '<p class="muted">No orders yet.</p>';
  } catch (_) {}
}
async function loadCustomers() { try { const d = await api('/api/customers'); state.customersCache = d.customers || []; renderCustomersTable(); } catch (_) {} }
async function loadAdminCredentials() { const d = await api('/api/admin/credentials'); state.adminCredentialsCache = d.credentials || []; renderAdminCredentialsTable(); }
async function saveAdminHomeDeliveryCharge() {
  try {
    const amount = Number(document.getElementById('adminHomeDeliveryCharge')?.value);
    if (!Number.isFinite(amount) || amount < 0) return showToast('Please enter a valid delivery charge.', true);
    const result = await api('/api/admin/delivery-charge', { method: 'PUT', body: JSON.stringify({ homeDeliveryCharge: amount }) });
    state.homeDeliveryCharge = Number(result.homeDeliveryCharge || 0);
    const label = document.getElementById('customerHomeDeliveryChargeLabel');
    if (label) label.textContent = `₹${state.homeDeliveryCharge}`;
    showToast('Home delivery charge saved.');
  } catch (err) { showToast(err.message, true); }
}

function selectCustomerDeliveryOption(option) {
  if (!['PARTNER_PICKUP', 'HOME_DELIVERY'].includes(option)) return;
  state.selectedDeliveryOption = option;
  const charge = option === 'HOME_DELIVERY' ? Number(state.homeDeliveryCharge || 0) : 0;
  const deliveryValue = document.getElementById('cartBillDeliveryVal');
  if (deliveryValue) deliveryValue.textContent = charge > 0 ? `₹${charge}` : 'FREE';
  const grand = document.getElementById('cartBillGrandTotal');
  if (grand) {
    const items = Object.values(state.cartItemsMap || {}).reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
    const tax = Number(document.getElementById('payTaxAmount')?.value || 0);
    grand.textContent = `₹${Math.round((items + charge + tax) * 100) / 100}`;
  }
  const place = document.getElementById('btnPlaceCustomerOrder');
  if (place) place.disabled = false;
}

function toggleAdminCredPasswordVisibility() { state.showAdminCredPasswords = !state.showAdminCredPasswords; renderAdminCredentialsTable(); }
function renderAdminCredentialsTable() {
  const wrap = document.getElementById('adminCredentialsTableWrap');
  if (!wrap) return;
  const q = String(document.getElementById('adminCredSearchInput')?.value || '').trim().toLowerCase();
  const list = (state.adminCredentialsCache || []).filter((c) => {
    if (!q) return true;
    return `${c.name || ''} ${c.role || ''} ${c.userId || ''} ${c.email || ''} ${c.mobile || ''}`.toLowerCase().includes(q);
  });
  wrap.innerHTML = `<table><thead><tr>
    <th>Name</th><th>Staff ID</th><th>Role</th><th>User ID</th><th>Password</th><th>Actions</th>
  </tr></thead><tbody>${list.map((c) => {
    const safeId = String(c.id).replace(/'/g, "\\'");
    const safeName = String(c.name || '').replace(/'/g, "\\'");
    const pw = state.showAdminCredPasswords ? (c.password || '') : '••••••';
    return `<tr>
      <td><strong>${c.name}</strong><br><small class="muted">${c.mobile || ''} ${c.email ? '• ' + c.email : ''}</small></td>
      <td><code>${c.staffId || '-'}</code></td>
      <td><span class="pill" style="margin:0;">${c.role}</span></td>
      <td><code>${c.userId || '-'}</code></td>
      <td><code>${pw}</code></td>
      <td>
        <button type="button" class="btn small warn" onclick="openAdminEditCred('${safeId}')">Edit ID/Pass</button>
        ${c.role !== 'admin' ? `<button type="button" class="btn small danger" onclick="handleAdminDeleteCredential('${safeId}', '${safeName}')">Delete</button>` : ''}
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
}
function cancelAdminEditCredential() { document.getElementById('adminEditCredBox')?.classList.add('hidden'); }
function triggerJsonDownload(filename, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}
function buildCompleteBackupPayload(snapshotName = '') {
  const store = state.adminBackupStore && typeof state.adminBackupStore === 'object'
    ? state.adminBackupStore
    : {};
  const payload = {
    app: 'OmniCart',
    backupVersion: 2,
    exportedAt: new Date().toISOString(),
    snapshotName: snapshotName || undefined,
    store: {
      users: Array.isArray(store.users) ? store.users : [],
      loginCredentials: Array.isArray(store.loginCredentials) ? store.loginCredentials : (Array.isArray(store.users) ? store.users : []),
      warehouses: Array.isArray(store.warehouses) ? store.warehouses : (state.warehouses || []),
      deliveryPartners: Array.isArray(store.deliveryPartners) ? store.deliveryPartners : (state.deliveryPartners || []),
      customers: Array.isArray(store.customers) ? store.customers : (state.customers || []),
      headings: Array.isArray(store.headings) ? store.headings : (state.headings || []),
      headCategories: Array.isArray(store.headCategories) ? store.headCategories : (state.headCategories || []),
      categories: Array.isArray(store.categories) ? store.categories : (state.categories || []),
      globalStepsPool: Array.isArray(store.globalStepsPool) ? store.globalStepsPool : (state.globalStepsPool || []),
      products: Array.isArray(store.products) ? store.products : (state.productData?.globalAllProducts || state.productData?.allProducts || []),
      transfers: Array.isArray(store.transfers) ? store.transfers : (state.transfers || []),
      orders: Array.isArray(store.orders) ? store.orders : (state.orders || []),
      carts: store.carts && typeof store.carts === 'object' ? store.carts : {},
      returns: Array.isArray(store.returns) ? store.returns : (state.returns || []),
      refunds: Array.isArray(store.refunds) ? store.refunds : (state.refunds || []),
      warehouseDeliveryBoys: Array.isArray(store.warehouseDeliveryBoys) ? store.warehouseDeliveryBoys : (state.warehouseDeliveryBoys || []),
      snapshots: Array.isArray(store.snapshots) ? store.snapshots : (state.recoverySnapshots || []),
      counters: store.counters && typeof store.counters === 'object' ? store.counters : {}
    }
  };
  return payload;
}

async function fetchFullStoreForBackup() {
  try {
    const res = await api('/api/backup');
    if (res?.store && typeof res.store === 'object') {
      state.adminBackupStore = res.store;
      return res.store;
    }
  } catch (_) {}
  return null;
}

async function downloadFullDataBackup() {
  try {
    await fetchFullStoreForBackup();
    const payload = buildCompleteBackupPayload();
    const jsonStr = JSON.stringify(payload, null, 2);
    const ta = document.getElementById('backupJsonTextarea');
    if (ta) ta.value = jsonStr;
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnicart-complete-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Complete store backup downloaded');
  } catch (err) {
    showToast(err.message || 'Backup failed', true);
  }
}

async function createAndDownloadRecoverySnapshot() {
  try {
    await fetchFullStoreForBackup();
    const snapName = `snapshot-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    const payload = buildCompleteBackupPayload(snapName);
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnicart-${snapName}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Complete recovery snapshot downloaded');
  } catch (err) {
    showToast(err.message || 'Snapshot failed', true);
  }
}

function handleBackupFileSelected(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ta = document.getElementById('backupJsonTextarea');
    if (ta) ta.value = String(reader.result || '');
    showToast('Backup file loaded');
  };
  reader.readAsText(file);
}

async function handleRestoreBackupData() {
  const raw = document.getElementById('backupJsonTextarea')?.value || '';
  if (!raw.trim()) return showToast('Backup JSON paste ya upload karein', true);
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (_) {
    return showToast('Invalid JSON format', true);
  }
  const storePayload = parsed?.store && typeof parsed.store === 'object' ? parsed.store : parsed;
  try {
    const res = await api('/api/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ store: storePayload })
    });
    if (res?.store) state.adminBackupStore = res.store;
    showToast('Complete store restored');
    if (typeof loadMeta === 'function') await loadMeta();
    if (typeof loadProducts === 'function') await loadProducts();
    if (typeof loadOrders === 'function') await loadOrders();
    if (typeof loadCart === 'function') await loadCart();
    if (typeof loadCustomers === 'function') await loadCustomers();
    if (typeof loadAdminCredentials === 'function') await loadAdminCredentials();
    if (typeof renderAllViews === 'function') renderAllViews();
    if (typeof bootstrapWorkspace === 'function') await bootstrapWorkspace();
  } catch (err) {
    showToast(err.message || 'Restore failed', true);
  }
}
async function createAndDownloadRecoverySnapshot() { const r = await api('/api/admin/backup'); triggerJsonDownload('recovery.json', r.backup); }
function handleBackupFileSelected(e) { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { document.getElementById('backupJsonTextarea').value = r.result; }; r.readAsText(f); }
async function handleRestoreBackupData() { await api('/api/admin/restore', { method: 'POST', body: JSON.stringify(JSON.parse(document.getElementById('backupJsonTextarea').value)) }); await loadMeta(); await refreshWorkspace(); showToast('Restored!'); }
async function loadRecoverySnapshots() { const r = await api('/api/admin/recovery-snapshots'); state.recoverySnapshotsCache = r.snapshots || []; renderRecoverySnapshots(); }
function renderRecoverySnapshots() { document.getElementById('recoverySnapshotsList').innerHTML = `<p>${state.recoverySnapshotsCache.length} snapshot(s)</p>`; }

function renderProductPhotoGallery(mode) {
  const isEdit = mode === 'edit';
  const list = isEdit ? (state.pendingEditProductPhotos || []) : (state.pendingProductPhotos || []);
  const gallery = document.getElementById(isEdit ? 'editProdPhotoGallery' : 'prodPhotoGallery');
  if (gallery) {
    gallery.innerHTML = list.map((src, idx) => `
      <div class="prod-photo-thumb-item">
        <img src="${src}" alt="Photo ${idx + 1}" />
        <button type="button" class="prod-photo-thumb-del" onclick="removeProductPhotoAt('${mode}', ${idx})">×</button>
      </div>
    `).join('');
  }
  const prev = document.getElementById('prodPhotoPreview');
  if (!isEdit && prev) {
    if (list[0]) { prev.src = list[0]; prev.classList.remove('hidden'); }
    else { prev.src = ''; prev.classList.add('hidden'); }
  }
}
function removeProductPhotoAt(mode, idx) {
  if (mode === 'edit') {
    state.pendingEditProductPhotos = (state.pendingEditProductPhotos || []).filter((_, i) => i !== idx);
    state.pendingEditProductPhoto = state.pendingEditProductPhotos[0] || '';
  } else {
    state.pendingProductPhotos = (state.pendingProductPhotos || []).filter((_, i) => i !== idx);
    state.pendingProductPhoto = state.pendingProductPhotos[0] || '';
  }
  renderProductPhotoGallery(mode);
}
function handleProductPhotoSelect(event, mode) {
  const filesList = Array.from(event.target.files || []).filter((f) => f && f.type.startsWith('image/'));
  if (!filesList.length) return;
  const targetArr = mode === 'edit'
    ? (state.pendingEditProductPhotos = Array.isArray(state.pendingEditProductPhotos) ? state.pendingEditProductPhotos.slice() : [])
    : (state.pendingProductPhotos = Array.isArray(state.pendingProductPhotos) ? state.pendingProductPhotos.slice() : []);
  filesList.forEach((file) => {
    compressImageFile(file, (dataUrl) => {
      targetArr.push(dataUrl);
      if (mode === 'edit') {
        state.pendingEditProductPhotos = targetArr.slice();
        state.pendingEditProductPhoto = targetArr[0] || '';
      } else {
        state.pendingProductPhotos = targetArr.slice();
        state.pendingProductPhoto = targetArr[0] || '';
      }
      renderProductPhotoGallery(mode);
    });
  });
  event.target.value = '';
}
function clearProductPhoto(mode) {
  if (mode === 'edit') {
    state.pendingEditProductPhotos = [];
    state.pendingEditProductPhoto = '';
  } else {
    state.pendingProductPhotos = [];
    state.pendingProductPhoto = '';
  }
  renderProductPhotoGallery(mode);
}
function renderProductPhotoBox(p) {
  return p.image ? `<div class="prod-photo-box"><img src="${p.image}" alt="${p.name}" /></div>` : `<div class="prod-photo-box"><span class="prod-photo-placeholder">No Photo</span></div>`;
}

loadMeta().catch((err) => showToast(err.message, true));

function getWarehouseDisplay(whId) {
  if (!whId) return '-';
  const w = (state.warehouses || []).find((x) => x.id === whId);
  return w ? `${w.firmName || w.name} (${w.id})` : whId;
}
function getPartnerDisplay(dpId) {
  if (!dpId) return '-';
  const d = (state.deliveryPartners || []).find((x) => x.id === dpId);
  return d ? `${d.firmName || d.name} (${d.id})` : dpId;
}

renderCustomersTable = function() {
  const wrap = document.getElementById('customersList');
  if (!wrap) return;
  const list = state.customersCache || [];
  if (!list.length) { wrap.innerHTML = '<p class="muted">No customers found.</p>'; return; }
  wrap.innerHTML = `<table><thead><tr>
    <th>Code</th><th>Full Details</th><th>Address</th><th>Connected Warehouse</th><th>Connected Delivery Partner</th><th>Actions</th>
  </tr></thead><tbody>${list.map((c) => {
    const safeId = String(c.id).replace(/'/g, "\\'");
    const addr = [c.address, c.landmark, c.city, c.state, c.pincode].filter(Boolean).join(', ') || '-';
    return `<tr>
      <td><strong>${c.customerCode || c.id}</strong><br><small class="muted">User: ${c.userId || '-'}</small></td>
      <td><strong>${c.name}</strong><br><small>Mob: ${c.mobile || '-'}${c.altMobile ? ` / ${c.altMobile}` : ''}</small></td>
      <td><small>${addr}</small></td>
      <td><span class="pill" style="margin:0;">${getWarehouseDisplay(c.warehouseId)}</span></td>
      <td><span class="pill" style="margin:0;background:#ecfdf3;color:#067647;">${getPartnerDisplay(c.partnerId)}</span></td>
      <td>
        <button type="button" class="btn small warn" onclick="openAdminEditCustomer('${safeId}')">Edit</button>
        <button type="button" class="btn small danger" onclick="handleAdminDeleteCustomer('${safeId}')">Delete</button>
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
};

renderAdminAllCustomersTable = function() {
  const wrap = document.getElementById('adminAllCustomersTableWrap');
  if (!wrap) return;
  const list = state.customersCache || [];
  if (!list.length) { wrap.innerHTML = '<p class="muted">No customers found.</p>'; return; }
  wrap.innerHTML = `<table><thead><tr>
    <th>Code / User</th><th>Full Details</th><th>Address</th><th>Connected Warehouse</th><th>Connected Delivery Partner</th><th>Actions</th>
  </tr></thead><tbody>${list.map((c) => {
    const safeId = String(c.id).replace(/'/g, "\\'");
    const addr = [c.address, c.landmark, c.city, c.state, c.pincode].filter(Boolean).join(', ') || '-';
    return `<tr>
      <td><strong>${c.customerCode || c.id}</strong><br><small class="muted">ID: ${c.userId || '-'}</small></td>
      <td><strong>${c.name}</strong><br><small>Mob: ${c.mobile || '-'}${c.altMobile ? ` / ${c.altMobile}` : ''}</small></td>
      <td><small>${addr}</small></td>
      <td><span class="pill" style="margin:0;">${getWarehouseDisplay(c.warehouseId)}</span></td>
      <td><span class="pill" style="margin:0;background:#ecfdf3;color:#067647;">${getPartnerDisplay(c.partnerId)}</span></td>
      <td>
        <button type="button" class="btn small warn" onclick="openAdminEditCustomer('${safeId}')">Edit</button>
        <button type="button" class="btn small danger" onclick="handleAdminDeleteCustomer('${safeId}')">Delete</button>
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
};

function openAdminEditCustomer(custId) {
  const c = (state.customersCache || []).find((x) => x.id === custId);
  if (!c) return;
  if (state.activePage !== 'admin_all_customers') navigateTo('admin_all_customers');
  const box = document.getElementById('adminEditCustomerBox');
  if (!box) return;
  box.classList.remove('hidden');
  document.getElementById('editCustIdLabel').textContent = c.name;
  document.getElementById('editCustOriginalId').value = c.id;
  document.getElementById('editCustName').value = c.name || '';
  document.getElementById('editCustMobile').value = c.mobile || '';
  document.getElementById('editCustAltMobile').value = c.altMobile || '';
  document.getElementById('editCustAddress').value = c.address || '';
  document.getElementById('editCustLandmark').value = c.landmark || '';
  document.getElementById('editCustCity').value = c.city || '';
  document.getElementById('editCustState').value = c.state || '';
  document.getElementById('editCustPincode').value = c.pincode || '';
  document.getElementById('editCustCode').value = c.customerCode || '';
  document.getElementById('editCustUserId').value = c.userId || '';
  const whSel = document.getElementById('editCustWarehouseSelect');
  if (whSel) {
    whSel.innerHTML = `<option value="">-- Select Warehouse --</option>` + (state.warehouses || []).map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
    whSel.value = c.warehouseId || '';
  }
  const dpSel = document.getElementById('editCustPartnerSelect');
  if (dpSel) {
    dpSel.innerHTML = `<option value="">-- Select Delivery Partner --</option>` + (state.deliveryPartners || []).map((d) => `<option value="${d.id}">${d.firmName || d.name} (${d.id})</option>`).join('');
    dpSel.value = c.partnerId || '';
  }
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleAdminUpdateCustomer(e) {
  e.preventDefault();
  const id = document.getElementById('editCustOriginalId').value;
  try {
    await api(`/api/customers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: document.getElementById('editCustName').value.trim(),
        mobile: document.getElementById('editCustMobile').value.trim(),
        altMobile: document.getElementById('editCustAltMobile').value.trim(),
        address: document.getElementById('editCustAddress').value.trim(),
        landmark: document.getElementById('editCustLandmark').value.trim(),
        city: document.getElementById('editCustCity').value.trim(),
        state: document.getElementById('editCustState').value.trim(),
        pincode: document.getElementById('editCustPincode').value.trim(),
        warehouseId: document.getElementById('editCustWarehouseSelect').value,
        partnerId: document.getElementById('editCustPartnerSelect').value,
        customerCode: document.getElementById('editCustCode').value.trim(),
        userId: document.getElementById('editCustUserId').value.trim()
      })
    });
    cancelAdminEditCustomer();
    await loadCustomers();
    renderAdminAllCustomersTable();
    showToast('Customer updated!');
  } catch (err) { showToast(err.message, true); }
}

renderWarehousesTable = function() {
  const wrap = document.getElementById('warehousesList');
  if (!wrap) return;
  const list = state.warehouses || [];
  if (!list.length) { wrap.innerHTML = '<p class="muted">No warehouses found.</p>'; return; }
  wrap.innerHTML = `<table><thead><tr>
    <th>ID</th><th>Firm & Admin Details</th><th>Contact & Address</th><th>Connected Delivery Partners</th><th>Connected Customers</th><th>Actions</th>
  </tr></thead><tbody>${list.map((w) => {
    const safeId = String(w.id).replace(/'/g, "\\'");
    const dps = (state.deliveryPartners || []).filter((d) => d.warehouseId === w.id);
    const custs = (state.customersCache || []).filter((c) => c.warehouseId === w.id);
    const addr = [w.address, w.landmark, w.city, w.state, w.pincode].filter(Boolean).join(', ') || '-';
    return `<tr>
      <td><strong>${w.id}</strong><br><small class="muted">User: ${w.userId || '-'}</small></td>
      <td><strong>${w.firmName || w.name}</strong><br><small>Admin: ${w.adminName || '-'}</small></td>
      <td><small>Mob: ${w.mobile || '-'}${w.altMobile ? ` / ${w.altMobile}` : ''}<br>Email: ${w.email || '-'}<br>${addr}</small></td>
      <td><span class="pill" style="margin:0;">${dps.length} DP</span><br><small>${dps.map((d) => d.firmName || d.name).join(', ') || 'None'}</small></td>
      <td><span class="pill" style="margin:0;background:#ecfdf3;color:#067647;">${custs.length} Cust</span><br><small>${custs.slice(0, 3).map((c) => c.name).join(', ') || 'None'}</small></td>
      <td>
        <button type="button" class="btn small primary" onclick="openWarehousePartners('${safeId}')">View</button>
        <button type="button" class="btn small warn" onclick="openEditWarehouse('${safeId}')">Edit</button>
        <button type="button" class="btn small danger" onclick="handleDeleteWarehouse('${safeId}')">Delete</button>
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
};

function openEditWarehouse(whId) {
  const w = (state.warehouses || []).find((x) => x.id === whId);
  if (!w) return;
  const box = document.getElementById('warehouseEditBox');
  if (!box) return;
  box.classList.remove('hidden');
  document.getElementById('editWhIdLabel').textContent = w.id;
  document.getElementById('editWhOriginalId').value = w.id;
  document.getElementById('editWhFirmName').value = w.firmName || w.name || '';
  document.getElementById('editWhAdminName').value = w.adminName || '';
  document.getElementById('editWhEmail').value = w.email || '';
  document.getElementById('editWhMobile').value = w.mobile || '';
  document.getElementById('editWhAltMobile').value = w.altMobile || '';
  document.getElementById('editWhAddress').value = w.address || '';
  document.getElementById('editWhLandmark').value = w.landmark || '';
  document.getElementById('editWhCity').value = w.city || '';
  document.getElementById('editWhState').value = w.state || '';
  document.getElementById('editWhPincode').value = w.pincode || '';
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleUpdateWarehouse(e) {
  e.preventDefault();
  const id = document.getElementById('editWhOriginalId').value;
  try {
    const res = await api(`/api/warehouses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        firmName: document.getElementById('editWhFirmName').value.trim(),
        adminName: document.getElementById('editWhAdminName').value.trim(),
        email: document.getElementById('editWhEmail').value.trim(),
        mobile: document.getElementById('editWhMobile').value.trim(),
        altMobile: document.getElementById('editWhAltMobile').value.trim(),
        address: document.getElementById('editWhAddress').value.trim(),
        landmark: document.getElementById('editWhLandmark').value.trim(),
        city: document.getElementById('editWhCity').value.trim(),
        state: document.getElementById('editWhState').value.trim(),
        pincode: document.getElementById('editWhPincode').value.trim()
      })
    });
    state.warehouses = res.warehouses || state.warehouses;
    cancelEditWarehouse();
    populateIdSuggestions();
    renderWarehousesTable();
    showToast('Warehouse updated!');
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteWarehouse(whId) {
  if (!confirm(`Warehouse ${whId} delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/warehouses/${encodeURIComponent(whId)}`, { method: 'DELETE' });
    state.warehouses = res.warehouses || [];
    populateIdSuggestions();
    renderWarehousesTable();
    showToast('Warehouse deleted!');
  } catch (err) { showToast(err.message, true); }
}

renderPartnersTable = function() {
  const wrap = document.getElementById('partnersList');
  if (!wrap) return;
  const list = state.deliveryPartners || [];
  if (!list.length) { wrap.innerHTML = '<p class="muted">No delivery partners found.</p>'; return; }
  wrap.innerHTML = `<table><thead><tr>
    <th>ID</th><th>Firm & Partner Details</th><th>Contact & Address</th><th>Connected Warehouse</th><th>Connected Customers</th><th>Actions</th>
  </tr></thead><tbody>${list.map((d) => {
    const safeId = String(d.id).replace(/'/g, "\\'");
    const custs = (state.customersCache || []).filter((c) => c.partnerId === d.id);
    const addr = [d.address, d.landmark, d.city, d.state, d.pincode].filter(Boolean).join(', ') || '-';
    return `<tr>
      <td><strong>${d.id}</strong><br><small class="muted">User: ${d.userId || '-'}</small></td>
      <td><strong>${d.firmName || d.name}</strong><br><small>Name: ${d.name || '-'}</small></td>
      <td><small>Mob: ${d.mobile || '-'}${d.altMobile ? ` / ${d.altMobile}` : ''}<br>Email: ${d.email || '-'}<br>${addr}</small></td>
      <td><span class="pill" style="margin:0;">${getWarehouseDisplay(d.warehouseId)}</span></td>
      <td><span class="pill" style="margin:0;background:#ecfdf3;color:#067647;">${custs.length} Cust</span><br><small>${custs.slice(0, 3).map((c) => c.name).join(', ') || 'None'}</small></td>
      <td>
        <button type="button" class="btn small primary" onclick="openConnectDpToWarehouse('${safeId}')">Connect to Warehouse</button>
        <button type="button" class="btn small warn" onclick="openEditDeliveryPartner('${safeId}')">Edit</button>
        <button type="button" class="btn small danger" onclick="handleDeleteDeliveryPartner('${safeId}')">Delete</button>
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
};

function openEditDeliveryPartner(dpId) {
  const d = (state.deliveryPartners || []).find((x) => x.id === dpId);
  if (!d) return;
  const box = document.getElementById('dpEditBox');
  if (!box) return;
  box.classList.remove('hidden');
  document.getElementById('editDpIdLabel').textContent = d.id;
  document.getElementById('editDpOriginalId').value = d.id;
  document.getElementById('editDpFirmName').value = d.firmName || '';
  document.getElementById('editDpName').value = d.name || '';
  document.getElementById('editDpEmail').value = d.email || '';
  document.getElementById('editDpMobile').value = d.mobile || '';
  document.getElementById('editDpAltMobile').value = d.altMobile || '';
  document.getElementById('editDpAddress').value = d.address || '';
  document.getElementById('editDpLandmark').value = d.landmark || '';
  document.getElementById('editDpCity').value = d.city || '';
  document.getElementById('editDpState').value = d.state || '';
  document.getElementById('editDpPincode').value = d.pincode || '';
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleUpdateDeliveryPartner(e) {
  e.preventDefault();
  const id = document.getElementById('editDpOriginalId').value;
  try {
    const res = await api(`/api/delivery-partners/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        firmName: document.getElementById('editDpFirmName').value.trim(),
        name: document.getElementById('editDpName').value.trim(),
        email: document.getElementById('editDpEmail').value.trim(),
        mobile: document.getElementById('editDpMobile').value.trim(),
        altMobile: document.getElementById('editDpAltMobile').value.trim(),
        address: document.getElementById('editDpAddress').value.trim(),
        landmark: document.getElementById('editDpLandmark').value.trim(),
        city: document.getElementById('editDpCity').value.trim(),
        state: document.getElementById('editDpState').value.trim(),
        pincode: document.getElementById('editDpPincode').value.trim()
      })
    });
    state.deliveryPartners = res.deliveryPartners || state.deliveryPartners;
    if (res.customers) state.customersCache = res.customers;
    cancelEditDeliveryPartner();
    populateIdSuggestions();
    renderPartnersTable();
    renderCustomersTable();
    showToast('Delivery partner updated!');
  } catch (err) { showToast(err.message, true); }
}

function openConnectDpToWarehouse(dpId) {
  const d = (state.deliveryPartners || []).find((x) => x.id === dpId);
  if (!d) return;
  const box = document.getElementById('dpConnectWarehouseBox');
  if (!box) return;
  box.classList.remove('hidden');
  document.getElementById('connectDpWhLabel').textContent = `${d.firmName || d.name} (${d.id})`;
  document.getElementById('connectDpWhPartnerId').value = d.id;
  const sel = document.getElementById('connectDpWhSelect');
  sel.innerHTML = `<option value="">-- Select Warehouse --</option>` + (state.warehouses || []).map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
  sel.value = d.warehouseId || '';
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelConnectDpToWarehouse() {
  document.getElementById('dpConnectWarehouseBox')?.classList.add('hidden');
}

async function handleConnectDpToWarehouse(e) {
  e.preventDefault();
  const dpId = document.getElementById('connectDpWhPartnerId').value;
  const warehouseId = document.getElementById('connectDpWhSelect').value;
  if (!warehouseId) return showToast('Warehouse select karein.', true);
  try {
    const res = await api(`/api/delivery-partners/${encodeURIComponent(dpId)}/connect-warehouse`, {
      method: 'POST',
      body: JSON.stringify({ warehouseId })
    });
    state.deliveryPartners = res.deliveryPartners || state.deliveryPartners;
    if (res.customers) state.customersCache = res.customers;
    cancelConnectDpToWarehouse();
    populateIdSuggestions();
    renderPartnersTable();
    renderWarehousesTable();
    renderCustomersTable();
    showToast(`Connected to ${warehouseId}! ${res.updatedCustomersCount || 0} customer(s) auto-linked.`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteDeliveryPartner(dpId) {
  if (!confirm(`Delivery partner ${dpId} delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/delivery-partners/${encodeURIComponent(dpId)}`, { method: 'DELETE' });
    state.deliveryPartners = res.deliveryPartners || [];
    populateIdSuggestions();
    renderPartnersTable();
    showToast('Delivery partner deleted!');
  } catch (err) { showToast(err.message, true); }
}

function openAdminEditCred(userId) {
  const u = (state.adminCredentialsCache || []).find((x) => x.id === userId);
  if (!u) return;
  const box = document.getElementById('adminEditCredBox');
  if (!box) return;
  box.classList.remove('hidden');
  document.getElementById('editCredUserLabel').textContent = `${u.name} (${u.role})`;
  document.getElementById('editCredTargetId').value = u.id;
  document.getElementById('editCredUserId').value = u.userId || '';
  document.getElementById('editCredPassword').value = u.password || '';
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleAdminSaveCredential(e) {
  e.preventDefault();
  const id = document.getElementById('editCredTargetId').value;
  try {
    const res = await api(`/api/admin/credentials/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        userId: document.getElementById('editCredUserId').value.trim(),
        password: document.getElementById('editCredPassword').value
      })
    });
    state.adminCredentialsCache = res.credentials || state.adminCredentialsCache;
    cancelAdminEditCredential();
    renderAdminCredentialsTable();
    showToast('Credentials updated!');
  } catch (err) { showToast(err.message, true); }
}

async function handleAdminDeleteCredential(userId, name) {
  if (!confirm(`User "${name}" delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/admin/credentials/${encodeURIComponent(userId)}`, { method: 'DELETE' });
    state.adminCredentialsCache = res.credentials || [];
    renderAdminCredentialsTable();
    showToast('User deleted!');
  } catch (err) { showToast(err.message, true); }
}

renderAdminCredentialsTable = function() {
  const wrap = document.getElementById('adminCredentialsTableWrap');
  if (!wrap) return;
  const q = String(document.getElementById('adminCredSearchInput')?.value || '').trim().toLowerCase();
  const list = (state.adminCredentialsCache || []).filter((c) => {
    if (!q) return true;
    return `${c.name || ''} ${c.role || ''} ${c.userId || ''} ${c.email || ''} ${c.mobile || ''}`.toLowerCase().includes(q);
  });
  wrap.innerHTML = `<table><thead><tr>
    <th>Name</th><th>Staff ID</th><th>Role</th><th>User ID</th><th>Password</th><th>Actions</th>
  </tr></thead><tbody>${list.map((c) => {
    const safeId = String(c.id).replace(/'/g, "\\'");
    const safeName = String(c.name || '').replace(/'/g, "\\'");
    const pw = state.showAdminCredPasswords ? (c.password || '') : '••••••';
    return `<tr>
      <td><strong>${c.name}</strong><br><small class="muted">${c.mobile || ''} ${c.email ? '• ' + c.email : ''}</small></td>
      <td><code>${c.staffId || '-'}</code></td>
      <td><span class="pill" style="margin:0;">${c.role}</span></td>
      <td><code>${c.userId || '-'}</code></td>
      <td><code>${pw}</code></td>
      <td>
        <button type="button" class="btn small warn" onclick="openAdminEditCred('${safeId}')">Edit ID/Pass</button>
        ${c.role !== 'admin' ? `<button type="button" class="btn small danger" onclick="handleAdminDeleteCredential('${safeId}', '${safeName}')">Delete</button>` : ''}
      </td>
    </tr>`;
  }).join('')}</tbody></table>`;
};

function handleWarehouseDropdownSelect(mode, sel) {
  const whId = sel?.value || '';
  if (!whId) return;
  const key = mode === 'edit' ? 'selectedEditWarehouseIds' : 'selectedAddWarehouseIds';
  if (!state[key].includes(whId)) {
    state[key].push(whId);
    renderWarehouseMultiPicker(mode);
  }
  sel.value = '';
}

loadOrders = async function() {
  try {
    const d = await api('/api/orders');
    const list = d.orders || [];
    const wrap = document.getElementById('ordersList');
    if (!wrap) return;
    wrap.innerHTML = list.length
      ? `<table><thead><tr><th>Order ID</th><th>Customer</th><th>Connected WH / DP</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>${list.map((o) => {
          const itemsStr = (o.items || []).map((i) => `${i.name} (${i.qty})`).join(', ') || '-';
          return `<tr>
            <td><strong>${o.id}</strong></td>
            <td>${o.customerName || '-'}</td>
            <td><small>WH: ${o.warehouseName || o.warehouseId || '-'}<br>DP: ${o.partnerName || o.partnerId || '-'}</small></td>
            <td><small>${itemsStr}</small></td>
            <td><strong>₹${o.totalAmount ?? 0}</strong></td>
            <td><span class="pill" style="margin:0;">${o.status || 'CONFIRMED'}</span></td>
          </tr>`;
        }).join('')}</tbody></table>`
      : '<p class="muted">No orders yet.</p>';
  } catch (_) {}
};

// --- CATEGORY VARIETIES VIEW & HANDLERS ---
function openCategoryVarietiesView(catName) {
  state.openedCategoryName = catName;
  state.openedVarietyId = null;
  state.openedVarietyName = null;
  state.selectedCategoryName = null;

  document.getElementById('categoriesListCard')?.classList.add('hidden');
  document.getElementById('categoryStepsInnerSection')?.classList.add('hidden');
  document.getElementById('categoryProductsSection')?.classList.add('hidden');

  const panel = document.getElementById('categoryVarietiesInnerSection');
  const titleEl = document.getElementById('openedCategoryVarietiesTitle');
  const subEl = document.getElementById('openedCategoryVarietiesSubtitle');
  const bodyEl = document.getElementById('categoryVarietiesInnerBody');
  if (!panel || !bodyEl) return;

  panel.classList.remove('hidden');
  const isAdmin = isStrictAdminPanel();
  const catObj = (state.categories || []).find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  const varieties = (catObj && Array.isArray(catObj.varieties)) ? catObj.varieties : [];

  if (titleEl) titleEl.textContent = `${catName} — Varieties`;
  if (subEl) subEl.textContent = `${varieties.length} variet${varieties.length === 1 ? 'y' : 'ies'} available. Open par click karke us variety ke steps dekhein/add karein.`;

  const addFormHtml = isAdmin && catObj ? `
    <div class="card subcard mb-16">
      <form class="cat-add-step-form" onsubmit="handleAddCategoryVariety(event, '${catObj.id}')">
        <input type="text" id="newVariety_${catObj.id}" placeholder="New Variety name (e.g. Chakki Atta, Multi Grain)" required />
        <button type="submit" class="btn small primary">+ Add Variety</button>
      </form>
    </div>
  ` : '';

  const rowsHtml = varieties.length
    ? `<div class="step-detail-list">${varieties.map((v) => {
        const vStepsCount = Array.isArray(v.steps) ? v.steps.length : 0;
        const safeCat = String(catName).replace(/'/g, "\\'");
        const safeVarName = String(v.name || '').replace(/'/g, "\\'");
        return `
          <div class="step-detail-row">
            <div>
              <strong>${v.name}</strong>
              <div class="muted">${vStepsCount} Step${vStepsCount === 1 ? '' : 's'}</div>
            </div>
            <div class="toolbar-btns">
              <button type="button" class="btn small primary" onclick="openVarietyStepsView('${safeCat}', '${v.id}', '${safeVarName}')">Open</button>
              ${isAdmin && catObj ? `<button type="button" class="btn small warn" onclick="handleEditCategoryVariety('${catObj.id}', '${v.id}', '${safeVarName}')">Edit</button>` : ''}
              ${isAdmin && catObj ? `<button type="button" class="btn small danger" onclick="handleDeleteCategoryVariety('${catObj.id}', '${v.id}', '${safeVarName}')">Delete</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}</div>`
    : `<p class="muted">Is category ke andar abhi koi variety add nahi ki gayi hai.</p>`;

  bodyEl.innerHTML = addFormHtml + rowsHtml;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeCategoryVarietiesView() {
  state.openedCategoryName = null;
  state.openedVarietyId = null;
  state.openedVarietyName = null;
  state.selectedCategoryName = null;
  document.getElementById('categoryVarietiesInnerSection')?.classList.add('hidden');
  document.getElementById('categoryStepsInnerSection')?.classList.add('hidden');
  document.getElementById('categoryProductsSection')?.classList.add('hidden');
  document.getElementById('categoriesListCard')?.classList.remove('hidden');
  renderCategoriesPage();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openVarietyStepsView(catName, varietyId, varietyName) {
  state.openedCategoryName = catName;
  state.openedVarietyId = varietyId;
  state.openedVarietyName = varietyName;
  document.getElementById('categoryVarietiesInnerSection')?.classList.add('hidden');
  openCategoryStepsView(catName);
}

async function handleAddCategoryVariety(e, catId) {
  e.preventDefault();
  if (!isStrictAdminPanel()) return;
  const input = document.getElementById(`newVariety_${catId}`);
  const name = String(input?.value || '').trim();
  if (!name) return;
  try {
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/varieties`, {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    state.categories = res.categories || state.categories;
    input.value = '';
    clearStepPhoto(catId);
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryVarietiesView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Variety "${name}" save ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleEditCategoryVariety(catId, varietyId, currentName) {
  if (!isStrictAdminPanel()) return;
  const newName = prompt('Variety name update karein:', currentName);
  if (newName === null) return;
  const trimmed = String(newName).trim();
  if (!trimmed || trimmed === currentName) return;
  try {
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/varieties/${encodeURIComponent(varietyId)}`, {
      method: 'PUT',
      body: JSON.stringify({ name: trimmed })
    });
    state.categories = res.categories || state.categories;
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryVarietiesView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Variety "${trimmed}" update ho gaya!`);
  } catch (err) { showToast(err.message, true); }
}

async function handleDeleteCategoryVariety(catId, varietyId, varietyName) {
  if (!isStrictAdminPanel() || !confirm(`Kya aap variety "${varietyName}" delete karna chahte hain?`)) return;
  try {
    const res = await api(`/api/categories/${encodeURIComponent(catId)}/varieties/${encodeURIComponent(varietyId)}`, {
      method: 'DELETE'
    });
    state.categories = res.categories || state.categories;
    populateCategorySelects();
    if (state.openedCategoryName) openCategoryVarietiesView(state.openedCategoryName);
    else renderCategoriesPage();
    showToast(`Variety "${varietyName}" deleted.`);
  } catch (err) { showToast(err.message, true); }
}


function handleStepPhotoSelect(event, catId) {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  compressImageFile(file, (dataUrl) => {
    state.pendingStepPhoto = dataUrl;
    const prev = document.getElementById(`stepPhotoPreview_${catId}`);
    if (prev) { prev.src = dataUrl; prev.classList.remove('hidden'); }
    document.getElementById(`btnRemoveStepPhoto_${catId}`)?.classList.remove('hidden');
  });
}

function clearStepPhoto(catId) {
  state.pendingStepPhoto = '';
  const inp = document.getElementById(`newStepPhoto_${catId}`);
  if (inp) inp.value = '';
  const prev = document.getElementById(`stepPhotoPreview_${catId}`);
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById(`btnRemoveStepPhoto_${catId}`)?.classList.add('hidden');
}

function openProductFullScreen(productId) {
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  const p = all.find((x) => x.id === productId);
  if (!p) return;
  const modal = document.getElementById('productFullScreenModal');
  const body = document.getElementById('productFullScreenBody');
  if (!modal || !body) return;

  const unitLabel = p.unitMode === 'weight' ? 'g' : 'pcs';
  const defaultAddQty = p.unitMode === 'weight' ? 100 : 1;
  const imgs = Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);
  const sticker = String(p.sticker || '').trim();
  const stClass = sticker.toLowerCase() === 'non-veg' ? 'non-veg' : (sticker.toLowerCase() === 'egg' ? 'egg' : '');
  const stickerHtml = sticker ? `<span class="prod-sticker-badge ${stClass}">${sticker}</span>` : '';
  const photoHtml = imgs.length
    ? `<div class="prod-photo-scroll-wrap"><div class="prod-photo-scroll-track">${imgs.map((src) => `<img src="${src}" class="prod-photo-scroll-item" alt="${p.name}" />`).join('')}</div>${stickerHtml}</div>`
    : `<div class="prod-photo-scroll-wrap">${renderProductPhotoBox(p)}${stickerHtml}</div>`;

  const firstBatch = p.purchaseEntries?.[0];
  const lbl = p.priceLabel === 'Price' ? 'Price' : 'MRP';
  const cls = p.priceCrossed ? 'prod-price-crossed' : '';
  const visiblePriceEntries = (p.purchaseEntries || []).filter(e => e.showPriceToCustomer !== false);
  const priceHtml = p.unitMode === 'piece'
    ? (visiblePriceEntries.length ? `<div class="price" style="font-size:1.25rem;"><span class="${cls}">${visiblePriceEntries.map(e=>`${lbl}: ₹${e.mrp ?? p.mrp ?? 0}`).join(' • ')}</span></div>` : '')
    : (visiblePriceEntries.length ? `<div class="price"><span class="${cls}">${visiblePriceEntries.map(e=>`${lbl}: ₹${e.mrp ?? p.mrp ?? 0}/kg`).join(' • ')}</span></div>` : '');

  const slabsPreview = (p.purchaseEntries || []).map((entry, entryIdx) => {
    const visible = (entry.slabs || []).filter(s => s.customerVisible !== false);
    return visible.map((s, i, arr) => entry.unitMode === 'weight'
      ? `<div>${s.min}${s.minUnit || 'g'} to ${s.max}${s.maxUnit || 'g'}${i === arr.length - 1 && entry.showLastSlabPlus ? '+' : ''} → <strong>₹${s.ratePerKg}/kg</strong></div>`
      : `<div>${entry.showLastSlabPlus && i === arr.length - 1 ? `${s.min} pcs to ${s.max} pcs+` : `${s.min} to ${s.max} pcs`} → <strong>₹${s.rate}/pc</strong></div>`
    ).join('');
  }).join('');

  const repTime = String(p.replacementTime || '').trim();
  const replacementHtml = repTime
    ? `<div class="prod-fs-replacement-box">Product Replacement Time: ${repTime}</div>`
    : '';

  body.innerHTML = `
    ${photoHtml}
    <h2 style="font-size:1.25rem;color:#101828;margin:0;">${p.name}</h2>
    ${p.size ? `<div class="prod-size-tag" style="font-size:0.9rem;">Size: ${p.size}</div>` : ''}
    ${priceHtml}
    ${replacementHtml}
    ${slabsPreview ? `<div class="slab-list">${slabsPreview}</div>` : ''}
    ${renderCustomerCartControls(p, 'fs')}
  `;

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeProductFullScreen() {
  document.getElementById('productFullScreenModal')?.classList.add('hidden');
  document.body.style.overflow = '';
}

async function addToCartFromFullScreen(productId) {
  const qty = Math.max(1, Number(document.getElementById(`fsBuyQty_${productId}`)?.value || 1));
  const prod = (state.productData.globalAllProducts || state.productData.allProducts || []).find((x) => x.id === productId);
  const limits = getProductQuantityLimits(prod);
  if (qty < limits.min) return showToast(`Minimum quantity is ${limits.min}`, true);
  if (qty > limits.max) return showToast(`Maximum quantity is ${limits.max}`, true);
  try {
    await api('/api/cart/add', { method: 'POST', body: JSON.stringify({ productId, qty }) });
    showToast('Added to cart');
    await loadCart();
  } catch (err) { showToast(err.message, true); }
}


function handleCategoryPhotoSelect(event) {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  compressImageFile(file, (dataUrl) => {
    state.pendingCatPhoto = dataUrl;
    const prev = document.getElementById('catPhotoPreview');
    if (prev) { prev.src = dataUrl; prev.classList.remove('hidden'); }
    document.getElementById('btnRemoveCatPhoto')?.classList.remove('hidden');
  });
}

function clearCategoryPhoto() {
  state.pendingCatPhoto = '';
  const inp = document.getElementById('catPhotoInput');
  if (inp) inp.value = '';
  const prev = document.getElementById('catPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById('btnRemoveCatPhoto')?.classList.add('hidden');
}

function handleEditCategoryPhotoSelect(event) {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith('image/')) return;
  compressImageFile(file, (dataUrl) => {
    state.pendingEditCatPhoto = dataUrl;
    const prev = document.getElementById('editCatPhotoPreview');
    if (prev) { prev.src = dataUrl; prev.classList.remove('hidden'); }
    document.getElementById('btnRemoveEditCatPhoto')?.classList.remove('hidden');
  });
}

function clearEditCategoryPhoto() {
  state.pendingEditCatPhoto = '';
  const inp = document.getElementById('editCatPhotoInput');
  if (inp) inp.value = '';
  const prev = document.getElementById('editCatPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById('btnRemoveEditCatPhoto')?.classList.add('hidden');
}


// ==================== OMNICART EXTENSIONS (ZERO DELETION) ====================
Object.assign(PAGE_LABELS, {
  payment_ledger: 'Payment Ledger',
  warehouse_stock: 'Warehouse Stock Management',
  pnl_warehouses: 'Warehouse-Wise Profit & Loss',
  pnl_partners: 'Delivery Partner-Wise Profit & Loss'
});

const _origGetRoleMenuConfig = getRoleMenuConfig;
getRoleMenuConfig = function() {
  const base = _origGetRoleMenuConfig();
  const panel = state.viewingPanel || state.user?.role || 'customer';
  const extras = [];
  if (['admin','warehouse_admin','delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys','customer'].includes(panel)) extras.push({ id: 'payment_ledger', navLabel: 'Payment Ledger', cardTitle: 'Payment Ledger', cardDesc: 'Refund Pending Payment aur Refund Successfully Payment.' });
  if (panel === 'admin') {
    extras.push({ id: 'warehouse_stock', navLabel: 'WH Stock Alert', cardTitle: 'Warehouse-Wise Stock', cardDesc: 'Har warehouse ka Out of Stock & Low Stock alag-alag dekhein.' });
    extras.push({ id: 'pnl_warehouses', navLabel: 'P&L (Warehouses)', cardTitle: 'P&L — Warehouses (Separate)', cardDesc: 'Har warehouse ka alag-alag Profit & Loss.' });
    extras.push({ id: 'pnl_partners', navLabel: 'P&L (Partners)', cardTitle: 'P&L — Delivery Partners (Separate)', cardDesc: 'Har delivery partner ka alag-alag Profit & Loss.' });
  }
  return [...base, ...extras];
};

const _origNavigateTo = navigateTo;
navigateTo = function(pageId, pushHistory = true, isBackNav = false) {
  const activePanel = state.viewingPanel || state.user?.role;
  const extraAllowed = ['payment_ledger', 'warehouse_stock', 'pnl_warehouses', 'pnl_partners'];
  if (['pnl_warehouses','pnl_partners'].includes(pageId) && activePanel !== 'admin') return showToast('Profit & Loss details are available only in Admin panel.', true);
  if (extraAllowed.includes(pageId)) {
    state.activePage = pageId;
    document.querySelectorAll('.app-page').forEach((el) => el.classList.add('hidden'));
    document.getElementById(`page_${pageId}`)?.classList.remove('hidden');
    document.getElementById('btnBackHome')?.classList.remove('hidden');
    const trail = document.getElementById('breadcrumbTrail');
    if (trail) trail.textContent = `${activePanel} › ${PAGE_LABELS[pageId]}`;
    renderPrimaryNav();
    if (pageId === 'payment_ledger') loadPaymentLedger();
    if (pageId === 'warehouse_stock') initWarehouseStockSelector();
    if (pageId === 'pnl_warehouses') initPnlWarehouseSelector();
    if (pageId === 'pnl_partners') initPnlPartnerSelector();
    return;
  }
  return _origNavigateTo(pageId, pushHistory, isBackNav);
};

handleCheckout = function() {
  if (!state.selectedDeliveryOption) return showToast('Please select one delivery option before placing the order.', true);
  const summary = document.getElementById('payDeliveryOptionSummary');
  if (summary) summary.value = state.selectedDeliveryOption === 'HOME_DELIVERY' ? `Please provide home delivery (NOT FREE) — ₹${state.homeDeliveryCharge}` : 'Go to Delivery partner spot taken products (FREE)';
  document.getElementById('checkoutPaymentModal')?.classList.remove('hidden');
};

function closeCheckoutPaymentModal() {
  document.getElementById('checkoutPaymentModal')?.classList.add('hidden');
}

async function confirmCheckoutWithPayment() {
  try {
    const res = await api('/api/cart/checkout-with-payment', {
      method: 'POST',
      body: JSON.stringify({
        paymentMethod: document.getElementById('payMethodSelect')?.value || 'UPI',
        receivingAccount: document.getElementById('payReceivingAccount')?.value.trim() || 'OmniCart Main Bank A/C',
        referenceId: document.getElementById('payReferenceInput')?.value.trim() || '',
        deliveryOption: state.selectedDeliveryOption,
        taxAmount: Number(document.getElementById('payTaxAmount')?.value || 0)
      })
    });
    closeCheckoutPaymentModal();
    state.selectedDeliveryOption = '';
    await Promise.all([loadProducts(), loadCart(), loadOrders()]);
    navigateTo('orders');
    showToast(`Order placed! Payment: ${res.payment?.method} (${res.payment?.status})`);
  } catch (err) {
    showToast(err.message, true);
  }
}

loadOrders = async function() {
  try {
    const d = await api('/api/orders/scoped');
    const list = d.orders || [];
    const wrap = document.getElementById('ordersList');
    if (!wrap) return;
    wrap.innerHTML = list.length
      ? `<table><thead><tr>
          <th>Order ID</th><th>Customer</th><th>WH / DP</th><th>Total</th><th>Payment Status</th><th>Current Under</th><th>Actions</th>
        </tr></thead><tbody>${list.map((o) => `
          <tr>
            <td><strong>${o.id}</strong></td>
            <td>${o.customerName || '-'}</td>
            <td><small>WH: ${o.warehouseName || o.warehouseId || '-'}<br>DP: ${o.partnerName || o.partnerId || '-'}</small></td>
            <td><strong>₹${o.totalAmount ?? 0}</strong></td>
            <td><span class="pill" style="margin:0;${o.paymentStatus === 'PAID' ? 'background:#ecfdf3;color:#067647;' : 'background:#fffaeb;color:#b54708;'}">${o.paymentStatus || 'PENDING'}</span><br><small>${o.paymentMethod || '-'}</small></td>
            <td><span class="pill" style="margin:0;">${o.custodyStage || 'WAREHOUSE'}</span><br><small>${o.custodyHolder || '-'}</small></td>
            <td>
              <button type="button" class="btn small primary" onclick="openOrderBillModal('${o.id}')">Bill</button>
              <button type="button" class="btn small" onclick="openOrderCustodyModal('${o.id}')">Track</button>
            </td>
          </tr>`).join('')}</tbody></table>`
      : '<p class="muted">No orders yet.</p>';
  } catch (err) {
    showToast(err.message, true);
  }
};

let fulfillmentOrdersCache = [];
let fulfillmentStagesCache = [];
let fulfillmentSelectedStage = '';
let fulfillmentSelectedOrg = null;
let fulfillmentSelectedStaff = null;
let fulfillmentSelectedPartner = null;
let fulfillmentSelectedDeliveryBoy = null;
let fulfillmentProductsCache = [];
let fulfillmentWarehouseStaff = [];
let fulfillmentPartnerDeliveryBoys = [];

loadOrders = async function() {
  try {
    const d = await api('/api/orders/scoped');
    fulfillmentOrdersCache = d.orders || [];
    fulfillmentStagesCache = d.fulfillmentStages || [];
    window.__omniCustodyStages = d.custodyStages || [];
    fulfillmentProductsCache = d.products || [];
    fulfillmentWarehouseStaff = d.warehouseStaff || [];
    fulfillmentPartnerDeliveryBoys = d.partnerDeliveryBoys || [];
    const wrap = document.getElementById('ordersList');
    if (!wrap) return;
    const panel = state.viewingPanel || state.user?.role || 'customer';
    const adminView = ['admin','admin_manager','admin_staff','delivery_boys_admin'].includes(panel);
    const warehouseView = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel);
    const deliveryPartnerView = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(panel);
    if (deliveryPartnerView) renderDeliveryPartnerFulfillmentHome(wrap);
    else if (adminView || warehouseView) renderFulfillmentHome(wrap, adminView, warehouseView);
    else renderSimpleOrders(fulfillmentOrdersCache);
  } catch (err) { showToast(err.message, true); }
};


function renderDeliveryPartnerFulfillmentHome(wrap) {
  fulfillmentSelectedStage = '';
  const isBoyAccount = currentFulfillmentPanel() === 'delivery_partner_boys';
  const warehouseNewOrderStages = ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY'];
  const groups = isBoyAccount ? [
    { key: 'DP_DELIVERY_BOY', label: '1. Delivery partner delivery boys', match: o => o.fulfillmentStage === 'DP_DELIVERY_BOY' },
    { key: 'DP_DELIVERED', label: '2. Successfully delivered', match: o => o.fulfillmentStage === 'DP_DELIVERED' }
  ] : [
    { key: 'NEW_ORDER', label: '1. New Order', match: o => warehouseNewOrderStages.includes(o.fulfillmentStage || 'NEW_ORDER') },
    { key: 'PENDING_CUSTOMER_DELIVERY', label: '2. Pending customer delivery', match: o => o.fulfillmentStage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED' },
    { key: 'DP_DELIVERY_BOY', label: '3. Delivery partner delivery boys', match: o => o.fulfillmentStage === 'DP_DELIVERY_BOY' },
    { key: 'DP_DELIVERED', label: '4. Successfully delivered', match: o => o.fulfillmentStage === 'DP_DELIVERED' }
  ];
  const cards = groups.map(g => `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:78px" onclick="openDeliveryPartnerFulfillment('${g.key}')"><strong>${g.label}</strong><div class="muted mt-8">${fulfillmentOrdersCache.filter(g.match).length} Orders</div></button>`).join('');
  const receivedComboCount = new Set(fulfillmentOrdersCache.filter(o => o.comboBatchId && ['CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','DP_DELIVERY_BOY','DP_DELIVERED'].includes(o.fulfillmentStage)).map(o => String(o.comboBatchId))).size;
  const receivedCard = !isBoyAccount ? `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:78px" onclick="openReceivedProductCombos()"><strong>RECEIVED PRODUCTS</strong><div class="muted mt-8">${receivedComboCount} Combos</div></button>` : '';
  wrap.innerHTML = `<div class="grid-2 mt-12">${cards}${receivedCard}</div><div id="fulfillmentDrilldown" class="mt-16"></div>`;
}
let activeDeliveryPartnerFulfillmentKey = '';
function openDeliveryPartnerFulfillment(key) {
  activeDeliveryPartnerFulfillmentKey = key;
  const box = document.getElementById('fulfillmentDrilldown');
  const isBoyAccount = currentFulfillmentPanel() === 'delivery_partner_boys';
  const defs = isBoyAccount ? {
    DP_DELIVERY_BOY: { title: '1. Delivery partner delivery boys', match: o => o.fulfillmentStage === 'DP_DELIVERY_BOY' },
    DP_DELIVERED: { title: '2. Successfully delivered', match: o => o.fulfillmentStage === 'DP_DELIVERED' }
  } : {
    NEW_ORDER: { title: '1. New Order', match: o => ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY'].includes(o.fulfillmentStage || 'NEW_ORDER') },
    PENDING_CUSTOMER_DELIVERY: { title: '2. Pending customer delivery', match: o => o.fulfillmentStage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED' },
    DP_DELIVERY_BOY: { title: '3. Delivery partner delivery boys', match: o => o.fulfillmentStage === 'DP_DELIVERY_BOY' },
    DP_DELIVERED: { title: '4. Successfully delivered', match: o => o.fulfillmentStage === 'DP_DELIVERED' }
  };
  const def = defs[key]; if (!box || !def) return;
  const rows = fulfillmentOrdersCache.filter(def.match);
  if (key === 'DP_DELIVERED' && !isBoyAccount) {
    const deliveredGroups = new Map();
    rows.forEach(o => {
      const id = String(o.successfullyDeliveredById || 'UNKNOWN_DELIVERER');
      if (!deliveredGroups.has(id)) deliveredGroups.set(id, { name: o.successfullyDeliveredByName || 'Delivery Partner', role: o.successfullyDeliveredByRole || 'Delivery Partner', orders: [] });
      deliveredGroups.get(id).orders.push(o);
    });
    const groupedHtml = [...deliveredGroups.values()].map(g => `<section class="card subcard mt-12"><p class="muted"><strong>Role:</strong> ${g.role}</p><h3>${g.name}</h3>${renderDeliveryPartnerOrderTable(g.orders)}</section>`).join('');
    box.innerHTML = `<h3>${def.title}</h3>${groupedHtml || '<p class="muted mt-12">No orders found.</p>'}`;
    return;
  }
  if (key === 'DP_DELIVERY_BOY' && !isBoyAccount) {
    const boyGroups = new Map();
    rows.forEach(o => {
      const id = String(o.assignedPartnerDeliveryBoyId || 'UNASSIGNED_DELIVERY_BOY');
      if (!boyGroups.has(id)) boyGroups.set(id, { name: o.assignedPartnerDeliveryBoyName || 'Delivery Boy', orders: [] });
      boyGroups.get(id).orders.push(o);
    });
    if (fulfillmentSelectedDeliveryBoy) {
      const selected = boyGroups.get(String(fulfillmentSelectedDeliveryBoy));
      box.innerHTML = `<div class="flex-between"><h3>${def.title} — ${selected?.name || 'Delivery Boy'}</h3><button type="button" class="btn small" onclick="fulfillmentSelectedDeliveryBoy=null;openDeliveryPartnerFulfillment('DP_DELIVERY_BOY')">Back to Delivery Boys</button></div>${selected ? renderDeliveryPartnerOrderTable(selected.orders) : '<p class="muted mt-12">No orders found.</p>'}`;
    } else {
      const groupedHtml = [...boyGroups.entries()].map(([id,g]) => `<button type="button" class="card subcard mt-12" style="display:block;width:100%;text-align:left;cursor:pointer" onclick="fulfillmentSelectedDeliveryBoy='${String(id).replace(/'/g,"\'")}';openDeliveryPartnerFulfillment('DP_DELIVERY_BOY')"><h3>${g.name}</h3></button>`).join('');
      box.innerHTML = `<h3>${def.title}</h3>${groupedHtml || '<p class="muted mt-12">No orders found.</p>'}`;
    }
    return;
  }
  box.innerHTML = `<h3>${def.title}</h3>${renderDeliveryPartnerOrderTable(rows)}`;
}
function comboFolderOrderGroups(orders) {
  const cancelled = orders.filter(o => String(o.status || '').toUpperCase() === 'CANCELLED');
  const delivered = orders.filter(o => String(o.status || '').toUpperCase() !== 'CANCELLED' && (String(o.fulfillmentStage || '').toUpperCase() === 'DP_DELIVERED' || String(o.status || '').toUpperCase() === 'DELIVERED'));
  const pending = orders.filter(o => String(o.status || '').toUpperCase() !== 'CANCELLED' && !(String(o.fulfillmentStage || '').toUpperCase() === 'DP_DELIVERED' || String(o.status || '').toUpperCase() === 'DELIVERED'));
  return { all: orders, delivered, pending, cancelled };
}
function comboFolderAmountSummary(orders) {
  const amount = list => Math.round(list.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0) * 100) / 100;
  const groups = comboFolderOrderGroups(orders);
  return [
    { key: 'all', label: 'Total combo bill amount', value: amount(groups.all), count: groups.all.length },
    { key: 'delivered', label: 'Total combo successfully delivered', value: amount(groups.delivered), count: groups.delivered.length },
    { key: 'pending', label: 'Total combo Pending delivery amount', value: amount(groups.pending), count: groups.pending.length },
    { key: 'cancelled', label: 'Total combo cancel order amount', value: amount(groups.cancelled), count: groups.cancelled.length }
  ];
}
function renderComboFolderAmountSummary(orders, comboId) {
  return `<div class="grid-2 mt-12">${comboFolderAmountSummary(orders).map(item => `<button type="button" class="card" style="padding:10px;background:#f8fafc;text-align:left;cursor:pointer" onclick="openReceivedProductComboOrders('${comboId}','${item.key}')"><div class="muted" style="font-size:13px">${item.label}</div><strong style="font-size:18px">${item.key==='settled'||item.key==='unsettled'?item.value+' Combos':'₹'+Number(item.value).toFixed(2)}</strong></button>`).join('')}</div>`;
}
function filterComboRowsBySettlement(orders, statusFilter='all') {
  if (statusFilter !== 'settled' && statusFilter !== 'unsettled') return orders;
  const grouped = new Map();
  orders.filter(o => o.comboBatchId).forEach(o => { const id=String(o.comboBatchId); if(!grouped.has(id)) grouped.set(id, []); grouped.get(id).push(o); });
  const allowed = new Set([...grouped.entries()].filter(([,items]) => items.every(o => Boolean(o.comboPaymentSettled)) === (statusFilter === 'settled')).map(([id]) => id));
  return orders.filter(o => allowed.has(String(o.comboBatchId || '')));
}
function renderAllComboAmountSummary(orders, statusFilter='all') {
  const scopedRows = filterComboRowsBySettlement(orders, statusFilter);
  const amount = list => Math.round(list.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0) * 100) / 100;
  const groups = comboFolderOrderGroups(scopedRows);
  return [
    { key: 'all', label: 'All total combo bill amount', value: amount(groups.all) },
    { key: 'delivered', label: 'All total combo successfully delivered', value: amount(groups.delivered) },
    { key: 'pending', label: 'All total combo pending delivery', value: amount(groups.pending) },
    { key: 'cancelled', label: 'All total combo cancel order', value: amount(groups.cancelled) }
  ].map(item => `<button type="button" class="card" style="padding:10px;background:#f8fafc;text-align:left;cursor:pointer" onclick="openReceivedProductAllComboOrders('${item.key}','${statusFilter}')"><div class="muted" style="font-size:13px">${item.label}</div><strong style="font-size:18px">₹${Number(item.value).toFixed(2)}</strong></button>`).join('');
}
function renderAdminReceivedProductSettlements() {
  const wrap=document.getElementById('page_all_received_products_settlement');
  if(!wrap) return;
  const rows=fulfillmentOrdersCache.filter(o=>o.comboBatchId);
  const warehouses=[...new Map(rows.map(o=>[String(o.warehouseId||''),{id:String(o.warehouseId||''),name:o.warehouseName||o.warehouseId||'Warehouse'}])).values()];
  wrap.innerHTML=`<h3>All Received Products Payment Settlement</h3><div class="grid-2 mt-12">${warehouses.map(w=>`<button class="card" onclick="openAdminReceivedWarehouse('${w.id.replace(/'/g, "\\'")}')"><strong>${w.name}</strong><div class="muted mt-8">${new Set(rows.filter(o=>String(o.warehouseId||'')===w.id).map(o=>String(o.comboBatchId))).size} Combos</div></button>`).join('')}</div><div id="adminReceivedSettlementDrilldown" class="mt-16"></div>`;
}
function openAdminReceivedWarehouse(warehouseId) {
  const box=document.getElementById('adminReceivedSettlementDrilldown'); if(!box)return;
  const rows=fulfillmentOrdersCache.filter(o=>String(o.warehouseId||'')===String(warehouseId)&&o.comboBatchId);
  const partners=[...new Map(rows.map(o=>[String(o.partnerId||''),{id:String(o.partnerId||''),name:o.partnerName||o.partnerId||'Delivery Partner'}])).values()];
  box.innerHTML=`<button class="btn small" onclick="renderAdminReceivedProductSettlements()">Back</button><h4>Delivery Partners</h4><div class="grid-2">${partners.map(p=>`<button class="card" onclick="openAdminReceivedPartner('${warehouseId}','${p.id}')"><strong>${p.name}</strong><div class="muted mt-8">${new Set(rows.filter(o=>String(o.partnerId||'')===p.id).map(o=>String(o.comboBatchId))).size} Combos</div></button>`).join('')}</div>`;
}
function adminReceivedComboGroups(warehouseId, partnerId) {
  const rows = fulfillmentOrdersCache.filter(o => String(o.warehouseId||'')===String(warehouseId) && String(o.partnerId||'')===String(partnerId) && o.comboBatchId);
  const groups = new Map();
  rows.forEach(o => { const id=String(o.comboBatchId); if(!groups.has(id)) groups.set(id,[]); groups.get(id).push(o); });
  return groups;
}
function openAdminReceivedPartner(warehouseId,partnerId,filterKey='all') {
  const box=document.getElementById('adminReceivedSettlementDrilldown'); if(!box)return;
  const groups=adminReceivedComboGroups(warehouseId,partnerId);
  const allPartnerRows=[...groups.values()].flat();
  const settledGroups=[...groups.entries()].filter(([,orders])=>orders.every(o=>Boolean(o.comboPaymentSettled)));
  const unsettledGroups=[...groups.entries()].filter(([,orders])=>!orders.every(o=>Boolean(o.comboPaymentSettled)));
  const shown=filterKey==='settled'?settledGroups:filterKey==='unsettled'?unsettledGroups:[...groups.entries()];
  const rows=filterKey==='settled'?settledGroups.flatMap(([,items])=>items):filterKey==='unsettled'?unsettledGroups.flatMap(([,items])=>items):allPartnerRows;
  const amount=list=>Math.round(list.reduce((sum,o)=>sum+Number(o.totalAmount||0),0)*100)/100;
  const orderGroups=comboFolderOrderGroups(rows);
  const totals=[['All total combo bill amount',amount(orderGroups.all)],['All total combo successfully delivered',amount(orderGroups.delivered)],['All total combo pending delivery',amount(orderGroups.pending)],['All total combo cancel order',amount(orderGroups.cancelled)]];
  const folder=(id,orders)=>{const settled=orders.every(o=>o.comboPaymentSettled);const amount=orders[0]?.comboPaidAmount ?? orders[0]?.comboSettledAmount;const completed=orders.some(o=>o.comboCompletedAt);return `<section class="card subcard" style="text-align:left"><strong>Combo ID: ${id}</strong><p class="muted">Combo OTP: ${orders[0]?.comboCode || '------'}</p>${completed?'<p><strong class="success-text">COMPLETED</strong></p>':''}<p class="muted">${orders.length} Order IDs</p>${renderComboFolderAmountSummary(orders,id)}<p><strong class="${settled?'success-text':'warning-text'}">${settled?'SETTLED':'UNSETTLED'}</strong></p><label class="muted" for="paidAmount_${id}">Paid amount (₹)</label><div class="flex-between mt-8"><input id="paidAmount_${id}" type="number" min="0" step="0.01" value="${amount==null?'':Number(amount).toFixed(2)}" placeholder="Enter paid amount" style="max-width:190px"><button class="btn primary" onclick="adminSaveReceivedComboPaidAmount('${id}','${warehouseId}','${partnerId}')">OK</button></div>${!settled?`<button class="btn success mt-8" onclick="adminMarkReceivedComboSettled('${id}','${warehouseId}','${partnerId}')">Settled</button>`:''}<button class="btn small mt-8" onclick="openAdminReceivedComboOrders('${id}','${warehouseId}','${partnerId}')">Open Combo</button></section>`;};
  box.innerHTML=`<button class="btn small" onclick="openAdminReceivedWarehouse('${warehouseId}')">Back</button><h4>RECEIVED PRODUCTS</h4><div class="grid-2 mt-12">${totals.map(([label,value])=>`<div class="card" style="padding:10px;background:#f8fafc"><div class="muted" style="font-size:13px">${label}</div><strong style="font-size:18px">₹${Number(value).toFixed(2)}</strong></div>`).join('')}</div><div class="grid-2 mt-12"><button class="card" onclick="openAdminReceivedPartner('${warehouseId}','${partnerId}','settled')"><div class="muted">All settled</div><strong>${settledGroups.length} Combos</strong></button><button class="card" onclick="openAdminReceivedPartner('${warehouseId}','${partnerId}','unsettled')"><div class="muted">All unsettled</div><strong>${unsettledGroups.length} Combos</strong></button></div>${filterKey!=='all'?`<div class="flex-between mt-12"><h4>${filterKey==='settled'?'All settled':'All unsettled'}</h4><button class="btn small" onclick="openAdminReceivedPartner('${warehouseId}','${partnerId}')">Show All</button></div>`:''}<div class="grid-2 mt-12">${shown.map(([id,orders])=>folder(id,orders)).join('') || '<p class="muted">No combos in this folder.</p>'}</div>`;
}
function openAdminReceivedComboOrders(comboId,warehouseId,partnerId){const box=document.getElementById('adminReceivedSettlementDrilldown');const rows=fulfillmentOrdersCache.filter(o=>String(o.comboBatchId)===String(comboId)&&String(o.warehouseId||'')===String(warehouseId)&&String(o.partnerId||'')===String(partnerId));box.innerHTML=`<button class="btn small" onclick="openAdminReceivedPartner('${warehouseId}','${partnerId}')">Back</button><h4>Combo ${comboId}</h4>${renderDeliveryPartnerOrderTable(rows)}`;}
async function adminSaveReceivedComboPaidAmount(comboId,warehouseId,partnerId){const input=document.getElementById(`paidAmount_${comboId}`);const amount=Number(input?.value);if(!input||input.value.trim()===''||!Number.isFinite(amount)||amount<0){showToast('Please enter a valid paid amount.',true);return;}try{await api('/api/orders/combo-paid-amount',{method:'POST',body:JSON.stringify({comboBatchId:comboId,warehouseId,partnerId,paidAmount:amount})});showToast('Paid amount saved successfully.');await loadOrders();openAdminReceivedPartner(warehouseId,partnerId);}catch(e){showToast(e.message,true)}}
async function adminMarkReceivedComboSettled(comboId,warehouseId,partnerId){try{await api('/api/orders/combo-payment-mark-settled',{method:'POST',body:JSON.stringify({comboBatchId:comboId,warehouseId,partnerId})});showToast('Combo marked as settled.');await loadOrders();openAdminReceivedPartner(warehouseId,partnerId);}catch(e){showToast(e.message,true)}}

function openReceivedProductCombos(filterKey='all') {
  const box = document.getElementById('fulfillmentDrilldown'); if (!box) return;
  const rows = fulfillmentOrdersCache.filter(o => o.comboBatchId);
  const groups = new Map();
  rows.forEach(o => { const id=String(o.comboBatchId); if(!groups.has(id)) groups.set(id, []); groups.get(id).push(o); });
  const settledGroups=[...groups.entries()].filter(([,orders])=>orders.every(o=>o.comboPaymentSettled));
  const unsettledGroups=[...groups.entries()].filter(([,orders])=>!orders.every(o=>o.comboPaymentSettled));
  const shown=filterKey==='settled'?settledGroups:filterKey==='unsettled'?unsettledGroups:[...groups.entries()];
  box.innerHTML = `<h3>RECEIVED PRODUCTS</h3><div class="grid-2 mt-12">${renderAllComboAmountSummary(rows,filterKey)}</div><div class="grid-2 mt-12"><button class="card" onclick="openReceivedProductCombos('settled')"><div class="muted">All settled</div><strong>${settledGroups.length} Combos</strong></button><button class="card" onclick="openReceivedProductCombos('unsettled')"><div class="muted">All unsettled</div><strong>${unsettledGroups.length} Combos</strong></button></div>${filterKey!=='all'?`<div class="flex-between mt-12"><h4>${filterKey==='settled'?'All settled':'All unsettled'}</h4><button class="btn small" onclick="openReceivedProductCombos()">Show All</button></div>`:''}${shown.length ? `<div class="grid-2 mt-12">${shown.map(([id,orders])=>`<section class="card subcard" style="text-align:left"><button type="button" class="btn small" style="font-weight:700" onclick="openReceivedProductCombo('${id}')">Combo ID: ${id}</button><div class="muted mt-8">Combo OTP: ${orders[0]?.comboCode || '------'}</div>${orders.some(o=>o.comboCompletedAt)?'<p class="mt-8"><strong class="success-text">COMPLETED</strong></p>':''}<div class="muted mt-8">${orders.length} Order IDs</div>${renderComboFolderAmountSummary(orders,id)}<p><strong>${orders.every(o=>o.comboPaymentSettled)?'SETTLED':'UNSETTLED'}</strong></p>${(orders[0]?.comboPaidAmount ?? orders[0]?.comboSettledAmount)!=null?`<p><strong>Paid amount: ₹${Number(orders[0]?.comboPaidAmount ?? orders[0]?.comboSettledAmount).toFixed(2)}</strong></p>`:''}</section>`).join('')}</div>` : '<p class="muted mt-12">No combos in this folder.</p>'}`;
}
function openReceivedProductAllComboOrders(filterKey, statusFilter='all') {
  const box = document.getElementById('fulfillmentDrilldown'); if (!box) return;
  const allRows = filterComboRowsBySettlement(fulfillmentOrdersCache.filter(o => o.comboBatchId), statusFilter);
  const groups = comboFolderOrderGroups(allRows);
  const labels = { all: 'All total combo bill amount', delivered: 'All total combo successfully delivered', pending: 'All total combo pending delivery', cancelled: 'All total combo cancel order', settled: 'All settled', unsettled: 'All unsettled' };
  let rows=[];
  if(filterKey==='settled'||filterKey==='unsettled') { const ids=new Set(allRows.filter(o=>Boolean(o.comboPaymentSettled)===(filterKey==='settled')).map(o=>String(o.comboBatchId))); rows=allRows.filter(o=>ids.has(String(o.comboBatchId))); }
  else rows=groups[filterKey] || [];
  box.innerHTML = `<div class="flex-between"><h3>RECEIVED PRODUCTS</h3><button class="btn small" onclick="openReceivedProductCombos()">Back</button></div><h4>${labels[filterKey] || 'Orders'}</h4><p class="muted">${rows.length} Order IDs</p>${renderDeliveryPartnerOrderTable(rows)}`;
}

function openReceivedProductCombo(comboId) {
  const box=document.getElementById('fulfillmentDrilldown'); if(!box) return;
  const rows=fulfillmentOrdersCache.filter(o=>String(o.comboBatchId||'')===String(comboId));
  const completed=rows.some(o=>o.comboCompletedAt);
  box.innerHTML=`<div class="flex-between"><h3>Combo ID: ${comboId}</h3><button class="btn small" onclick="openReceivedProductCombos()">Back</button></div>${renderComboFolderAmountSummary(rows,comboId)}${completed?'<strong class="success-text">COMPLETED</strong>':''}`;
}
function openReceivedProductComboOrders(comboId, filterKey) {
  const box=document.getElementById('fulfillmentDrilldown'); if(!box) return;
  const comboRows=fulfillmentOrdersCache.filter(o=>String(o.comboBatchId||'')===String(comboId));
  const groups=comboFolderOrderGroups(comboRows);
  const labels={all:'Total combo bill amount',delivered:'Total combo successfully delivered',pending:'Total combo Pending delivery amount',cancelled:'Total combo cancel order amount'};
  const rows=groups[filterKey] || [];
  box.innerHTML=`<div class="flex-between"><h3>Combo ID: ${comboId}</h3><button class="btn small" onclick="openReceivedProductCombo('${comboId}')">Back</button></div><h4>${labels[filterKey] || 'Orders'}</h4><p class="muted">${rows.length} Order IDs</p>${renderDeliveryPartnerOrderTable(rows)}`;
}
function openWarehouseSuccessfulDeliveryCombos() {
  const box=document.getElementById('fulfillmentDrilldown'); if(!box) return;
  const uid=String(state.user?.id||'');
  const rows=fulfillmentOrdersCache.filter(o=>o.comboBatchId && String(o.assignedTransferStaffId||'')===uid && ['CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','DP_DELIVERY_BOY','DP_DELIVERED'].includes(o.fulfillmentStage));
  const groups=new Map(); rows.forEach(o=>{const id=String(o.comboBatchId);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(o);});
  box.innerHTML=`<h3>DISPATCHED</h3>${groups.size?`<div class="grid-2 mt-12">${[...groups.entries()].map(([id,orders])=>{const done=orders.some(o=>o.comboCompletedAt);return `<section class="card subcard"><strong>Combo Folder</strong><p class="muted mt-8">${orders.length} Order IDs</p>${done?'<strong class="success-text">COMPLETED</strong>':`<label class="mt-8" for="warehouseComboInput_${id}">Enter Combo OTP</label><div class="flex mt-8" style="gap:8px;flex-wrap:wrap"><input id="warehouseComboInput_${id}" inputmode="numeric" maxlength="6" placeholder="Enter OTP"><button class="btn primary" onclick="confirmWarehouseComboNumber('${id}')">OK</button></div><p id="warehouseComboStatus_${id}" class="muted mt-8"></p>`}<button class="btn small mt-8" onclick="openWarehouseComboOrders('${id}')">Open Folder</button></section>`;}).join('')}</div>`:'<p class="muted mt-12">No successful delivery folders yet.</p>'}`;
}
async function confirmWarehouseComboNumber(comboId){
  const input=document.getElementById(`warehouseComboInput_${comboId}`); const status=document.getElementById(`warehouseComboStatus_${comboId}`); const code=String(input?.value||'').trim();
  if(!/^\d{6}$/.test(code)){if(status)status.textContent='Code unmatched. Retry.';return;}
  try{const result=await api('/api/orders/combo-confirm',{method:'POST',body:JSON.stringify({comboBatchId:comboId,code})});
    if(result.completed){if(status)status.textContent='COMPLETED';showToast('Combo code matched. COMPLETED.');await loadOrders();openWarehouseSuccessfulDeliveryCombos();}
  }catch(err){if(status)status.textContent='Code unmatched. Retry.';showToast('Code unmatched. Retry.',true);}
}
function openWarehouseComboOrders(comboId) {
  const box=document.getElementById('fulfillmentDrilldown'); if(!box)return;
  const uid=String(state.user?.id||''); const rows=fulfillmentOrdersCache.filter(o=>String(o.comboBatchId||'')===String(comboId)&&String(o.assignedTransferStaffId||'')===uid);
  const done=rows.some(o=>o.comboCompletedAt);
  box.innerHTML=`<div class="flex-between"><h3>Combo Folder</h3><button class="btn small" onclick="openWarehouseSuccessfulDeliveryCombos()">Back</button></div>${done?'<strong class="success-text">COMPLETED</strong>':''}${renderFulfillmentOrderTable(rows)}`;
}
function orderProductTypeCount(o) {
  return new Set((o.items || []).map(i => String(i.productId || i.name || '')).filter(Boolean)).size;
}
function orderDeliveryClass(o) {
  if (String(o.deliveryOption || '').toUpperCase() === 'HOME_DELIVERY') return 'home-delivery-order-row';
  if (['FREE','PICKUP','PARTNER_SPOT','PARTNER_PICKUP'].includes(String(o.deliveryOption || '').toUpperCase())) return 'free-delivery-order-row';
  return '';
}
function renderDeliveryPartnerOrderTable(rows) {
  if (!rows.length) return '<p class="muted mt-12">No orders found.</p>';
  const isBoyAccount = currentFulfillmentPanel() === 'delivery_partner_boys';
  return `<div class="table-wrap mt-12"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Products</th><th>Delivery Option</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(o => {
    const cancelled = String(o.status || '').toUpperCase() === 'CANCELLED';
    let action = '';
    if (!cancelled && !isBoyAccount && o.fulfillmentStage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') {
      const opts = fulfillmentPartnerDeliveryBoys.map(b => `<option value="BOY:${b.id}">${b.name}</option>`).join('');
      action = `<select class="mt-8" id="partner-order-action-${o.id}" onchange="handlePartnerOrderAction('${o.id}', this.value)"><option value="">Select Action</option><optgroup label="1. Delivery boys">${opts}</optgroup><option value="DELIVERED">2. Delivered</option></select>`;
    }
    if (!cancelled && isBoyAccount && o.fulfillmentStage === 'DP_DELIVERY_BOY') action = `<button class="btn small primary" onclick="updateFulfillmentStage('${o.id}','DP_DELIVERED')">Successfully Delivered</button>`;
    if (!cancelled && ['delivery_partner','delivery_partner_manager','delivery_partner_staff'].includes(currentFulfillmentPanel()) && o.fulfillmentStage === 'DP_DELIVERED') action += ` <button class="btn small primary" onclick="openReturnProductsForOrder('${o.id}')">RETURN PRODUCT</button>`;
    const cancelVerifyInfo = cancelled && ['delivery_partner','delivery_partner_boys'].includes(currentFulfillmentPanel()) ? `<br><strong>Status - ${o.cancelVerifyStatus === 'VERIFIED' ? 'VERIFIED' : 'UNVERIFY'}</strong>${o.cancelVerifyStatus === 'VERIFIED' ? '<br><span style="color:#067647;font-weight:700">✓</span>' : ''}` : '';
    if (cancelled && currentFulfillmentPanel() === 'delivery_partner' && o.cancelVerifyStatus !== 'VERIFIED') action += ` <button type="button" class="btn small primary" onclick="verifyCancelledOrder('${o.id}')">Verify</button>`;
    return `<tr class="${cancelled ? 'cancelled-order-row' : orderDeliveryClass(o)}"><td><strong>${o.id}</strong><br><small>${new Date(o.createdAt).toLocaleString()}</small></td><td>${o.customerName || '-'}</td><td>Total Products: <strong>${orderProductTypeCount(o)}</strong></td><td>${o.deliveryOptionLabel || (o.deliveryOption === 'HOME_DELIVERY' ? 'Please provide home delivery (NOT FREE)' : 'Go to Delivery partner spot taken products (FREE)')}</td><td>₹${o.totalAmount ?? 0}</td><td>${cancelled ? `CANCELLED<br><small>Cancelled by: ${o.cancelledBy || 'Unknown'}</small>${cancelVerifyInfo}` : (o.status || 'CONFIRMED')}</td><td><button class="btn small" onclick="openOrderBillModal('${o.id}')">Bill</button> <button class="btn small" onclick="openOrderCustodyModal('${o.id}')">Track</button>${action ? '<br>' + action : ''}${cancelled && canShowCancelledOrderRemove(o) ? ` <button class="btn small danger" onclick="removeCancelledOrder('${o.id}')">Remove</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
async function handlePartnerOrderAction(orderId, value) {
  if (!value) return;
  if (value === 'DELIVERED') {
    await updateFulfillmentStage(orderId, 'DP_DELIVERED');
    return;
  }
  if (value.startsWith('BOY:')) {
    const boyId = value.slice(4);
    if (!boyId) return showToast('Please select a delivery boy.', true);
    await updateFulfillmentStage(orderId, 'DP_DELIVERY_BOY', boyId);
  }
}

function fulfillmentStageLabel(key) { return fulfillmentStagesCache.find(s => s.key === key)?.label || key || 'New Order'; }
function currentFulfillmentPanel() { return state.viewingPanel || state.user?.role || ''; }
function isFulfillmentAdmin() { return ['admin','admin_manager','admin_staff','delivery_boys_admin'].includes(currentFulfillmentPanel()); }
function isWarehouseAdminPanel() { return currentFulfillmentPanel() === 'warehouse_admin'; }
function renderFulfillmentHome(wrap, adminView, warehouseView) {
  fulfillmentSelectedStage = '';
  fulfillmentSelectedOrg = null;
  fulfillmentSelectedStaff = null;
  fulfillmentSelectedPartner = null;
  const currentUserId = state.user?.id;
  const currentFunctions = state.user?.warehouseFunctions || [];
  const staffView = warehouseView && !isWarehouseAdminPanel();
  const warehouseAdminStages = ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'];
  const visibleStages = staffView
    ? fulfillmentStagesCache.filter(stage => ['PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(stage.key))
    : (warehouseView ? fulfillmentStagesCache.filter(stage => warehouseAdminStages.includes(stage.key)) : fulfillmentStagesCache);
  const cards = visibleStages.map(stage => {
    let stageOrders = fulfillmentOrdersCache.filter(o => (o.fulfillmentStage || 'NEW_ORDER') === stage.key);
    if (staffView) {
      if (stage.key === 'PENDING_READY_ORDER') stageOrders = stageOrders.filter(o => String(o.assignedReadyStaffId || '') === String(currentUserId));
      if (stage.key === 'CONFIRM_READY_ORDER') stageOrders = stageOrders.filter(o => String(o.confirmedReadyStaffId || '') === String(currentUserId));
      if (['TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(stage.key)) stageOrders = stageOrders.filter(o => String(o.assignedTransferStaffId || '') === String(currentUserId));
    }
    return `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:78px" onclick="openFulfillmentStage('${stage.key}')"><strong>${stage.label}</strong><div class="muted mt-8">${stageOrders.length} Orders</div></button>`;
  }).join('');
  const successfulDeliveryCard = (currentFulfillmentPanel() === 'delivery_boys_warehouse' || currentFunctions.includes('TRANSFER_TO_DELIVERY_BOY')) ? `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:78px" onclick="openWarehouseSuccessfulDeliveryCombos()"><strong>DISPATCHED</strong><div class="muted mt-8">Combo folders</div></button>` : '';
  wrap.innerHTML = `<p class="muted">${adminView ? 'Orders warehouse-wise dekhein.' : 'Sirf aapke warehouse ke assigned orders aur tasks yahan dikhenge.'}</p><div class="grid-3 mt-12">${cards}${successfulDeliveryCard}</div><div id="fulfillmentDrilldown" class="mt-16"></div>`;
}
function openAssignedWarehouseOrders() {
  fulfillmentSelectedStage = '';
  fulfillmentSelectedOrg = null;
  fulfillmentSelectedStaff = null;
  fulfillmentSelectedPartner = null;
  const box = document.getElementById('fulfillmentDrilldown');
  if (!box) return;
  const mine = fulfillmentOrdersCache.filter(o => String(o.assignedWarehouseStaffId || '') === String(state.user?.id || ''));
  box.innerHTML = `<div class="flex-between"><h3>Assigned Orders</h3><button class="btn small" onclick="loadOrders()">Back</button></div>${renderFulfillmentOrderTable(mine)}`;
}

function openFulfillmentStage(stage) {
  fulfillmentSelectedStage = stage;
  fulfillmentSelectedOrg = null;
  fulfillmentSelectedStaff = null;
  fulfillmentSelectedPartner = null;
  renderFulfillmentDrilldown();
}
function renderFulfillmentDrilldown() {
  const box = document.getElementById('fulfillmentDrilldown');
  if (!box) return;
  const adminView = isFulfillmentAdmin();
  const warehouseAdmin = isWarehouseAdminPanel();
  const actorId = state.user?.id;
  let rows = fulfillmentOrdersCache.filter(o => (o.fulfillmentStage || 'NEW_ORDER') === fulfillmentSelectedStage);
  const actorFunctions = state.user?.warehouseFunctions || [];
  if (!adminView && !warehouseAdmin) {
    if (fulfillmentSelectedStage === 'PENDING_READY_ORDER') rows = rows.filter(o => String(o.assignedReadyStaffId || '') === String(actorId));
    if (fulfillmentSelectedStage === 'CONFIRM_READY_ORDER') rows = rows.filter(o => String(o.confirmedReadyStaffId || '') === String(actorId));
    if (['TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(fulfillmentSelectedStage)) rows = rows.filter(o => String(o.assignedTransferStaffId || '') === String(actorId));
  }
  const orgKey = adminView ? 'warehouseId' : 'partnerId';
  const orgNameKey = adminView ? 'warehouseName' : 'partnerName';
  const title = fulfillmentStageLabel(fulfillmentSelectedStage);

  // Transfer hierarchy: Admin = Warehouse > Delivery Partner > Delivery Boy > Orders.
  // Warehouse Admin = Delivery Partner > Delivery Boy > Orders.
  if (fulfillmentSelectedStage === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY') {
    const scopedRows = adminView
      ? (fulfillmentSelectedOrg ? rows.filter(o => String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id)) : rows)
      : rows;

    if (adminView && !fulfillmentSelectedOrg) {
      const grouped = new Map();
      scopedRows.forEach(o => { const id=o.warehouseId||'UNASSIGNED'; if(!grouped.has(id)) grouped.set(id,{id,name:o.warehouseName||id,orders:[]}); grouped.get(id).orders.push(o); });
      const groups=[...grouped.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
      box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">Warehouse-wise orders</p></div><button class="btn small" onclick="loadOrders()">Back to 6 Options</button></div>${groups.length?`<div class="grid-2 mt-12">${groups.map(g=>`<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentOrg('${encodeURIComponent(String(g.id))}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>`:'<p class="muted mt-12">No orders in this option.</p>'}`;
      return;
    }

    if (!fulfillmentSelectedPartner) {
      const grouped = new Map();
      scopedRows.forEach(o => { const id=o.partnerId||'UNASSIGNED'; if(!grouped.has(id)) grouped.set(id,{id,name:o.partnerName||id,orders:[]}); grouped.get(id).orders.push(o); });
      const groups=[...grouped.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
      box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${adminView ? `${fulfillmentSelectedOrg?.name || ''} — ` : ''}Delivery Partner-wise orders</p></div><button class="btn small" onclick="${adminView ? 'fulfillmentSelectedOrg=null;fulfillmentSelectedPartner=null;renderFulfillmentDrilldown()' : 'loadOrders()'}">Back</button></div>${groups.length?`<div class="grid-2 mt-12">${groups.map(g=>`<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentTransferPartner('${encodeURIComponent(String(g.id))}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>`:'<p class="muted mt-12">No orders for this delivery partner.</p>'}`;
      return;
    }

    const partnerRows = scopedRows.filter(o => String(o.partnerId || 'UNASSIGNED') === String(fulfillmentSelectedPartner.id));
    if (!fulfillmentSelectedStaff) {
      const grouped = new Map();
      partnerRows.forEach(o => { const id=o.assignedTransferStaffId||'UNASSIGNED'; if(!grouped.has(id)) grouped.set(id,{id,name:o.assignedTransferStaffName||'Not Assigned',orders:[]}); grouped.get(id).orders.push(o); });
      const groups=[...grouped.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
      box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedPartner.name} — Delivery Boy-wise orders</p></div><button class="btn small" onclick="fulfillmentSelectedPartner=null;renderFulfillmentDrilldown()">Back to Delivery Partners</button></div>${groups.length?`<div class="grid-2 mt-12">${groups.map(g=>`<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentTransferBoy('${encodeURIComponent(String(g.id))}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>`:'<p class="muted mt-12">No assigned delivery boy orders.</p>'}`;
      return;
    }
    const boyRows = partnerRows.filter(o => String(o.assignedTransferStaffId || 'UNASSIGNED') === String(fulfillmentSelectedStaff.id));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedPartner.name} — ${fulfillmentSelectedStaff.name} — Orders</p></div><button class="btn small" onclick="fulfillmentSelectedStaff=null;renderFulfillmentDrilldown()">Back to Delivery Boys</button></div>${renderFulfillmentOrderTable(boyRows)}`;
    return;
  }

  if (warehouseAdmin && fulfillmentSelectedStage === 'PENDING_READY_ORDER' && fulfillmentSelectedOrg && !fulfillmentSelectedStaff) {
    const partnerRows = rows.filter(o => String(o.partnerId || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id));
    const byStaff = new Map();
    partnerRows.forEach(o => { const id = o.assignedReadyStaffId || 'UNASSIGNED'; if (!byStaff.has(id)) byStaff.set(id, { id, name: o.assignedReadyStaffName || 'Not Assigned', orders: [] }); byStaff.get(id).orders.push(o); });
    const groups = [...byStaff.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedOrg.name} — Staff-wise Pending Ready Orders</p></div><button class="btn small" onclick="fulfillmentSelectedOrg=null;renderFulfillmentDrilldown()">Back</button></div>${groups.length?`<div class="grid-2 mt-12">${groups.map(g=>`<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentStaff('${String(g.id).replace(/'/g,"\\'")}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>`:'<p class="muted mt-12">No pending ready orders.</p>'}`;
    return;
  }
  if (warehouseAdmin && fulfillmentSelectedStage === 'PENDING_READY_ORDER' && fulfillmentSelectedStaff) {
    const staffRows = rows.filter(o => String(o.assignedReadyStaffId || 'UNASSIGNED') === String(fulfillmentSelectedStaff.id) && String(o.partnerId || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedOrg.name} — ${fulfillmentSelectedStaff.name}</p></div><button class="btn small" onclick="fulfillmentSelectedStaff=null;renderFulfillmentDrilldown()">Back to Staff</button></div>${renderFulfillmentOrderTable(staffRows)}`;
    return;
  }
  if (adminView && fulfillmentSelectedOrg && !fulfillmentSelectedStaff) {
    const warehouseRows = rows.filter(o => String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id));
    const byPartner = new Map();
    warehouseRows.forEach(o => { const id = o.partnerId || 'UNASSIGNED'; if (!byPartner.has(id)) byPartner.set(id, { id, name: o.partnerName || id, orders: [] }); byPartner.get(id).orders.push(o); });
    const groups = [...byPartner.values()].sort((a,b) => String(a.name).localeCompare(String(b.name)));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedOrg.name} — Delivery Partner-wise orders</p></div><button class="btn small" onclick="fulfillmentSelectedOrg=null;renderFulfillmentDrilldown()">Back to Warehouses</button></div>${groups.length ? `<div class="grid-2 mt-12">${groups.map(g => `<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentPartner('${String(g.id).replace(/'/g,"\'")}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>` : '<p class="muted mt-12">No orders for this warehouse.</p>'}`;
    return;
  }
  if (adminView && fulfillmentSelectedOrg && fulfillmentSelectedStaff) {
    const partnerRows = rows.filter(o => String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id) && String(o.partnerId || 'UNASSIGNED') === String(fulfillmentSelectedStaff.id));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedOrg.name} — ${fulfillmentSelectedStaff.name}</p></div><button class="btn small" onclick="fulfillmentSelectedStaff=null;renderFulfillmentDrilldown()">Back to Delivery Partners</button></div>${renderFulfillmentOrderTable(partnerRows)}`;
    return;
  }
  if (!fulfillmentSelectedOrg) {
    const grouped = new Map();
    rows.forEach(o => { const id = o[orgKey] || 'UNASSIGNED'; if (!grouped.has(id)) grouped.set(id, { id, name: o[orgNameKey] || id, orders: [] }); grouped.get(id).orders.push(o); });
    const groups = [...grouped.values()].sort((a,b) => String(a.name).localeCompare(String(b.name)));
    box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${adminView ? 'Warehouse-wise orders' : 'Delivery Partner-wise orders'}</p></div><button class="btn small" onclick="loadOrders()">Back to 6 Options</button></div>${groups.length ? `<div class="grid-2 mt-12">${groups.map(g => `<button type="button" class="card subcard" style="text-align:left;cursor:pointer" onclick="openFulfillmentOrg('${String(g.id).replace(/'/g,"\\'")}')"><strong>${g.name}</strong><div class="muted mt-8">${g.orders.length} Orders</div></button>`).join('')}</div>` : '<p class="muted mt-12">No orders in this option.</p>'}`;
    return;
  }
  const orgRows = rows.filter(o => String(o[orgKey] || 'UNASSIGNED') === String(fulfillmentSelectedOrg.id));
  box.innerHTML = `<div class="flex-between"><div><h3>${title}</h3><p class="muted">${fulfillmentSelectedOrg.name}</p></div><button class="btn small" onclick="fulfillmentSelectedOrg=null;fulfillmentSelectedStaff=null;renderFulfillmentDrilldown()">Back</button></div>${renderFulfillmentOrderTable(orgRows)}`;
}
function openFulfillmentOrg(id) {
  const adminView = isFulfillmentAdmin();
  const key = adminView ? 'warehouseId' : 'partnerId';
  const nameKey = adminView ? 'warehouseName' : 'partnerName';
  const o = fulfillmentOrdersCache.find(x => String(x[key] || 'UNASSIGNED') === String(id));
  fulfillmentSelectedOrg = { id, name: o?.[nameKey] || id };
  fulfillmentSelectedStaff = null;
  fulfillmentSelectedPartner = null;
  renderFulfillmentDrilldown();
}

function openFulfillmentTransferPartner(id) {
  id = decodeURIComponent(id);
  const order = fulfillmentOrdersCache.find(o => String(o.partnerId || 'UNASSIGNED') === String(id)
    && (fulfillmentSelectedStage !== 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' || !isFulfillmentAdmin() || String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg?.id || '')));
  fulfillmentSelectedPartner = { id, name: order?.partnerName || id };
  fulfillmentSelectedStaff = null;
  renderFulfillmentDrilldown();
}
function openFulfillmentTransferBoy(id) {
  id = decodeURIComponent(id);
  const order = fulfillmentOrdersCache.find(o => String(o.assignedTransferStaffId || 'UNASSIGNED') === String(id)
    && (!isFulfillmentAdmin() || String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg?.id || ''))
    && (!fulfillmentSelectedPartner || String(o.partnerId || 'UNASSIGNED') === String(fulfillmentSelectedPartner.id)));
  fulfillmentSelectedStaff = { id, name: order?.assignedTransferStaffName || 'Not Assigned' };
  renderFulfillmentDrilldown();
}
function openFulfillmentPartner(id) {
  const order = fulfillmentOrdersCache.find(o => String(o.warehouseId || 'UNASSIGNED') === String(fulfillmentSelectedOrg?.id) && String(o.partnerId || 'UNASSIGNED') === String(id));
  fulfillmentSelectedStaff = { id, name: order?.partnerName || id };
  renderFulfillmentDrilldown();
}
function openFulfillmentStaff(id) {
  const staff = fulfillmentWarehouseStaff.find(x => String(x.id) === String(id));
  const order = fulfillmentOrdersCache.find(x => String(x.assignedReadyStaffId || 'UNASSIGNED') === String(id));
  fulfillmentSelectedStaff = { id, name: staff?.name || order?.assignedReadyStaffName || id };
  renderFulfillmentDrilldown();
}
function canShowCancelledOrderRemove(o) {
  const panel = currentFulfillmentPanel();
  const stage = String(o.fulfillmentStage || 'NEW_ORDER');
  const actorId = String(state.user?.id || '');
  const funcs = state.user?.warehouseFunctions || [];
  if (['admin','admin_manager','admin_staff','delivery_boys_admin'].includes(panel)) return true;
  if (panel === 'warehouse_admin') return ['NEW_ORDER','CONFIRM_READY_ORDER'].includes(stage);
  if (['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel)) return (stage === 'PENDING_READY_ORDER' && funcs.includes('READY_ORDER') && String(o.assignedReadyStaffId || '') === actorId) || (stage === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' && funcs.includes('TRANSFER_TO_DELIVERY_BOY') && String(o.assignedTransferStaffId || '') === actorId);
  if (panel === 'delivery_partner') return ['CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','DP_DELIVERY_BOY'].includes(stage);
  // Delivery Partner managers, staff and delivery boys cannot remove cancelled orders.
  if (['delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(panel)) return false;
  return false;
}

function renderFulfillmentOrderTable(rows) {
  if (!rows.length) return '<p class="muted mt-12">No orders found.</p>';
  const panel = currentFulfillmentPanel();
  const isWhAdmin = panel === 'warehouse_admin';
  const isAdmin = isFulfillmentAdmin();
  const isWarehousePanel = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel);
  const actorId = state.user?.id;
  const funcs = state.user?.warehouseFunctions || [];
  const readyStaff = fulfillmentWarehouseStaff.filter(s => (s.warehouseFunctions || []).includes('READY_ORDER'));
  const transferStaff = fulfillmentWarehouseStaff.filter(s => (s.warehouseFunctions || []).includes('TRANSFER_TO_DELIVERY_BOY'));
  const actionSelect = (o) => {
    const current = o.fulfillmentStage || 'NEW_ORDER';
    let opts = `<option value="">${fulfillmentStageLabel(current)}</option>`;
    if (isWhAdmin && current === 'NEW_ORDER') opts += `<optgroup label="Ready Order">${readyStaff.map(s=>`<option value="assign_ready:${s.id}">${s.name}</option>`).join('')}</optgroup>`;
    if (isWhAdmin && current === 'CONFIRM_READY_ORDER') opts += `<optgroup label="Transfer to delivery boy for delivery partner">${transferStaff.map(s=>`<option value="assign_transfer:${s.id}">${s.name}</option>`).join('')}</optgroup>`;
    if (isAdmin) opts += fulfillmentStagesCache.filter(s=>!['READY_ORDER','PENDING_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY'].includes(s.key)).map(s=>`<option value="stage:${s.key}" ${s.key===current?'selected':''}>${s.label}</option>`).join('');
    if (!isAdmin && !isWhAdmin && funcs.includes('READY_ORDER') && current === 'PENDING_READY_ORDER' && String(o.assignedReadyStaffId||'') === String(actorId)) opts += `<option value="stage:CONFIRM_READY_ORDER">Confirm Ready Order</option>`;
    if (!isAdmin && !isWhAdmin && funcs.includes('TRANSFER_TO_DELIVERY_BOY') && current === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' && String(o.assignedTransferStaffId||'') === String(actorId)) opts += `<option value="stage:CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED">Delivery boy delivered successfully to delivery partner</option>`;
    return `<select class="mt-8" onchange="handleFulfillmentAction('${o.id}',this.value);this.value=''"><option value="">Action: ${fulfillmentStageLabel(current)}</option>${opts}</select>`;
  };
  const custodyOptions = isWhAdmin ? [{ key: 'WAREHOUSE', label: 'Warehouse' }, { key: 'WAREHOUSE_DELIVERY_BOY', label: 'Warehouse delivery boy' }, { key: 'DELIVERY_PARTNER', label: 'Delivery partner' }] : [];
  const assignMarkedControl = isWarehousePanel ? `<select id="warehouseBulkAction"><option value="">Mark orders first, then select Action</option></select><button type="button" class="btn small primary" onclick="bulkApplyWarehouseAction()">Assign Orders</button>` : '';
  const bulkTrackControl = isWhAdmin ? `<select id="warehouseBulkTrackStage"><option value="">Select Track Status</option>${custodyOptions.map(s=>`<option value="${s.key}">${s.label}</option>`).join('')}</select><button type="button" class="btn small primary" onclick="bulkUpdateWarehouseTrack()">Update Track</button>` : '';
  const bulkBar = isWarehousePanel ? `<div class="card subcard mt-12" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>Marked Orders:</strong>${bulkTrackControl}${assignMarkedControl}<span class="muted">Mark or Mark All orders first.</span></div>` : '';
  return `${bulkBar}<div class="table-wrap mt-12"><table><thead><tr>${isWarehousePanel ? '<th><input type="checkbox" aria-label="Mark all orders" onchange="toggleWarehouseMarkAll(this)"></th>' : ''}<th>Order ID</th><th>Customer</th><th>Delivery Partner</th><th>Products</th><th>Delivery Option</th><th>Total</th><th>Payment / Refund</th><th>Actions</th></tr></thead><tbody>${rows.map(o => {
    const cancelled = String(o.status||'').toUpperCase()==='CANCELLED';
    const cancelInfo = cancelled ? `<br><small>Cancelled by: ${o.cancelledBy || 'Unknown'}</small>` : '';
    const isAssignedReadyOrderStaff = ['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(currentFulfillmentPanel()) && String(o.fulfillmentStage || '') === 'PENDING_READY_ORDER' && String(o.assignedReadyStaffId || '') === String(state.user?.id || '');
    const warehouseCancel = (isAdmin || isWhAdmin) && !cancelled && !['DELIVERED'].includes(String(o.status||'').toUpperCase()) ? `<br><button class="btn small danger mt-8" onclick="cancelWarehouseOrder('${o.id}')">Cancel</button>` : '';
    const assignedStaffInfo = isWarehousePanel && o.assignedWarehouseStaffName ? `<br><small class="muted">Assigned to: ${o.assignedWarehouseStaffName}</small>` : '';
    return `<tr class="${cancelled ? 'cancelled-order-row' : orderDeliveryClass(o)}" data-order-stage="${o.fulfillmentStage || 'NEW_ORDER'}" data-assigned-ready="${o.assignedReadyStaffId || ''}" data-assigned-transfer="${o.assignedTransferStaffId || ''}">${isWarehousePanel ? `<td><input type="checkbox" class="warehouse-order-mark" value="${o.id}" aria-label="Mark ${o.id}" onchange="refreshWarehouseBulkActionOptions()"></td>` : ''}<td><strong>${o.id}<br><small>${new Date(o.createdAt).toLocaleString()}</small></strong>${warehouseCancel}${assignedStaffInfo}</td><td>${o.customerName || '-'}${cancelInfo}</td><td>${o.partnerName || o.partnerId || '-'}</td><td>Total Products: <strong>${orderProductTypeCount(o)}</strong></td><td>${o.deliveryOptionLabel || (o.deliveryOption === 'HOME_DELIVERY' ? 'Please provide home delivery (NOT FREE)' : 'Go to Delivery partner spot taken products (FREE)')}</td><td>₹${o.totalAmount ?? 0}</td><td>${o.paymentStatus || 'PENDING'}${Number(o.refundAmount||0)>0?`<br><strong>Refund ₹${o.refundAmount}</strong> (REFUND DUE)`:'<br><small>No refund</small>'}</td><td><button class="btn small primary" onclick="openOrderBillModal('${o.id}')">Bill</button> <button class="btn small" onclick="openOrderCustodyModal('${o.id}')">Track</button><br>${actionSelect(o)}${cancelled && canShowCancelledOrderRemove(o) ? ` <button class="btn small danger" onclick="removeCancelledOrder('${o.id}')">Remove</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function toggleWarehouseMarkAll(master) {
  document.querySelectorAll('.warehouse-order-mark').forEach(box => { box.checked = !!master.checked; });
  refreshWarehouseBulkActionOptions();
}
function refreshWarehouseBulkActionOptions() {
  const select = document.getElementById('warehouseBulkAction');
  if (!select) return;
  const markedRows = [...document.querySelectorAll('.warehouse-order-mark:checked')].map(box => box.closest('tr')).filter(Boolean);
  const panel = currentFulfillmentPanel();
  const isWhAdmin = panel === 'warehouse_admin';
  const funcs = state.user?.warehouseFunctions || [];
  const actorId = String(state.user?.id || '');
  const options = new Map();
  const add = (value, label) => { if (!options.has(value)) options.set(value, label); };
  if (isWhAdmin) {
    // Keep the Warehouse Admin bulk dropdown identical to the actions available
    // in each order's own Action dropdown. Do not expose any additional stages.
    if (markedRows.some(r => r.dataset.orderStage === 'NEW_ORDER')) {
      fulfillmentWarehouseStaff.filter(s => (s.warehouseFunctions || []).includes('READY_ORDER')).forEach(s => add(`assign_ready:${s.id}`, s.name));
    }
    if (markedRows.some(r => r.dataset.orderStage === 'CONFIRM_READY_ORDER')) {
      fulfillmentWarehouseStaff.filter(s => (s.warehouseFunctions || []).includes('TRANSFER_TO_DELIVERY_BOY')).forEach(s => add(`assign_transfer:${s.id}`, s.name));
    }
  } else {
    if (funcs.includes('READY_ORDER') && markedRows.some(r => r.dataset.orderStage === 'PENDING_READY_ORDER' && String(r.dataset.assignedReady) === actorId)) add('stage:CONFIRM_READY_ORDER', 'Confirm Ready Order');
    if (funcs.includes('TRANSFER_TO_DELIVERY_BOY') && markedRows.some(r => r.dataset.orderStage === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' && String(r.dataset.assignedTransfer) === actorId)) add('stage:CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED', 'Delivery boy delivered successfully to delivery partner');
  }
  const previous = select.value;
  const readyOptions = [...options].filter(([value]) => value.startsWith('assign_ready:'));
  const transferOptions = [...options].filter(([value]) => value.startsWith('assign_transfer:'));
  let optionHtml = '';
  if (isWhAdmin) {
    if (readyOptions.length) optionHtml += `<optgroup label="Ready Order">${readyOptions.map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}</optgroup>`;
    if (transferOptions.length) optionHtml += `<optgroup label="Transfer to delivery boy for delivery partner">${transferOptions.map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}</optgroup>`;
  } else {
    optionHtml = [...options].map(([value,label]) => `<option value="${value}">${label}</option>`).join('');
  }
  select.innerHTML = `<option value="">${markedRows.length ? 'Action: Select Action' : 'Action: Mark orders first'}</option>` + optionHtml;
  if (options.has(previous)) select.value = previous;
}
async function bulkUpdateWarehouseTrack() {
  const ids = [...document.querySelectorAll('.warehouse-order-mark:checked')].map(box => box.value);
  const stage = document.getElementById('warehouseBulkTrackStage')?.value || '';
  if (!ids.length) return showToast('Please mark at least one order.', true);
  if (!stage) return showToast('Please select Track Status.', true);
  const label = (window.__omniCustodyStages || []).find(s => s.key === stage)?.label || stage;
  if (!confirm(`${ids.length} marked order(s) ka Track Status ${label} karna hai?`)) return;
  try {
    for (const id of ids) await api(`/api/orders/${encodeURIComponent(id)}/custody`, { method:'POST', body:JSON.stringify({stage, holder:label, note:'Bulk track update from Warehouse panel'}) });
    await loadOrders();
    showToast('Marked orders Track updated successfully.');
  } catch (err) { showToast(err.message, true); }
}

async function bulkApplyWarehouseAction() {
  const ids = [...document.querySelectorAll('.warehouse-order-mark:checked')].map(box => box.value);
  const action = document.getElementById('warehouseBulkAction')?.value || '';
  if (!ids.length) return showToast('Please mark at least one order.', true);
  if (!action) return showToast('Please select an Action for marked orders.', true);
  let stage = '';
  let assignedStaffId = '';
  if (action.startsWith('assign_ready:')) { stage = 'PENDING_READY_ORDER'; assignedStaffId = action.slice('assign_ready:'.length); }
  else if (action.startsWith('assign_transfer:')) { stage = 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY'; assignedStaffId = action.slice('assign_transfer:'.length); }
  else if (action.startsWith('stage:')) stage = action.slice(6);
  if (!stage) return showToast('Invalid action selected.', true);
  const select = document.getElementById('warehouseBulkAction');
  const label = select?.selectedOptions?.[0]?.textContent || stage;
  if (!confirm(`${ids.length} marked order(s) par “${label}” action apply karna hai?`)) return;
  const button = [...document.querySelectorAll('button')].find(b => b.getAttribute('onclick') === 'bulkApplyWarehouseAction()');
  if (button) { button.disabled = true; button.textContent = 'Processing...'; }
  try {
    const comboBatchId = stage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED' ? String(Math.floor(100000000000000 + Math.random() * 900000000000000)) : '';
    const comboCode = stage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED' ? String(Math.floor(100000 + Math.random() * 900000)) : '';
    for (const id of ids) {
      await api(`/api/orders/${encodeURIComponent(id)}/fulfillment-stage`, { method:'POST', body:JSON.stringify({ stage, assignedStaffId, comboBatchId, comboCode }) });
    }
    await loadOrders();
    document.querySelectorAll('.warehouse-order-mark').forEach(box => { box.checked = false; });
    const markAll = document.querySelector('input[aria-label="Mark all orders"]');
    if (markAll) markAll.checked = false;
    showToast(`${ids.length} marked order(s) par “${label}” action successfully apply ho gaya.`);
  } catch (err) {
    await loadOrders();
    showToast(`Action apply nahi ho saka: ${err.message}`, true);
  } finally {
    if (button) { button.disabled = false; button.textContent = 'Assign Orders'; }
  }
}

async function bulkAssignWarehouseStaff() {
  const ids = [...document.querySelectorAll('.warehouse-order-mark:checked')].map(box => box.value);
  const staffId = document.getElementById('warehouseBulkAssignStaff')?.value || '';
  if (!ids.length) return showToast('Please mark at least one order.', true);
  if (!staffId) return showToast('Please select a warehouse staff account.', true);
  const staff = fulfillmentWarehouseStaff.find(s => String(s.id) === String(staffId));
  if (!staff) return showToast('Selected staff account was not found.', true);
  if (!confirm(`${ids.length} marked order(s) ${staff.name} ko assign karna hai?`)) return;
  const button = [...document.querySelectorAll('button')].find(b => b.getAttribute('onclick') === 'bulkAssignWarehouseStaff()');
  if (button) { button.disabled = true; button.textContent = 'Assigning...'; }
  try {
    const result = await api('/api/orders/warehouse-bulk-assign', { method:'POST', body:JSON.stringify({ orderIds: ids, staffId }) });
    if (!result || result.ok !== true) throw new Error(result?.error || 'Order assignment was not completed.');
    await loadOrders();
    document.querySelectorAll('.warehouse-order-mark').forEach(box => { box.checked = false; });
    const markAll = document.querySelector('input[aria-label="Mark all orders"]');
    if (markAll) markAll.checked = false;
    showToast(`${result.assignedCount || ids.length} order(s) ${result.staff?.name || staff.name} ko successfully assign ho gaye. Staff apne login mein Assigned Orders kholkar dekh sakta hai.`);
  } catch (err) { showToast(`Assign failed: ${err.message}`, true); }
  finally { if (button) { button.disabled = false; button.textContent = 'Assign Orders'; } }
}

async function cancelWarehouseOrder(orderId) {
  if (!confirm('Kya aap is order ko cancel karna chahte hain?')) return;
  try { await api(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method:'POST', body:JSON.stringify({}) }); await loadOrders(); showToast('Order cancelled by Warehouse.'); }
  catch (err) { showToast(err.message, true); }
}

async function handleFulfillmentAction(orderId, value) {
  if (!value) return;
  if (value.startsWith('assign_ready:')) return updateFulfillmentStage(orderId, 'PENDING_READY_ORDER', value.slice('assign_ready:'.length));
  if (value.startsWith('assign_transfer:')) return updateFulfillmentStage(orderId, 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY', value.slice('assign_transfer:'.length));
  if (value.startsWith('stage:')) return updateFulfillmentStage(orderId, value.slice(6));
}
function renderSimpleOrders(list) {
  const wrap = document.getElementById('ordersList'); if (!wrap) return;
  const customerView = currentFulfillmentPanel() === 'customer';
  wrap.innerHTML = list.length ? `<div class="table-wrap"><table><thead><tr><th>Order ID</th><th>${customerView ? 'Order Details' : 'Customer'}</th><th>WH / DP</th><th>Delivery Option</th><th>Total</th><th>Status / Fulfillment</th><th>Actions</th></tr></thead><tbody>${list.map(o=>`<tr class="${String(o.status||'').toUpperCase()==='CANCELLED' ? 'cancelled-order-row' : orderDeliveryClass(o)}"><td><strong>${o.id}<br><small>${new Date(o.createdAt).toLocaleString()}</small></strong>${customerView && !['CANCELLED','DELIVERED'].includes(String(o.status||'').toUpperCase()) ? ` <br><button class="btn small danger mt-8" onclick="cancelCustomerOrder('${o.id}')">Cancel</button>` : ''}</td><td>${customerView ? (o.items||[]).map(i=>`${i.name} × ${i.qty}`).join('<br>') : (o.customerName||'-')}</td><td>${o.warehouseName||'-'}<br>${o.partnerName||'-'}</td><td>${o.deliveryOptionLabel || (o.deliveryOption === 'HOME_DELIVERY' ? 'Please provide home delivery (NOT FREE)' : 'Go to Delivery partner spot taken products (FREE)')}</td><td>₹${o.totalAmount||0}</td><td>${o.status||'CONFIRMED'}${String(o.status||'').toUpperCase()==='CANCELLED' ? `<br><small>Cancelled by: ${o.cancelledBy || 'Unknown'}</small>` : ''}<br><small>${fulfillmentStageLabel(o.cancelledAtStage || o.fulfillmentStage || 'NEW_ORDER')}${String(o.status||'').toUpperCase()==='CANCELLED' ? ' — ORDER CANCELLED AT THIS STAGE' : ''}</small></td><td><button class="btn small primary" onclick="openOrderBillModal('${o.id}')">Bill</button> <button class="btn small" onclick="openOrderCustodyModal('${o.id}')">Track</button>${!customerView && String(o.status||'').toUpperCase()==='CANCELLED' && canShowCancelledOrderRemove(o) ? ` <button class="btn small danger" onclick="removeCancelledOrder('${o.id}')">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No orders yet.</p>';
}
async function cancelCustomerOrder(orderId) {
  if (!confirm('Kya aap is order ko cancel karna chahte hain?')) return;
  try { await api(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method:'POST', body:JSON.stringify({}) }); await loadOrders(); showToast('Order cancelled.'); }
  catch (err) { showToast(err.message, true); }
}

async function updateFulfillmentStage(orderId, stage, assignedStaffId = '') {
  const previousOrg = fulfillmentSelectedOrg ? { ...fulfillmentSelectedOrg } : null;
  try {
    await api(`/api/orders/${encodeURIComponent(orderId)}/fulfillment-stage`, { method:'POST', body:JSON.stringify({stage, assignedStaffId}) });
    await loadOrders();
    if (['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(currentFulfillmentPanel())) openDeliveryPartnerFulfillment(stage === 'DP_DELIVERED' ? 'DP_DELIVERED' : 'DP_DELIVERY_BOY');
    else { openFulfillmentStage(stage); if (previousOrg) openFulfillmentOrg(previousOrg.id); }
    showToast('Order fulfillment updated.');
  } catch(err) { showToast(err.message,true); }
}

async function openOrderBillModal(orderId) {
  try {
    const d = await api(`/api/orders/${encodeURIComponent(orderId)}/bill`);
    const b = d.bill;
    const body = document.getElementById('orderBillBody');
    body.innerHTML = `
      <div class="bill-box">
        <div class="bill-header">
          <div>
            <h3>Invoice: ${b.invoiceNo}</h3>
            <small class="muted">Order: ${b.orderId} • ${new Date(b.createdAt).toLocaleString()}</small>
          </div>
          <div>
            <strong>${b.payment.status}</strong><br>
            <small>${b.payment.method} • ${b.payment.receivingAccount}</small>
          </div>
        </div>
        <div class="row-2 mb-16">
          <div>
            <strong>Customer Details</strong>
            <p class="muted">${b.customer.name} (${b.customer.code})<br>Mob: ${b.customer.mobile}<br>${b.customer.address}</p>
          </div>
          <div>
            <strong>Warehouse &amp; Delivery Partner</strong>
            <p class="muted">WH: ${b.warehouse.name}<br>DP: ${b.deliveryPartner.name}<br>Ref: ${b.payment.referenceId || '-'}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Product</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead>
            <tbody>${b.items.map((i) => `<tr><td>${i.code}</td><td>${i.name} ${i.size ? `(${i.size})` : ''}</td><td>${i.unitLabel}</td><td>₹${i.unitPrice}</td><td>₹${i.lineTotal}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        ${Array.isArray(b.removedProducts) && b.removedProducts.length ? `<div class="cart-bill-card"><h3>Products Remove</h3><div class="table-wrap"><table><thead><tr><th>Product</th><th>Removed Quantity</th></tr></thead><tbody>${b.removedProducts.map(r => `<tr><td>${r.name}</td><td>${r.unitLabel || r.qty}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
        <div class="mt-12" style="text-align:right;">
          <div>Subtotal: <strong>₹${b.subtotal}</strong></div>
          <div>Delivery Option: <strong>${b.deliveryOptionLabel || 'Go to Delivery partner spot taken products (FREE)'}</strong></div>
          <div>Tax / GST: <strong>₹${b.taxAmount}</strong></div>
          <div style="font-size:1.15rem;margin-top:6px;">Grand Total: <strong>₹${b.grandTotal}</strong></div>
          ${Number(b.refundAmount || 0) > 0 ? `<div style="color:#b42318;margin-top:6px;">Refund Amount: <strong>₹${b.refundAmount}</strong> (${b.refundStatus})</div>` : `<div class="muted mt-8">Refund: No refund applicable</div>`}
          ${String(b.status || '').toUpperCase() !== 'CANCELLED' && !String(b.cancelledAt || '').trim() && (((['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(state.viewingPanel || state.user?.role) && String(b.fulfillmentStage || '') === 'PENDING_READY_ORDER' && String(b.assignedReadyStaffId || '') === String(state.user?.id || '')) || (['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(state.viewingPanel || state.user?.role) && String(b.fulfillmentStage || '') !== 'DP_DELIVERED'))) ? `<button type="button" class="btn primary mt-12" onclick="openOrderBillEditor('${orderId}')">Edit Bill</button>` : ''}
        </div>
      </div>
    `;
    document.getElementById('orderBillModal')?.classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
}
async function openOrderBillEditor(orderId) {
  const panel = state.viewingPanel || state.user?.role;
  const ord = fulfillmentOrdersCache.find(o => o.id === orderId) || (await api('/api/orders/scoped')).orders.find(o => o.id === orderId);
  if (!ord) return;
  if (String(ord.status || '').toUpperCase() === 'CANCELLED' || String(ord.cancelledAt || '').trim()) { showToast('Cancelled order ka bill edit nahi ho sakta.', true); return; }
  const isWarehouseReadyEditor = ['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(panel) && String(ord.fulfillmentStage || '') === 'PENDING_READY_ORDER' && String(ord.assignedReadyStaffId || '') === String(state.user?.id || '');
  const isPartnerEditor = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(panel) && String(ord.partnerId || '') === String(state.user?.partnerId || state.user?.orgId || '') && String(ord.fulfillmentStage || '') !== 'DP_DELIVERED';
  if (!isWarehouseReadyEditor && !isPartnerEditor) { showToast('You are not allowed to edit this bill.', true); return; }
  const products = fulfillmentProductsCache.length ? fulfillmentProductsCache : (await api('/api/products')).products || [];
  window.currentBillEditProducts = products;
  const productOptions = products.map(p => `<option value="${p.id}">${p.name} (${p.code || p.id})</option>`).join('');
  window.currentBillProductOptions = productOptions;
  const rows = (ord.items || []).map(i => renderBillEditCartRow(i)).join('');
  document.getElementById('orderBillBody').innerHTML = `<div class="bill-edit-cart"><h3>Edit Products — ${orderId}</h3><p class="muted">Quantity kam kar sakte hain ya product remove kar sakte hain. Quantity increase nahi kar sakte.</p><div id="billEditRows" class="cart-items-card-list">${rows}</div><div class="flex-between mt-12"><button type="button" class="btn primary" onclick="submitOrderBillEdit('${orderId}')">Submit &amp; Generate New Bill</button></div></div>`;
}
function renderBillEditCartRow(item = {}) {
  const products = window.currentBillEditProducts || [];
  const selected = products.find(p => String(p.id) === String(item.productId)) || products[0] || {};
  const productId = item.productId || selected.id || '';
  const isWeight = (item.unitMode || selected.unitMode) === 'weight';
  const qty = Number(item.qty ?? (isWeight ? 1000 : 1));
  const kg = Math.floor(qty / 1000), grams = Math.round(qty % 1000);
  const product = products.find(p => String(p.id) === String(productId)) || selected;
  const img = (Array.isArray(product.images) && product.images[0]) || product.image || '';
  const initials = String(item.name || product.name || 'P').trim().slice(0, 2).toUpperCase();
  const options = products.map(p => `<option value="${p.id}" ${String(p.id)===String(productId)?'selected':''}>${p.name} (${p.code || p.id})</option>`).join('');
  return `<div class="cart-row-card bill-edit-cart-row" data-original-qty="${qty}"><button type="button" class="cart-row-remove" title="Remove product" onclick="this.closest('.bill-edit-cart-row').remove()">×</button><div class="cart-row-thumb">${img ? `<img src="${img}" alt="${product.name || item.name || 'Product'}">` : `<span>${initials}</span>`}</div><div class="cart-row-body"><div class="cart-row-title">${item.name || product.name || 'Select Product'}</div><select class="bill-edit-product" disabled>${options}</select><div class="cart-row-meta bill-edit-unit-label">${isWeight ? `${kg}kg ${grams}g` : `${qty} pcs`}</div></div><div class="cart-row-right">${isWeight ? `<div class="cust-weight-3box bill-edit-weight-fields"><label>Kg<input class="bill-edit-kg" type="number" min="0" step="1" value="${kg}" oninput="billEditClampWeight(this)"></label><label>Gram<input class="bill-edit-gram" type="number" min="0" max="999" step="1" value="${grams}" oninput="billEditClampWeight(this)"></label></div>` : `<div class="cart-green-stepper"><button type="button" onclick="billEditPieceStep(this,-1)">−</button><span class="bill-edit-piece-value">${qty}</span></div><input class="bill-edit-piece-qty" type="number" min="1" max="${qty}" step="1" value="${qty}" oninput="const m=Number(this.max);this.value=Math.max(1,Math.min(m,Number(this.value||1)));this.closest('.bill-edit-cart-row').querySelector('.bill-edit-piece-value').textContent=this.value">`}</div></div>`;
}
function billEditProductChanged(select) {
  const row = select.closest('.bill-edit-cart-row');
  const product = (window.currentBillEditProducts || []).find(p => String(p.id) === String(select.value));
  if (!product) return;
  row.outerHTML = renderBillEditCartRow({ productId: product.id, name: product.name, unitMode: product.unitMode, qty: product.unitMode === 'weight' ? 1000 : 1 });
}
function billEditPieceStep(button, delta) {
  const row = button.closest('.bill-edit-cart-row');
  const input = row.querySelector('.bill-edit-piece-qty');
  input.value = Math.max(1, Math.min(Number(input.max || input.value), Number(input.value || 1) + Math.min(0, delta)));
  row.querySelector('.bill-edit-piece-value').textContent = input.value;
}
function billEditClampWeight(input) {
  const row = input.closest('.bill-edit-cart-row');
  const original = Number(row?.dataset.originalQty || 0);
  const kgEl = row?.querySelector('.bill-edit-kg');
  const gramEl = row?.querySelector('.bill-edit-gram');
  if (!kgEl || !gramEl) return;
  let total = Math.max(0, Number(kgEl.value || 0) * 1000 + Math.min(999, Number(gramEl.value || 0)));
  if (total > original) total = original;
  kgEl.value = Math.floor(total / 1000);
  gramEl.value = Math.round(total % 1000);
}
function addBillEditRow() {
  const wrap = document.getElementById('billEditRows'); if (!wrap) return;
  const products = window.currentBillEditProducts || [];
  if (!products.length) return showToast('No products available.', true);
  const product = products[0];
  wrap.insertAdjacentHTML('beforeend', renderBillEditCartRow({ productId: product.id, name: product.name, unitMode: product.unitMode, qty: product.unitMode === 'weight' ? 1000 : 1 }));
}
async function submitOrderBillEdit(orderId) {
  try {
    const rows = [...document.querySelectorAll('#billEditRows .bill-edit-cart-row')];
    const items = rows.map(row => {
      const productId = row.querySelector('.bill-edit-product')?.value;
      const product = (window.currentBillEditProducts || []).find(p => String(p.id) === String(productId));
      if (!product) throw new Error('Please select a valid product.');
      const qty = product.unitMode === 'weight'
        ? (Math.max(0, Number(row.querySelector('.bill-edit-kg')?.value || 0)) * 1000 + Math.max(0, Math.min(999, Number(row.querySelector('.bill-edit-gram')?.value || 0))))
        : Number(row.querySelector('.bill-edit-piece-qty')?.value || 0);
      return { productId, qty };
    });
    const res = await api(`/api/orders/${encodeURIComponent(orderId)}/bill/edit`, { method:'POST', body:JSON.stringify({items}) });
    await loadOrders();
    showToast(`New bill generated. Refund: ₹${res.bill?.refundAmount || 0}`);
    await openOrderBillModal(orderId);
  } catch(err) { showToast(err.message,true); }
}

function closeOrderBillModal() { document.getElementById('orderBillModal')?.classList.add('hidden'); }

async function openOrderCustodyModal(orderId) {
  try {
    const d = await api('/api/orders/scoped');
    const ord = (d.orders || []).find((o) => o.id === orderId);
    if (!ord) return;
    const isCustomer = (state.viewingPanel || state.user?.role) === 'customer';
    const canManuallyUpdateTrack = (state.viewingPanel || state.user?.role) === 'warehouse_admin';
    const allStages = d.custodyStages || [];
    const panelRole = state.viewingPanel || state.user?.role;
    const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
    const partnerRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
    const stages = warehouseRoles.includes(panelRole) ? allStages.filter(s => ['WAREHOUSE','WAREHOUSE_DELIVERY_BOY','DELIVERY_PARTNER'].includes(s.key))
      : partnerRoles.includes(panelRole) ? allStages.filter(s => ['DELIVERY_PARTNER_DELIVERY_BOY','DELIVERED'].includes(s.key)) : allStages;
    const currentIdx = allStages.findIndex((s) => s.key === (ord.custodyStage || 'WAREHOUSE'));

    const timelineHtml = allStages.map((s, idx) => {
      const cls = idx < currentIdx ? 'done' : (idx === currentIdx ? 'active' : '');
      const cancelledHere = String(ord.status || '').toUpperCase() === 'CANCELLED' && (ord.cancelledAtCustodyStage || ord.custodyStage || 'WAREHOUSE') === s.key;
      return `<div class="custody-step ${cls}"><strong>${idx + 1}. ${s.label}</strong>${idx === currentIdx ? ` <span class="pill" style="margin:0;">Current: ${ord.custodyHolder || s.label}</span>` : ''}${cancelledHere ? ' <span class="pill" style="margin:0;background:#fee4e2;color:#b42318">ORDER CANCELLED HERE</span>' : ''}</div>`;
    }).join('');

    const updateFormHtml = canManuallyUpdateTrack ? `
      <div class="card subcard mt-12">
        <h4>Update Product Custody</h4>
        <div class="form-grid mt-8">
          <select id="custodyStageSelect">${stages.map((s) => `<option value="${s.key}" ${s.key === ord.custodyStage ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
          <input type="text" id="custodyHolderInput" placeholder="Person / Warehouse / DP Name" value="${ord.custodyHolder || ''}" />
          <input type="text" id="custodyNoteInput" placeholder="Note (optional)" />
          <button type="button" class="btn primary" onclick="submitOrderCustodyUpdate('${ord.id}')">Update Status</button>
        </div>
      </div>` : '';

    const historyHtml = (ord.custodyHistory || []).map((h) => `<li><small><strong>${h.label}</strong> — ${h.holder} (${new Date(h.at).toLocaleString()}) ${h.note ? `• ${h.note}` : ''}</small></li>`).join('');

    document.getElementById('orderCustodyBody').innerHTML = `
      <p><strong>Order:</strong> ${ord.id} • <strong>Payment:</strong> ${ord.paymentStatus} (${ord.paymentMethod})</p>
      <div class="custody-timeline">${timelineHtml}</div>
      ${updateFormHtml}
      <div class="mt-12"><strong>History</strong><ul>${historyHtml || '<li class="muted">No updates yet.</li>'}</ul></div>
    `;
    document.getElementById('orderCustodyModal')?.classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
}
function closeOrderCustodyModal() { document.getElementById('orderCustodyModal')?.classList.add('hidden'); }

async function submitOrderCustodyUpdate(orderId) {
  try {
    await api(`/api/orders/${encodeURIComponent(orderId)}/custody`, {
      method: 'POST',
      body: JSON.stringify({
        stage: document.getElementById('custodyStageSelect')?.value,
        holder: document.getElementById('custodyHolderInput')?.value.trim(),
        note: document.getElementById('custodyNoteInput')?.value.trim()
      })
    });
    closeOrderCustodyModal();
    await loadOrders();
    showToast('Custody updated!');
  } catch (err) {
    showToast(err.message, true);
  }
}

let activeRefundLedgerTab = 'PENDING';
let refundLedgerRowsCache = [];
function showRefundLedgerTab(tab) {
  activeRefundLedgerTab = tab === 'SUCCESS' ? 'SUCCESS' : 'PENDING';
  const title = document.getElementById('refundLedgerTabTitle');
  if (title) title.innerHTML = `<h3>${activeRefundLedgerTab === 'PENDING' ? 'Refund Pending Payment' : 'Refund Successfully Payment'}</h3>`;
  document.getElementById('refundLedgerBulkTools')?.classList.toggle('hidden', activeRefundLedgerTab !== 'PENDING' || !['admin','warehouse_admin'].includes(currentFulfillmentPanel()));
  renderRefundLedger();
}
async function loadPaymentLedger() {
  try {
    const d = await api('/api/refund-ledger');
    refundLedgerRowsCache = d.refunds || [];
    const sourceBox = document.getElementById('refundLedgerSourceAccount');
    if (sourceBox) { const b=d.adminBankDetails||{}; sourceBox.innerHTML = d.canPay ? `<div class="card subcard mb-12"><h4>Refund Payment Source — Admin Bank Account</h4><p>Account Holder: <strong>${b.accountHolderName||'Not configured'}</strong></p><p>Account Number: <strong>${b.accountNumber||'-'}</strong></p><p>Bank: ${b.bankName||'-'} · Branch: ${b.branchName||'-'}</p><p>IFSC: ${b.ifsc||'-'}</p></div>` : ''; }
    const canPay = !!d.canPay;
    document.getElementById('refundLedgerBulkTools')?.classList.toggle('hidden', activeRefundLedgerTab !== 'PENDING' || !canPay);
    renderRefundLedger();
  } catch (err) { showToast(err.message, true); }
}
function renderRefundLedger() {
  const wrap = document.getElementById('refundLedgerTableWrap'); if (!wrap) return;
  const panel = currentFulfillmentPanel();
  const rows = refundLedgerRowsCache.filter(r => activeRefundLedgerTab === 'PENDING' ? r.status === 'PENDING' : r.status === 'SUCCESS');
  if (!rows.length) { wrap.innerHTML = `<p class="muted">${activeRefundLedgerTab === 'PENDING' ? 'No refund pending payment.' : 'No successfully paid refunds.'}</p>`; updateRefundLedgerSelectedTotal(); return; }
  const group = (arr,key) => arr.reduce((m,r)=>{const k=String(r[key]||'UNASSIGNED');(m[k] ||= []).push(r);return m;},{});
  const canPay = ['admin','warehouse_admin'].includes(panel);
  const orderCard = r => `<section class="card subcard mt-8"><div class="flex-between"><div><h4>Order ID: ${r.orderId}</h4><p>Customer: <strong>${r.customerName||'-'}</strong> · ${r.customerMobile||''}</p><p><strong>Refund Amount: ₹${Number(r.amount||0).toFixed(2)}</strong></p></div>${canPay && r.status==='PENDING' ? `<label><input class="refund-ledger-mark" type="checkbox" value="${r.id}" onchange="updateRefundLedgerSelectedTotal()"> Mark</label>` : `<span class="pill">${r.status==='SUCCESS'?'SUCCESSFULLY PAID':'REFUND PENDING'}</span>`}</div><div class="card subcard mt-8"><h4>Customer Bank Account</h4><p>Account Holder: <strong>${r.bankDetails?.accountHolderName||'-'}</strong></p><p>Account Number: <strong>${r.bankDetails?.accountNumber||'-'}</strong></p><p>Bank: ${r.bankDetails?.bankName||'-'} · Branch: ${r.bankDetails?.branchName||'-'}</p><p>IFSC: ${r.bankDetails?.ifsc||'-'}</p></div><div class="table-wrap mt-8"><table><thead><tr><th>Product</th><th>Quantity</th><th>Refund Amount</th></tr></thead><tbody>${(r.products||[]).map(p=>`<tr><td>${p.productName||'-'}</td><td>${p.qty??'-'} ${p.unitLabel||''}</td><td>₹${Number(p.amount||0).toFixed(2)}</td></tr>`).join('')}</tbody></table></div>${r.status==='SUCCESS'?`<p class="success-text mt-8">Successfully · UTR: ${r.utr||'-'} · Paid: ${r.paidAt?new Date(r.paidAt).toLocaleString('en-IN'):'-'}</p>`:''}</section>`;
  let html='';
  if(panel==='admin') Object.entries(group(rows,'warehouseId')).forEach(([wid,wr])=>{html+=`<section class="card subcard mt-12"><h3>Warehouse: ${wr[0].warehouseName||wid}</h3>`;Object.entries(group(wr,'partnerId')).forEach(([pid,pr])=>{html+=`<section class="card subcard mt-8"><h4>Delivery Partner: ${pr[0].partnerName||pid}</h4>`;Object.entries(group(pr,'customerId')).forEach(([cid,cr])=>{html+=`<h4 class="mt-8">Customer: ${cr[0].customerName||cid}</h4>${cr.map(orderCard).join('')}`;});html+='</section>';});html+='</section>';});
  else if(panel==='warehouse_admin') Object.entries(group(rows,'partnerId')).forEach(([pid,pr])=>{html+=`<section class="card subcard mt-12"><h3>Delivery Partner: ${pr[0].partnerName||pid}</h3>`;Object.entries(group(pr,'customerId')).forEach(([cid,cr])=>{html+=`<h4 class="mt-8">Customer: ${cr[0].customerName||cid}</h4>${cr.map(orderCard).join('')}`;});html+='</section>';});
  else Object.entries(group(rows,'customerId')).forEach(([cid,cr])=>{html+=`<section class="card subcard mt-12"><h3>Customer: ${cr[0].customerName||cid}</h3>${cr.map(orderCard).join('')}</section>`;});
  wrap.innerHTML=html; updateRefundLedgerSelectedTotal();
}
function toggleAllRefundLedgerMarks(checked){document.querySelectorAll('.refund-ledger-mark').forEach(el=>el.checked=checked);updateRefundLedgerSelectedTotal();}
function updateRefundLedgerSelectedTotal(){const selected=[...document.querySelectorAll('.refund-ledger-mark:checked')].map(el=>refundLedgerRowsCache.find(r=>r.id===el.value)).filter(Boolean);const total=selected.reduce((s,r)=>s+Number(r.amount||0),0);const box=document.getElementById('refundLedgerSelectedTotal');if(box)box.innerHTML=`<strong>Selected Orders: ${selected.length} · Selected Refund Total: ₹${total.toFixed(2)}</strong>`;const all=document.getElementById('refundLedgerMarkAll');if(all){const checks=[...document.querySelectorAll('.refund-ledger-mark')];all.checked=checks.length>0&&checks.every(x=>x.checked);}}
async function paySelectedRefunds(){const ids=[...document.querySelectorAll('.refund-ledger-mark:checked')].map(el=>el.value);if(!ids.length){showToast('Pehle refund orders Mark karein.',true);return;}const total=ids.reduce((s,id)=>s+Number(refundLedgerRowsCache.find(r=>r.id===id)?.amount||0),0);if(!confirm(`${ids.length} customer refunds ka total ₹${total.toFixed(2)} hai. Customer bank details verify karein. Bank transfer apne bank app/netbanking se karne ke baad hi yahan continue karein.`))return;const utr=prompt('Bank se transfer complete hone ke baad UTR / transaction reference number enter karein.');if(!utr)return;try{await api('/api/refund-ledger/pay-selected',{method:'POST',body:JSON.stringify({refundIds:ids,utr})});await loadPaymentLedger();showRefundLedgerTab('SUCCESS');showToast('Refund payment records successfully updated.');}catch(err){showToast(err.message,true);}}

function initWarehouseStockSelector() {
  const sel = document.getElementById('whStockSelector');
  if (!sel) return;
  sel.innerHTML = (state.warehouses || []).map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
  if (sel.value) loadSeparateWarehouseStock(sel.value);
}

async function loadSeparateWarehouseStock(whId) {
  if (!whId) return;
  try {
    const d = await api(`/api/stock/warehouse/${encodeURIComponent(whId)}`);
    document.getElementById('whStockSummary').innerHTML = `
      <div class="stat-box"><strong>${d.total}</strong><span>Total Products</span></div>
      <div class="stat-box"><strong>${d.outOfStock.length}</strong><span>Out of Stock</span></div>
      <div class="stat-box"><strong>${d.lowStock.length}</strong><span>Low Stock</span></div>
      <div class="stat-box"><strong>${d.inStock.length}</strong><span>Healthy Stock</span></div>
    `;
    const renderTbl = (title, arr) => `
      <h3 class="mt-12">${title} (${arr.length})</h3>
      ${arr.length ? `<div class="table-wrap mt-8"><table><thead><tr><th>Code</th><th>Product</th><th>Stock</th><th>Alert Level</th></tr></thead><tbody>${arr.map((p) => `<tr><td>${p.code}</td><td>${p.name}</td><td>${p.totalStock}</td><td>${p.lowStockThreshold}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">None.</p>'}
    `;
    document.getElementById('whStockTablesWrap').innerHTML =
      renderTbl('Out of Stock', d.outOfStock) +
      renderTbl('Low Stock', d.lowStock) +
      renderTbl('In Stock', d.inStock);
  } catch (err) { showToast(err.message, true); }
}

function initPnlWarehouseSelector() {
  const sel = document.getElementById('pnlWhSelector');
  if (!sel) return;
  sel.innerHTML = (state.warehouses || []).map((w) => `<option value="${w.id}">${w.firmName || w.name} (${w.id})</option>`).join('');
  if (sel.value) loadSeparateWarehousePnL(sel.value);
}

async function loadSeparateWarehousePnL(whId) {
  if (!whId) return;
  try {
    const d = await api(`/api/pnl/warehouse/${encodeURIComponent(whId)}`);
    document.getElementById('pnlWhContent').innerHTML = `
      <div class="stats-row mb-16">
        <div class="stat-box"><strong>₹${Number(d.grossSales||0).toFixed(2)}</strong><span>Total Sales (${d.ordersCount} Orders)</span></div>
        <div class="stat-box"><strong class="pnl-loss">−₹${Number(d.cancelledAmount||0).toFixed(2)}</strong><span>Cancelled Order Amount</span></div>
        <div class="stat-box"><strong class="pnl-loss">−₹${Number(d.returnedAmount||0).toFixed(2)}</strong><span>Return Product Amount</span></div>
        <div class="stat-box"><strong>₹${Number(d.revenue||0).toFixed(2)}</strong><span>FINAL SALES AMOUNT</span></div>
        <div class="stat-box"><strong>₹${d.cogs}</strong><span>Product Cost (COGS)</span></div>
        <div class="stat-box"><strong>₹${d.totalExpenses}</strong><span>WH Expenses</span></div>
        <div class="stat-box"><strong class="${d.netProfit >= 0 ? 'pnl-profit' : 'pnl-loss'}">₹${d.netProfit}</strong><span>${d.status}</span></div>
      </div>
      ${isStrictAdminPanel() ? `
        <div class="card subcard mb-16">
          <h4>Add Expense for ${d.warehouse.firmName || d.warehouse.name}</h4>
          <div class="row-3 mt-8">
            <input type="text" id="whExpTitle" placeholder="Expense title (Rent, Staff, etc.)" />
            <input type="number" id="whExpAmount" placeholder="Amount (₹)" min="0" />
            <button type="button" class="btn primary" onclick="submitPnlExpense('warehouse', '${whId}')">+ Add Expense</button>
          </div>
        </div>` : ''}
      <h4>Orders under ${d.warehouse.firmName || d.warehouse.name}</h4>
      <div class="table-wrap mt-8">${d.orders.length ? `<table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>${d.orders.map((o) => `<tr><td>${o.id}</td><td>${o.customerName}</td><td>₹${o.totalAmount}</td><td>${o.paymentStatus || 'PENDING'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No orders for this warehouse.</p>'}</div>
    `;
  } catch (err) { showToast(err.message, true); }
}

function initPnlPartnerSelector() {
  const sel = document.getElementById('pnlDpSelector');
  if (!sel) return;
  sel.innerHTML = (state.deliveryPartners || []).map((p) => `<option value="${p.id}">${p.firmName || p.name} (${p.id})</option>`).join('');
  if (sel.value) loadSeparatePartnerPnL(sel.value);
}

async function loadSeparatePartnerPnL(dpId) {
  if (!dpId) return;
  try {
    const d = await api(`/api/pnl/partner/${encodeURIComponent(dpId)}`);
    document.getElementById('pnlDpContent').innerHTML = `
      <div class="stats-row mb-16">
        <div class="stat-box"><strong>₹${Number(d.grossSales||0).toFixed(2)}</strong><span>Total Sales (${d.ordersCount} Orders)</span></div>
        <div class="stat-box"><strong class="pnl-loss">−₹${Number(d.cancelledAmount||0).toFixed(2)}</strong><span>Cancelled Order Amount</span></div>
        <div class="stat-box"><strong class="pnl-loss">−₹${Number(d.returnedAmount||0).toFixed(2)}</strong><span>Return Product Amount</span></div>
        <div class="stat-box"><strong>₹${Number(d.revenue||0).toFixed(2)}</strong><span>FINAL SALES AMOUNT</span></div>
        <div class="stat-box"><strong>₹${d.cogs}</strong><span>Product Cost (COGS)</span></div>
        <div class="stat-box"><strong>₹${d.totalExpenses}</strong><span>DP Expenses</span></div>
        <div class="stat-box"><strong class="${d.netProfit >= 0 ? 'pnl-profit' : 'pnl-loss'}">₹${d.netProfit}</strong><span>${d.status}</span></div>
      </div>
      ${isStrictAdminPanel() ? `
        <div class="card subcard mb-16">
          <h4>Add Expense for ${d.partner.firmName || d.partner.name}</h4>
          <div class="row-3 mt-8">
            <input type="text" id="dpExpTitle" placeholder="Expense title (Fuel, Payout, RTO)" />
            <input type="number" id="dpExpAmount" placeholder="Amount (₹)" min="0" />
            <button type="button" class="btn primary" onclick="submitPnlExpense('partner', '${dpId}')">+ Add Expense</button>
          </div>
        </div>` : ''}
      <h4>Orders under ${d.partner.firmName || d.partner.name}</h4>
      <div class="table-wrap mt-8">${d.orders.length ? `<table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>${d.orders.map((o) => `<tr><td>${o.id}</td><td>${o.customerName}</td><td>₹${o.totalAmount}</td><td>${o.paymentStatus || 'PENDING'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No orders for this delivery partner.</p>'}</div>
    `;
  } catch (err) { showToast(err.message, true); }
}

async function submitPnlExpense(scope, targetId) {
  const title = document.getElementById(scope === 'warehouse' ? 'whExpTitle' : 'dpExpTitle')?.value.trim();
  const amount = Number(document.getElementById(scope === 'warehouse' ? 'whExpAmount' : 'dpExpAmount')?.value || 0);
  if (!title || amount <= 0) return showToast('Valid title and amount enter karein.', true);
  try {
    await api('/api/pnl/expenses', { method: 'POST', body: JSON.stringify({ scope, targetId, title, amount }) });
    showToast('Expense added!');
    if (scope === 'warehouse') loadSeparateWarehousePnL(targetId);
    else loadSeparatePartnerPnL(targetId);
  } catch (err) { showToast(err.message, true); }
}
// ==================== END OMNICART EXTENSIONS ====================


function toGramsSlab(val, unit) {
  return unit === 'kg' ? Number(val || 0) * 1000 : Number(val || 0);
}

function getProductQuantityLimits(prod) {
  const entry = prod?.purchaseEntries?.[0] || {};
  const weight = prod?.unitMode === 'weight';
  const min = Math.max(0, Number(entry.minQty ?? 1) * (weight && entry.minQtyUnit === 'kg' ? 1000 : 1));
  const maxRaw = entry.maxQty;
  const max = maxRaw === '' || maxRaw === null || maxRaw === undefined ? Infinity : Math.max(min, Number(maxRaw) * (weight && entry.maxQtyUnit === 'kg' ? 1000 : 1));
  return { min, max };
}

function calculateProductAmount(prod, rawQtyOrGrams) {
  const slabs = (prod?.purchaseEntries?.[0]?.slabs || []).filter(s => s.customerVisible !== false);
  if ((prod?.purchaseEntries?.[0]?.slabs || []).length && !slabs.length) return { valid: false, amount: 0, rateLabel: '' };
  if (prod?.unitMode === 'weight') {
    const grams = Number(rawQtyOrGrams || 0);
    const limits = getProductQuantityLimits(prod);
    if (grams < limits.min || grams > limits.max) return { valid: false, amount: 0, rateLabel: '' };
    const matched = slabs.find((slab) => grams >= toGramsSlab(slab.min, slab.minUnit || 'g') && grams <= toGramsSlab(slab.max, slab.maxUnit || 'g'))
      || slabs[slabs.length - 1] || slabs[0];
    const ratePerKg = Number(matched?.ratePerKg ?? prod.mrp ?? 100);
    const amt = Math.round((grams / 1000 * ratePerKg) * 100) / 100;
    const rateLabel = `₹${ratePerKg}/kg`;
    return { valid: true, amount: amt, rateLabel, slab: matched };
  }
  const qty = Math.max(1, Number(rawQtyOrGrams || 1));
  const matched = slabs.find((s) => qty >= Number(s.min || 0) && qty <= Number(s.max || Infinity))
    || slabs[slabs.length - 1]
    || slabs[0];
  const rate = Number(matched?.rate ?? prod.mrp ?? 10);
  return { valid: true, amount: Math.round(qty * rate * 100) / 100, rateLabel: `₹${rate}/pc` };
}

function stepCustomerPieceQty(prefix, productId, delta) {
  const valEl = document.getElementById(`${prefix}PieceVal_${productId}`);
  const amtEl = document.getElementById(`${prefix}Amt_${productId}`);
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  const prod = all.find((x) => x.id === productId);
  if (!valEl || !prod) return;
  const limits = getProductQuantityLimits(prod);
  const next = Math.min(limits.max, Math.max(0, Number(valEl.textContent || 0) + delta));
  valEl.textContent = String(next);
  if (next === 0) {
    if (amtEl) amtEl.value = '₹0';
  } else {
    const calc = calculateProductAmount(prod, next);
    if (amtEl) amtEl.value = `₹${calc.amount}`;
  }
}

function onCustomerWeightInput(prefix, productId) {
  const kgEl = document.getElementById(`${prefix}Kg_${productId}`);
  const gEl = document.getElementById(`${prefix}G_${productId}`);
  const amtEl = document.getElementById(`${prefix}Amt_${productId}`);
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  const prod = all.find((x) => x.id === productId);
  if (!kgEl || !gEl || !amtEl || !prod) return;
  if (gEl.value !== '' && Number(gEl.value) > 999) {
    gEl.value = 999;
  }
  const totalGrams = Math.max(0, Number(kgEl.value || 0) * 1000 + Number(gEl.value || 0));
  const calc = calculateProductAmount(prod, totalGrams);
  const limits = getProductQuantityLimits(prod);
  amtEl.value = totalGrams === 0 ? '₹0' : (totalGrams < limits.min ? `Min ${limits.min}g` : (totalGrams > limits.max ? `Max ${limits.max}g` : `₹${calc.amount}`));
}

function renderCustomerCartControls(p, prefix) {
  const isCust = (state.viewingPanel || state.user?.role) === 'customer';
  const unitLabel = p.unitMode === 'weight' ? 'g' : 'pcs';
  if (!isCust) {
    const defaultAddQty = p.unitMode === 'weight' ? 100 : 1;
    return `
      <div class="row-2" style="align-items:center;">
        <input type="number" id="${prefix}BuyQty_${p.id}" min="1" value="${defaultAddQty}" />
        <button class="btn small primary" ${p.totalStock <= 0 ? 'disabled' : ''} onclick="addToCartFromCategory('${p.id}', '${prefix}')">${p.totalStock <= 0 ? 'Out of Stock' : `Add (${unitLabel})`}</button>
      </div>`;
  }
  const savedItem = (state.cartItemsMap && state.cartItemsMap[p.id]) ? state.cartItemsMap[p.id] : null;
  if (p.unitMode === 'weight') {
    const savedGrams = savedItem ? Math.max(0, Number(savedItem.qty || 0)) : 0;
    const initKg = Math.floor(savedGrams / 1000);
    const initG = savedGrams % 1000;
    const initAmt = savedItem ? Number(savedItem.lineTotal || 0) : 0;
    return `
      <div>
        <div class="cust-weight-3box">
          <label>Kg<input type="number" id="${prefix}Kg_${p.id}" min="0" step="1" value="${initKg}" oninput="onCustomerWeightInput('${prefix}', '${p.id}')" /></label>
          <label>Gram<input type="number" id="${prefix}G_${p.id}" min="0" max="999" step="1" value="${initG}" oninput="onCustomerWeightInput('${prefix}', '${p.id}')" /></label>
          <label>Amount<input type="text" id="${prefix}Amt_${p.id}" class="cust-amt-readonly" readonly tabindex="-1" value="₹${initAmt}" /></label>
        </div>
        <button class="btn small primary" style="width:100%;" ${p.totalStock <= 0 ? 'disabled' : ''} onclick="addToCartFromCategory('${p.id}', '${prefix}')">${p.totalStock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button>
      </div>`;
  }
  const initQty = savedItem ? Math.max(0, Number(savedItem.qty || 0)) : 0;
  const initAmt = savedItem ? Number(savedItem.lineTotal || 0) : 0;
  return `
    <div>
      <div class="cust-qty-stepper">
        <button type="button" class="cust-qty-btn minus" onclick="stepCustomerPieceQty('${prefix}', '${p.id}', -1)">−</button>
        <span id="${prefix}PieceVal_${p.id}" class="cust-qty-val">${initQty}</span>
        <button type="button" class="cust-qty-btn plus" onclick="stepCustomerPieceQty('${prefix}', '${p.id}', 1)">+</button>
        <input type="text" id="${prefix}Amt_${p.id}" class="cust-amt-readonly" readonly tabindex="-1" value="₹${initAmt}" style="max-width:92px;" />
      </div>
      <button class="btn small primary" style="width:100%;" ${p.totalStock <= 0 ? 'disabled' : ''} onclick="addToCartFromCategory('${p.id}', '${prefix}')">${p.totalStock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button>
    </div>`;
}


function syncCustomerProductListQuantities() {
  const isCust = (state.viewingPanel || state.user?.role) === 'customer';
  if (!isCust) return;
  const all = state.productData.globalAllProducts || state.productData.allProducts || [];
  const map = state.cartItemsMap || {};
  all.forEach((p) => {
    const saved = map[p.id];
    ['cat', 'fs'].forEach((prefix) => {
      if (p.unitMode === 'weight') {
        const kgEl = document.getElementById(`${prefix}Kg_${p.id}`);
        const gEl = document.getElementById(`${prefix}G_${p.id}`);
        const amtEl = document.getElementById(`${prefix}Amt_${p.id}`);
        if (kgEl || gEl || amtEl) {
          const grams = saved ? Math.max(0, Number(saved.qty || 0)) : 0;
          if (kgEl) kgEl.value = Math.floor(grams / 1000);
          if (gEl) gEl.value = grams % 1000;
          if (amtEl) amtEl.value = saved ? `₹${Number(saved.lineTotal || 0)}` : '₹0';
        }
      } else {
        const valEl = document.getElementById(`${prefix}PieceVal_${p.id}`);
        const amtEl = document.getElementById(`${prefix}Amt_${p.id}`);
        if (valEl || amtEl) {
          if (valEl) valEl.textContent = saved ? String(Math.max(0, Number(saved.qty || 0))) : '0';
          if (amtEl) amtEl.value = saved ? `₹${Number(saved.lineTotal || 0)}` : '₹0';
        }
      }
    });
  });
}

// Customer-facing presentation helpers; existing search and shopping logic remain unchanged.
function startCustomerVoiceSearch() {
  const input = document.getElementById('prodSearchInput');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!input) return;
  if (!SpeechRecognition) {
    showToast('Voice search is not supported in this browser. Please use text search.', true);
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    const spoken = event.results?.[0]?.[0]?.transcript || '';
    input.value = spoken;
    handleProductSearchInput(spoken);
  };
  recognition.onerror = () => showToast('Voice search could not hear you. Please try again.', true);
  recognition.start();
}

(function initCustomerBannerSlider() {
  let active = 0;
  let timer;
  const track = document.getElementById('customerBannerTrack');
  const dots = Array.from(document.querySelectorAll('#customerBannerDots button'));
  if (!track || !dots.length) return;
  const show = (index) => {
    active = (index + dots.length) % dots.length;
    track.style.transform = `translateX(-${active * 100}%)`;
    dots.forEach((dot, i) => dot.classList.toggle('active', i === active));
  };
  const restart = () => { clearInterval(timer); timer = setInterval(() => show(active + 1), 4200); };
  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); restart(); }));
  show(0); restart();
})();


// Common search control for lists across every panel except the Customer Panel.
function installPanelListSearch() {
  const panel = state.viewingPanel || state.user?.role || '';
  if (panel === 'customer') {
    document.querySelectorAll('.panel-list-search').forEach(el => el.remove());
    document.querySelectorAll('[data-list-search-ready="1"]').forEach(el => { delete el.dataset.listSearchReady; });
    return;
  }
  const candidates = Array.from(document.querySelectorAll('.table-wrap, [id$="List"], [id$="TableWrap"], [id$="Grid"]'));
  candidates.forEach((target) => {
    if (!target || target.id === 'productsGrid' || target.dataset.listSearchReady === '1') return;
    if (!target.children.length) return;
    target.dataset.listSearchReady = '1';
    const search = document.createElement('div');
    search.className = 'panel-list-search';
    search.innerHTML = '<input type="search" class="panel-list-search-input" placeholder="Search this list..." aria-label="Search this list">';
    target.parentNode.insertBefore(search, target);
    const input = search.querySelector('input');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      const table = target.querySelector('table');
      if (table) {
        table.querySelectorAll('tbody tr').forEach(row => { row.style.display = !q || row.textContent.toLowerCase().includes(q) ? '' : 'none'; });
      } else {
        Array.from(target.children).forEach(child => { child.style.display = !q || child.textContent.toLowerCase().includes(q) ? '' : 'none'; });
      }
    });
  });
}
const __listSearchObserver = new MutationObserver(() => installPanelListSearch());
if (document.body) __listSearchObserver.observe(document.body, { childList: true, subtree: true });
setTimeout(installPanelListSearch, 0);


// ==================== ORDER CANCEL INFORMATION & STOCK SETTLEMENT ====================
Object.assign(PAGE_LABELS, {
  order_cancel_information: 'Order Cancel Information',
  all_cancel_orders: 'All Cancel Order Pending List',
  cancel_stock_settlement: 'Complete Cancel Stock Settlement'
});

const _cancelBaseGetRoleMenuConfig = getRoleMenuConfig;
getRoleMenuConfig = function() {
  const items = _cancelBaseGetRoleMenuConfig();
  const panel = state.viewingPanel || state.user?.role || 'customer';
  if (panel !== 'customer') items.push({
    id: 'order_cancel_information',
    navLabel: 'Order Cancel Information',
    cardTitle: 'Order Cancel Information',
    cardDesc: 'All cancelled orders aur stock settlement information dekhein.'
  });
  return items;
};

let cancelOrderListMode = 'pending';
let cancelUnremovedMode = false;

const _cancelBaseNavigateTo = navigateTo;
navigateTo = function(pageId, pushHistory = true, isBackNav = false) {
  const panel = state.viewingPanel || state.user?.role || 'customer';
  const cancelPages = ['order_cancel_information', 'all_cancel_orders', 'cancel_stock_settlement'];
  if (!cancelPages.includes(pageId)) return _cancelBaseNavigateTo(pageId, pushHistory, isBackNav);
  if (panel === 'customer') { showToast('Customer Panel mein Order Cancel Information available nahi hai.', true); return; }
  if (pageId === 'cancel_stock_settlement' && !['admin', 'warehouse_admin'].includes(panel)) {
    showToast('Complete Cancel Stock Settlement sirf Admin aur Warehouse Admin ke liye hai.', true);
    return;
  }
  state.previousPage = state.activePage;
  if (!isBackNav) state.navStack.push(pageId);
  state.activePage = pageId;
  document.querySelectorAll('.app-page').forEach(el => el.classList.add('hidden'));
  document.getElementById(`page_${pageId}`)?.classList.remove('hidden');
  document.getElementById('btnBackHome')?.classList.remove('hidden');
  const trail = document.getElementById('breadcrumbTrail');
  if (trail) trail.textContent = `${panel} › ${PAGE_LABELS[pageId]}`;
  renderPrimaryNav();
  if (pageId === 'order_cancel_information') renderCancelInformationOptions();
  if (pageId === 'all_cancel_orders') loadAllCancelOrders();
  if (pageId === 'cancel_stock_settlement') loadCancelStockSettlement();
  window.scrollTo({ top: 0, behavior: 'instant' });
};

function renderCancelInformationOptions() {
  const panel = state.viewingPanel || state.user?.role || 'customer';
  const wrap = document.getElementById('cancelInformationOptions');
  if (!wrap) return;
  const cards = [
    ...(panel === 'delivery_partner' ? [`<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:110px" onclick="loadPartnerUnremovedCancelOrders()"><h3>All Cancel Order Unremove List</h3><p class="muted mt-8">All cancelled orders jinko abhi remove nahi kiya gaya hai.</p></button>`] : []),
    `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:110px" onclick="openCancelOrderList('pending')"><h3>1. All Cancel Order Pending List</h3><p class="muted mt-8">Pending cancelled orders aur unki product list dekhein.</p></button>`,
    `<button type="button" class="card subcard" style="text-align:left;cursor:pointer;min-height:110px" onclick="openCancelOrderList('settled')"><h3>2. All Cancel Order Settled List</h3><p class="muted mt-8">Stock settlement complete ho chuke cancelled orders dekhein.</p></button>`
  ];
  wrap.innerHTML = cards.join('');
}

function openCancelOrderList(mode) {
  cancelUnremovedMode = false;
  cancelOrderListMode = mode === 'settled' ? 'settled' : 'pending';
  navigateTo('all_cancel_orders');
}

function toggleCancelOrderProducts(orderId) {
  const box = document.getElementById(`cancel-products-${orderId}`);
  if (box) box.classList.toggle('hidden');
}

async function verifyCancelledOrder(orderId) {
  if (!confirm(`Cancelled Order ${orderId} ko Verify karna hai?`)) return;
  try {
    await api(`/api/orders/${encodeURIComponent(orderId)}/verify-cancelled`, { method: 'POST', body: JSON.stringify({}) });
    await loadOrders();
    if (activeDeliveryPartnerFulfillmentKey) openDeliveryPartnerFulfillment(activeDeliveryPartnerFulfillmentKey);
    showToast(`${orderId}: Cancelled order verified.`);
  } catch (err) { showToast(err.message, true); }
}

async function removeCancelledOrder(orderId) {
  if (!confirm(`Cancelled Order ${orderId} ko current orders list se remove karke All Cancel Order list mein save karna hai?`)) return;
  try {
    await api(`/api/orders/${encodeURIComponent(orderId)}/remove-cancelled`, { method: 'POST', body: JSON.stringify({}) });
    await loadOrders();
    showToast(`${orderId} All Cancel Order list mein save ho gaya.`);
    if (cancelUnremovedMode) loadAllCancelOrders();
  } catch (err) { showToast(err.message, true); }
}

async function loadPartnerUnremovedCancelOrders() {
  cancelUnremovedMode = true;
  navigateTo('all_cancel_orders');
}

async function loadAllCancelOrders() {
  const wrap = document.getElementById('allCancelOrdersContent');
  if (!wrap) return;
  const isSettledList = cancelOrderListMode === 'settled';
  const panel = state.viewingPanel || state.user?.role || '';
  if (cancelUnremovedMode) {
    wrap.innerHTML = '<p class="muted">Loading unremoved cancelled orders...</p>';
    try {
      const d = await api('/api/cancel-orders/unremoved');
      const rows = d.orders || [];
      const table = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Order ID / Products</th><th>Customer</th><th>Warehouse</th><th>Amount</th><th>Verification Status</th><th>Action</th></tr></thead><tbody>${rows.map(o => { const productRows = (o.items || []).map(i => `<tr><td>${i.name || i.productName || i.productId || '-'}</td><td>${i.productId || '-'}</td><td>${i.unitLabel || i.qty || '-'}</td></tr>`).join(''); const verified = String(o.cancelVerifyStatus || '').toUpperCase() === 'VERIFIED'; const verifyStatus = verified ? '<span class="pill" style="background:#ecfdf3;color:#067647">VERIFIED ✓</span>' : '<span class="pill" style="background:#fffaeb;color:#b54708">UNVERIFY</span>'; return `<tr class="cancelled-order-row"><td><button type="button" class="btn small" onclick="toggleCancelOrderProducts('${o.id}')">Open Product</button><div id="cancel-products-${o.id}" class="hidden mt-8"><div class="table-wrap"><table><thead><tr><th>Product</th><th>Product ID</th><th>Quantity</th></tr></thead><tbody>${productRows || '<tr><td colspan="3">No product details available.</td></tr>'}</tbody></table></div></div><br><strong>${o.id}</strong></td><td>${o.customerName || '-'}</td><td>${o.warehouseName || o.warehouseId || '-'}</td><td>₹${Number(o.totalAmount || 0).toFixed(2)}</td><td>${verifyStatus}</td><td><button type="button" class="btn small primary" onclick="openOrderBillModal('${o.id}')">Open Bill</button> <button class="btn small danger" onclick="removeCancelledOrder('${o.id}')">Remove</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">No unremoved cancelled orders found.</p>';
      wrap.innerHTML = `<div class="section-head"><h2>All Cancel Order Unremove List</h2><button type="button" class="btn" onclick="navigateTo('order_cancel_information')">Back</button></div>${table}`;
    } catch (err) { wrap.innerHTML = `<p class="error-text">${err.message}</p>`; }
    return;
  }
  const title = isSettledList ? 'All Cancel Order Settled List' : 'All Cancel Order Pending List';
  wrap.innerHTML = '<p class="muted">Loading cancelled orders...</p>';
  try {
    const d = await api('/api/cancel-orders');
    const allRows = d.orders || [];
    const rows = allRows.filter(o => !!o.settled === isSettledList);
    const settlementLink = !isSettledList && ['admin', 'warehouse_admin'].includes(panel)
      ? `<div class="card subcard mt-12"><strong>Complete Cancel Stock Settlement</strong><p class="muted mt-8">Pending cancelled orders ka existing stock settlement process yahan se kholein.</p><button type="button" class="btn primary" onclick="navigateTo('cancel_stock_settlement')">Open Stock Settlement</button></div>` : '';
    const renderArchiveTable = list => list.length ? `<div class="table-wrap"><table><thead><tr><th>Order ID / Product List</th><th>Customer</th><th>Warehouse</th><th>Last Department Before Cancel</th><th>Cancelled By</th><th>Removed By</th><th>Order Amount</th><th>Stock Settlement</th><th>Removed At</th></tr></thead><tbody>${list.map(o => {
      const productRows = (o.items || []).map(i => `<tr><td>${i.name || i.productName || i.productId || '-'}</td><td>${i.productId || '-'}</td><td>${i.unitLabel || i.qty || '-'}</td></tr>`).join('');
      const productBox = `<div id="cancel-products-${o.orderId}" class="hidden mt-8"><div class="table-wrap"><table><thead><tr><th>Product</th><th>Product ID</th><th>Quantity</th></tr></thead><tbody>${productRows || '<tr><td colspan="3">No product details available.</td></tr>'}</tbody></table></div></div>`;
      return `<tr class="cancelled-order-row"><td><button type="button" class="btn small" onclick="toggleCancelOrderProducts('${o.orderId}')">Product List</button><br><strong>${o.orderId}</strong><br><small>${(o.items || []).length} product types</small>${productBox}</td><td>${o.customerName || '-'}</td><td>${o.warehouseName || o.warehouseId || '-'}</td><td><strong>${o.cancelDepartmentName || 'Order Fulfillment'}</strong><br><small>${o.cancelDepartmentStage || '-'}</small></td><td>${o.cancelledBy || '-'}</td><td>${o.removedBy || 'This account'}</td><td>₹${Number(o.totalAmount || 0).toFixed(2)}</td><td>${o.settled ? '<span class="pill" style="background:#ecfdf3;color:#067647">SETTLED</span>' : '<span class="pill" style="background:#fffaeb;color:#b54708">PENDING</span>'}</td><td>${o.removedAt ? new Date(o.removedAt).toLocaleString() : '-'}</td></tr>`;
    }).join('')}</tbody></table></div>` : `<p class="muted">${isSettledList ? 'Abhi koi settled cancelled order nahi hai.' : 'Pending cancelled order list abhi empty hai.'}</p>`;
    let content = '';
    if (!isSettledList && ['admin','warehouse_admin'].includes(panel)) {
      const groups = new Map();
      rows.forEach(o => { const key = String(o.removedByUserId || o.removedBy || 'unknown'); if (!groups.has(key)) groups.set(key, { name: o.removedBy || 'Unknown', orders: [] }); groups.get(key).orders.push(o); });
      content = [...groups.entries()].map(([key,g]) => `<button type="button" class="card subcard mt-12" style="display:block;width:100%;text-align:left;cursor:pointer" onclick="openRemovedByCancelOrders('${key}')"><h3>${g.name}</h3><p class="muted mt-8">${g.orders.length} removed cancelled orders</p></button>`).join('') || '<p class="muted">Pending cancelled order list abhi empty hai.</p>';
      window.__cancelArchiveGroups = Object.fromEntries([...groups.entries()]);
    } else content = renderArchiveTable(rows);
    wrap.innerHTML = `<div class="section-head"><h2>${title}</h2><button type="button" class="btn" onclick="navigateTo('order_cancel_information')">Back</button></div>` + content + settlementLink;
  } catch (err) { wrap.innerHTML = `<p class="error-text">${err.message}</p>`; }
}

function openRemovedByCancelOrders(userId) {
  const wrap = document.getElementById('allCancelOrdersContent');
  const group = window.__cancelArchiveGroups?.[userId];
  if (!wrap || !group) return;
  const rows = group.orders || [];
  const productRows = o => (o.items || []).map(i => `<tr><td>${i.name || i.productName || i.productId || '-'}</td><td>${i.productId || '-'}</td><td>${i.unitLabel || i.qty || '-'}</td></tr>`).join('');
  const table = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Order ID / Product List</th><th>Customer</th><th>Warehouse</th><th>Order Amount</th><th>Stock Settlement</th></tr></thead><tbody>${rows.map(o => `<tr class="cancelled-order-row"><td><button class="btn small" onclick="toggleCancelOrderProducts('${o.orderId}')">Product List</button><br><strong>${o.orderId}</strong><div id="cancel-products-${o.orderId}" class="hidden"><table><thead><tr><th>Product</th><th>Product ID</th><th>Quantity</th></tr></thead><tbody>${productRows(o) || '<tr><td colspan="3">No product details.</td></tr>'}</tbody></table></div></td><td>${o.customerName || '-'}</td><td>${o.warehouseName || o.warehouseId || '-'}</td><td>₹${Number(o.totalAmount || 0).toFixed(2)}</td><td>${o.settled ? 'SETTLED' : 'PENDING'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No cancelled orders found.</p>';
  wrap.innerHTML = `<div class="section-head"><h2>${group.name} — Removed Cancel Orders</h2><button type="button" class="btn" onclick="loadAllCancelOrders()">Back to Names</button></div>${table}`;
}

async function loadCancelStockSettlement() {
  const wrap = document.getElementById('cancelStockSettlementContent');
  if (!wrap) return;
  wrap.innerHTML = '<p class="muted">Loading stock settlement...</p>';
  try {
    const d = await api('/api/cancel-orders/settlement');
    const rows = d.orders || [];
    const summary = d.warehouses || [];
    const showProfitReversed = (state.viewingPanel || state.user?.role) === 'admin';
    const summaryHtml = `<h3>Warehouse-wise Settlement Summary</h3>${summary.length ? `<div class="table-wrap mt-8"><table><thead><tr><th>Warehouse</th><th>Total Cancel Orders</th><th>Pending Settlement</th><th>Completed Settlement</th>${showProfitReversed ? '<th>Profit Reversed</th>' : ''}</tr></thead><tbody>${summary.map(w => `<tr><td><strong>${w.warehouseName}</strong><br><small>${w.warehouseId}</small></td><td>${w.totalOrders}</td><td>${w.pendingOrders}</td><td>${w.settledOrders}</td>${showProfitReversed ? `<td>₹${Number(w.settledProfitReversed || 0).toFixed(2)}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">No warehouse settlement records.</p>'}`;
    const canSettle = d.canSettle === true;
    const controls = canSettle ? `<div class="card subcard mt-16" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" aria-label="Mark all pending cancel orders" onchange="toggleCancelSettlementMarkAll(this)"> Mark All</label><button type="button" id="cancelSettlementBtn" class="btn primary hidden" onclick="completeCancelStockSettlement()">Settlement</button><span class="muted">Pending cancelled orders mark karne ke baad Settlement option dikhega.</span></div>` : '';
    const orderRows = rows.length ? `<div class="table-wrap mt-8"><table><thead><tr>${canSettle ? '<th>Mark</th>' : ''}<th>Order ID</th><th>Warehouse</th><th>Products / Quantity</th><th>Order Amount</th>${showProfitReversed ? '<th>Profit Reversal</th>' : ''}<th>Settlement Status</th><th>Settlement Details</th></tr></thead><tbody>${rows.map(o => {
      const items = (o.items || []).map(i => `${i.name || i.productId} × ${i.unitLabel || i.qty}`).join('<br>') || '-';
      const details = (o.settlementDetails || []).map(x => `${x.productName || x.productId}: ${x.qty} ${x.unit}`).join('<br>');
      const checkbox = canSettle ? `<td>${o.settled ? '—' : `<input type="checkbox" class="cancel-settlement-mark" value="${o.orderId}" aria-label="Mark ${o.orderId}" onchange="refreshCancelSettlementButton()">`}</td>` : '';
      return `<tr>${checkbox}<td><strong>${o.orderId}</strong><br><small>Cancelled: ${o.cancelledBy || '-'}</small></td><td>${o.warehouseName || o.warehouseId}</td><td>${items}</td><td>₹${Number(o.totalAmount || 0).toFixed(2)}</td>${showProfitReversed ? `<td>₹${Number(o.profitReversed || (o.settled ? (Number(o.totalAmount || 0)-Number(o.cogs || 0)) : 0)).toFixed(2)}</td>` : ''}<td>${o.settled ? `<span class="pill" style="background:#ecfdf3;color:#067647">SETTLED</span><br><small>${o.settledAt ? new Date(o.settledAt).toLocaleString() : ''}</small>` : '<span class="pill" style="background:#fffaeb;color:#b54708">PENDING</span>'}</td><td>${details || (o.settled ? 'Stock restored' : 'Not settled yet')}</td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="muted mt-12">No cancelled orders are available for settlement.</p>';
    wrap.innerHTML = summaryHtml + controls + `<h3 class="mt-16">Cancelled Order Settlement Details</h3>` + orderRows;
  } catch (err) { wrap.innerHTML = `<p class="error-text">${err.message}</p>`; }
}

function toggleCancelSettlementMarkAll(master) {
  document.querySelectorAll('.cancel-settlement-mark').forEach(box => { box.checked = !!master.checked; });
  refreshCancelSettlementButton();
}

function refreshCancelSettlementButton() {
  const button = document.getElementById('cancelSettlementBtn');
  if (button) button.classList.toggle('hidden', !document.querySelector('.cancel-settlement-mark:checked'));
}

async function completeCancelStockSettlement() {
  const ids = [...document.querySelectorAll('.cancel-settlement-mark:checked')].map(box => box.value);
  if (!ids.length) return showToast('Please mark at least one pending cancelled order.', true);
  if (!confirm(`${ids.length} cancelled order(s) ka warehouse stock restore karke profit reversal settlement complete karna hai?`)) return;
  const button = [...document.querySelectorAll('button')].find(b => b.getAttribute('onclick') === 'completeCancelStockSettlement()');
  if (button) { button.disabled = true; button.textContent = 'Settling...'; }
  try {
    const d = await api('/api/cancel-orders/settlement', { method: 'POST', body: JSON.stringify({ orderIds: ids }) });
    await Promise.all([loadProducts(), loadCancelStockSettlement()]);
    const done = (d.completed || []).length;
    const skipped = (d.skipped || []).length;
    showToast(`Settlement complete: ${done} order(s).${skipped ? ` ${skipped} skipped.` : ''}`);
  } catch (err) { showToast(err.message, true); }
  finally { if (button) { button.disabled = false; button.textContent = 'Settlement'; } }
}
// ==================== END ORDER CANCEL INFORMATION & STOCK SETTLEMENT ====================


// ==================== WORK FLOW (MANAGEMENT PANELS ONLY) ====================
PAGE_LABELS.workflow = 'WORK FLOW';
const _workflowGetRoleMenuConfig = getRoleMenuConfig;
getRoleMenuConfig = function() {
  const items = _workflowGetRoleMenuConfig();
  const panel = state.viewingPanel || state.user?.role || '';
  if (['warehouse_admin','warehouse_manager','delivery_partner','delivery_partner_manager'].includes(panel) || isStrictAdminPanel()) {
    if (!items.some(x => x.id === 'workflow')) items.push({ id:'workflow', navLabel:'WORK FLOW', cardTitle:'WORK FLOW', cardDesc:'Staff-wise order, current stage aur transfer details dekhein.' });
  }
  return items;
};
const _workflowNavigateTo = navigateTo;
navigateTo = function(pageId, pushHistory=true, isBackNav=false) {
  const panel = state.viewingPanel || state.user?.role || '';
  if (pageId === 'workflow' && !['warehouse_admin','warehouse_manager','delivery_partner','delivery_partner_manager'].includes(panel) && !isStrictAdminPanel()) {
    showToast('WORK FLOW sirf Admin, Warehouse Admin/Manager aur Delivery Partner Admin/Manager ke liye hai.', true);
    return _workflowNavigateTo('home', pushHistory, isBackNav);
  }
  _workflowNavigateTo(pageId, pushHistory, isBackNav);
  if (pageId === 'workflow') loadWorkflow();
};
let workflowData = { orders:[], staff:[], type:'', warehouses:[], partners:[], admin:false };
let workflowAdminScope = { type:'', id:'' };
const WORKFLOW_STAGE_OPTIONS = [
  ['NEW_ORDER','New Order'],['READY_ORDER','Ready Order'],['PENDING_READY_ORDER','Pending Ready Order'],['CONFIRM_READY_ORDER','Confirm Ready Order'],['TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','Transfer to Warehouse Delivery Boy'],['CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','Warehouse Delivery Boy Delivered'],['DP_DELIVERY_BOY','Delivery Partner Delivery Boy'],['DP_DELIVERED','Successfully Delivered']
];
async function loadWorkflow() {
  const box = document.getElementById('workflowContent'); if (!box) return;
  box.innerHTML = '<p class="muted">Loading...</p>';
  try {
    const admin = isStrictAdminPanel();
    let url = '/api/workflow/scoped';
    if (admin && workflowAdminScope.type && workflowAdminScope.id) url += `?orgType=${encodeURIComponent(workflowAdminScope.type)}&orgId=${encodeURIComponent(workflowAdminScope.id)}`;
    const d = await api(url);
    workflowData = { ...d, admin };
    renderWorkflow();
  } catch(e) { box.innerHTML = `<p class="error-text">${e.message}</p>`; }
}
let workflowMarkedOrderIds = new Set();
function renderWorkflow() {
  const box = document.getElementById('workflowContent'); if (!box) return;
  const admin = !!workflowData.admin;
  let header = '';
  if (admin) {
    const whOpts = (state.warehouses||[]).map(w=>`<option value="${w.id}" ${workflowAdminScope.type==='warehouse'&&workflowAdminScope.id===w.id?'selected':''}>${w.firmName||w.name||w.id}</option>`).join('');
    const dpOpts = (state.deliveryPartners||[]).map(d=>`<option value="${d.id}" ${workflowAdminScope.type==='partner'&&workflowAdminScope.id===d.id?'selected':''}>${d.firmName||d.name||d.id}</option>`).join('');
    header = `<div class="form-grid"><label>Warehouse-wise WORK FLOW<select id="workflowAdminWarehouse" onchange="setWorkflowAdminScope('warehouse',this.value)"><option value="">Select Warehouse</option>${whOpts}</select></label><label>Delivery Partner-wise WORK FLOW<select id="workflowAdminPartner" onchange="setWorkflowAdminScope('partner',this.value)"><option value="">Select Delivery Partner</option>${dpOpts}</select></label></div>`;
    if (!workflowAdminScope.id) { box.innerHTML = `${header}<p class="muted mt-12">Pehle Warehouse ya Delivery Partner select karein.</p>`; return; }
  }
  const partnerMode = workflowData.type === 'partner';
  const stages = partnerMode ? WORKFLOW_STAGE_OPTIONS.filter(x=>['DP_DELIVERY_BOY','DP_DELIVERED'].includes(x[0])) : WORKFLOW_STAGE_OPTIONS.filter(x=>!['DP_DELIVERY_BOY','DP_DELIVERED'].includes(x[0]));
  const groups = new Map();
  workflowData.staff.forEach(st => groups.set(String(st.id), { ...st, orders:[] }));
  workflowData.orders.forEach(o => {
    const id = String(partnerMode ? (o.fulfillmentStage === 'DP_DELIVERED' ? (o.successfullyDeliveredById || o.workflowStaffId || `DELIVERED_BY_${o.successfullyDeliveredByName || 'UNKNOWN'}`) : (o.workflowStaffId || o.assignedPartnerDeliveryBoyId || 'UNASSIGNED')) : (o.workflowStaffId || o.assignedTransferStaffId || o.assignedReadyStaffId || o.assignedWarehouseStaffId || 'UNASSIGNED'));
    if (!groups.has(id)) groups.set(id, { id, name: (partnerMode && o.fulfillmentStage === 'DP_DELIVERED' ? (o.successfullyDeliveredByName || o.workflowStaffName || 'Not Assigned') : (o.workflowStaffName || o.assignedTransferStaffName || o.assignedReadyStaffName || o.assignedWarehouseStaffName || o.assignedPartnerDeliveryBoyName || (id==='UNASSIGNED'?'Not Assigned':'Assigned Staff'))), role:(partnerMode && o.fulfillmentStage === 'DP_DELIVERED' ? (o.workflowStaffRole || o.successfullyDeliveredByRole || 'Delivery Partner Staff') : (o.workflowStaffRole||'')), orders:[] });
    groups.get(id).orders.push(o);
  });
  const safe = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stageName = key => WORKFLOW_STAGE_OPTIONS.find(x=>x[0]===key)?.[1] || key || 'New Order';
  const list = [...groups.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const cards = list.length ? list.map(g=>{
    const key=String(g.id).replace(/[^a-zA-Z0-9_-]/g,'_');
    const byStage = new Map();
    g.orders.forEach(o=>{const sk=String(o.fulfillmentStage||'NEW_ORDER'); if(partnerMode && !['DP_DELIVERY_BOY','DP_DELIVERED'].includes(sk)) return; if(!byStage.has(sk)) byStage.set(sk,[]); byStage.get(sk).push(o);});
    const stageSections = [...byStage.entries()].sort((a,b)=>stageName(a[0]).localeCompare(stageName(b[0]))).map(([stageKey, stageOrders])=>{
      const stageToken = stageKey.replace(/[^a-zA-Z0-9_-]/g,'_');
      const sectionId = `workflow-stage-${key}-${stageToken}`;
      const orderChecks = stageOrders.map(o=>`<details class="card mt-8 workflow-order-row" data-workflow-order-id="${safe(o.id)}" style="padding:10px"><summary><label style="display:inline-flex;gap:8px;align-items:center"><input type="checkbox" class="workflow-order-mark" data-workflow-headline="${safe(sectionId)}" value="${safe(o.id)}" ${workflowMarkedOrderIds.has(String(o.id))?'checked':''} onchange="toggleWorkflowMark('${safe(o.id)}',this.checked)"><strong>Order ID: ${safe(o.id)}</strong></label></summary><div class="mt-8"><p><strong>Order Details</strong></p><p>Customer: ${safe(o.customerName||o.customer?.name||o.shippingAddress?.name||'—')}</p><p>Mobile: ${safe(o.mobile||o.customerMobile||o.customer?.mobile||'—')}</p><p>Order Date: ${safe(o.createdAt||o.orderDate||'—')}</p><p>Stage: ${safe(stageName(o.fulfillmentStage))}</p><p><strong>Products:</strong></p>${Array.isArray(o.items||o.products)?(o.items||o.products).map(it=>`<div class="muted">${safe(it.name||it.productName||it.title||'Product')} • Qty: ${safe(it.quantity||it.qty||1)} • ${safe(it.price??it.unitPrice??'')}</div>`).join(''):'<span class="muted">Product details unavailable</span>'}</div></details>`).join('');
      return `<section class="card mt-12" id="${safe(sectionId)}"><div class="flex-between"><h4>${safe(stageName(stageKey))} (${stageOrders.length})</h4><button type="button" class="btn" onclick="markAllWorkflowHeadline('${safe(sectionId)}')">All Mark</button></div><label class="mt-8">Search Order ID<input type="search" placeholder="Order ID number likhein..." oninput="searchWorkflowHeadline('${safe(sectionId)}',this.value)"></label>${orderChecks}<div class="form-grid mt-12"><label>Transfer to Staff<select id="workflow-target-${key}-${stageToken}"><option value="">Select Staff</option>${workflowData.staff.filter(st=>String(st.id)!==String(g.id)).map(st=>`<option value="${safe(st.id)}">${safe(st.name)} (${safe(st.role)})</option>`).join('')}</select></label><label>Transfer Stage<select id="workflow-stage-${key}-${stageToken}"><option value="">Select Stage</option>${stages.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select></label><button type="button" class="btn primary" onclick="transferWorkflowHeadline('${safe(g.id)}','${safe(key)}','${safe(stageToken)}','${safe(sectionId)}')">Transfer</button></div></section>`;
    }).join('');
    return `<section class="card subcard mt-12"><div><h3>${safe(g.name)}</h3><p class="muted"><strong>Role:</strong> ${safe(g.role||'Staff')} • ${g.orders.length} Orders</p></div>${stageSections?`<div class="workflow-stage-slider">${stageSections}</div>`:'<p class="muted mt-8">No orders</p>'}</section>`;
  }).join('') : '<p class="muted">No staff or orders found.</p>';
  box.innerHTML = `${header}<p class="muted mt-12">${admin?'Selected organization':'Sirf aapke organization'} ke staff, unke roles, current stage-wise Order IDs aur transfer details.</p>${cards}`;
}
function toggleWorkflowMark(id,checked){ const box=[...document.querySelectorAll('.workflow-order-mark')].find(x=>String(x.value)===String(id)); const sectionId=box?.dataset.workflowHeadline||''; if(checked){ document.querySelectorAll('.workflow-order-mark').forEach(el=>{if(el.dataset.workflowHeadline!==sectionId){el.checked=false;workflowMarkedOrderIds.delete(String(el.value));}}); workflowMarkedOrderIds.add(String(id)); } else workflowMarkedOrderIds.delete(String(id)); }
function markAllWorkflowHeadline(sectionId){ const section=document.getElementById(sectionId); if(!section)return; const checks=[...section.querySelectorAll('.workflow-order-mark')]; const allChecked=checks.length>0 && checks.every(el=>el.checked || workflowMarkedOrderIds.has(String(el.value))); if(allChecked){ checks.forEach(el=>{el.checked=false;workflowMarkedOrderIds.delete(String(el.value));}); return; } document.querySelectorAll('.workflow-order-mark').forEach(el=>{if(el.dataset.workflowHeadline!==sectionId){el.checked=false;workflowMarkedOrderIds.delete(String(el.value));}}); checks.forEach(el=>{el.checked=true;workflowMarkedOrderIds.add(String(el.value));}); }
function searchWorkflowHeadline(sectionId,value){ const section=document.getElementById(sectionId); if(!section)return; const q=String(value||'').trim().toLowerCase(); const rows=[...section.querySelectorAll('.workflow-order-row')]; rows.sort((a,b)=>{ const am=q && String(a.dataset.workflowOrderId||'').toLowerCase().includes(q); const bm=q && String(b.dataset.workflowOrderId||'').toLowerCase().includes(q); return Number(bm)-Number(am); }); rows.forEach(row=>section.insertBefore(row,section.querySelector('.form-grid'))); }
function setWorkflowAdminScope(type,id) { workflowMarkedOrderIds.clear(); workflowAdminScope={type,id}; loadWorkflow(); }
async function transferWorkflowHeadline(fromId,key,stageToken,sectionId) {
  // Read the controls from the exact headline card. This avoids stale/mismatched
  // generated element IDs on mobile browsers and preserves the visible choices.
  const section = document.getElementById(sectionId);
  const selects = section ? [...section.querySelectorAll('select')] : [];
  const targetId = String(selects[0]?.value || '').trim();
  const stage = String(selects[1]?.value || '').trim();
  let orderIds = section ? [...section.querySelectorAll('.workflow-order-mark:checked')].map(x=>String(x.value)) : [];
  // Keep the Set as a safe fallback when a mobile browser updates the checkbox
  // visual state before the section query reflects it.
  if (!orderIds.length && section) {
    const marked = [...section.querySelectorAll('.workflow-order-mark')].filter(x=>workflowMarkedOrderIds.has(String(x.value)));
    orderIds = marked.map(x=>String(x.value));
  }
  orderIds = [...new Set(orderIds)];
  if (!targetId || !stage || !orderIds.length) {
    return showToast('Order ID Mark karein aur isi headline mein Staff aur Stage select karein.', true);
  }
  try {
    await api('/api/workflow/transfer', { method:'POST', body:JSON.stringify({ orderIds, targetStaffId:targetId, fulfillmentStage:stage, orgType:workflowAdminScope.type, orgId:workflowAdminScope.id }) });
    orderIds.forEach(id=>workflowMarkedOrderIds.delete(String(id)));
    showToast(`${orderIds.length} Order(s) selected staff ko selected stage mein transfer ho gaye.`);
    await loadWorkflow();
  } catch(e) { showToast(e.message, true); }
}
// ==================== END WORK FLOW ====================
