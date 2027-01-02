const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/styles.css', (req, res) => res.sendFile(path.join(__dirname, 'styles.css')));
app.get('/app.js', (req, res) => res.sendFile(path.join(__dirname, 'app.js')));

const PANELS = [
  { id: 'admin', label: 'Admin Dashboard Panel', group: 'Admin', canViewAllPanels: true },
  { id: 'admin_manager', label: 'Admin Manager Dashboard Panel', group: 'Admin', canViewAllPanels: false },
  { id: 'admin_staff', label: 'Admin Staff Dashboard Panel', group: 'Admin', canViewAllPanels: false },
  { id: 'delivery_boys_admin', label: 'Delivery Boys Admin Dashboard Panel', group: 'Admin', canViewAllPanels: false },
  { id: 'warehouse_admin', label: 'Warehouse Admin Dashboard Panel', group: 'Warehouse', canViewAllPanels: false },
  { id: 'warehouse_manager', label: 'Warehouse Manager Dashboard Panel', group: 'Warehouse', canViewAllPanels: false },
  { id: 'warehouse_staff', label: 'Warehouse Staff Dashboard Panel', group: 'Warehouse', canViewAllPanels: false },
  { id: 'delivery_boys_warehouse', label: 'Delivery Boys Warehouse Dashboard Panel', group: 'Warehouse', canViewAllPanels: false },
  { id: 'delivery_partner', label: 'Delivery Partner Dashboard Panel', group: 'Delivery Partner', canViewAllPanels: false },
  { id: 'delivery_partner_manager', label: 'Delivery Partner Manager Dashboard Panel', group: 'Delivery Partner', canViewAllPanels: false },
  { id: 'delivery_partner_staff', label: 'Delivery Partner Staff Dashboard Panel', group: 'Delivery Partner', canViewAllPanels: false },
  { id: 'delivery_partner_boys', label: 'Delivery Partner Delivery Boys Panel', group: 'Delivery Partner', canViewAllPanels: false },
  { id: 'customer', label: 'Customer Panel', group: 'Customer', canViewAllPanels: false }
];

const ALL_PANEL_ROLES = PANELS.map((p) => p.id);

let users = [
  { id: 'USR-ADMIN-01', name: 'Super Admin', userId: 'admin01', email: 'admin@omnicart.local', mobile: '9000000001', password: 'Password@123', role: 'admin', warehouseId: 'ALL', partnerId: 'ALL' },
  { id: 'USR-CUST-01', customerCode: 'CUST-1001', name: 'Demo Customer', userId: 'cust01', email: 'customer@omnicart.local', mobile: '9000000013', address: '14 Park Street', city: 'Kolkata', state: 'West Bengal', pincode: '700016', warehouseId: 'WH-KOL-01', partnerId: 'DP-FAST-01', password: 'Password@123', role: 'customer' }
];

let warehouses = [
  { id: 'WH-KOL-01', firmName: 'Bengal Logistics & Storage Pvt Ltd', name: 'Kolkata Central Hub', adminName: 'Warehouse Admin', email: 'whadmin@omnicart.local', mobile: '9000000005', address: 'Dankuni', city: 'Kolkata', state: 'West Bengal', pincode: '712311', userId: 'whadmin01', active: true }
];
let deliveryPartners = [
  { id: 'DP-FAST-01', firmName: 'SwiftFleet Express Logistics', name: 'Rohan Das', email: 'dp@omnicart.local', mobile: '9800000001', address: 'Salt Lake', city: 'Kolkata', state: 'West Bengal', pincode: '700091', warehouseId: 'WH-KOL-01', userId: 'dp01', active: true }
];
let warehouseDeliveryBoys = [{ id: 'WHDB-01', name: 'Sumit Mondal', mobile: '9830001101', warehouseId: 'WH-KOL-01', warehouseName: 'Kolkata Central Hub', vehicle: 'Bike', status: 'AVAILABLE' }];

let nextStepNumber = 100006;
let globalStepsPool = [
  { id: 'STP-100001', number: '100001', name: 'Best Sellers' },
  { id: 'STP-100002', number: '100002', name: 'Combo Packs' },
  { id: 'STP-100003', number: '100003', name: 'Daily Needs' }
];
let headings = [{ id: 'HDG-1001', name: 'General Store', createdAt: new Date().toISOString() }];
let headCategories = [{ id: 'HCAT-1001', headingId: 'HDG-1001', headingName: 'General Store', name: 'Everyday Essentials', image: '', createdAt: new Date().toISOString() }];
let categories = [
  { id: 'CAT-1001', name: 'Stationery', headCategoryId: 'HCAT-1001', headCategoryName: 'Everyday Essentials', varieties: [], steps: [{ id: 'STP-100001', number: '100001', name: 'Best Sellers' }, { id: 'STP-100002', number: '100002', name: 'Combo Packs' }], createdAt: new Date().toISOString() },
  { id: 'CAT-1002', name: 'Grocery', headCategoryId: 'HCAT-1001', headCategoryName: 'Everyday Essentials', varieties: [], steps: [{ id: 'STP-100003', number: '100003', name: 'Daily Needs' }], createdAt: new Date().toISOString() }
];
let returnRequests = [{ id: 'RET-3001', orderId: 'ORD-5001', customerName: 'Demo Customer', productName: 'Premium Ball Pen Box', qty: '1 pcs', reason: 'Damaged outer box', refundAmount: 10, pickupPartner: 'SwiftFleet Express Logistics', status: 'PICKUP_SCHEDULED', refundStatus: 'PENDING' }];
let orderProductReturns = [];
let refundLedger = [];
let adminRefundBankDetails = null;
let products = [
  {
    id: 'PRD-1001', name: 'Premium Ball Pen Box', code: 'PEN-001', category: 'Stationery', varietyId: '', variety: '', step: 'Best Sellers', stepNumber: '100001',
    warehouseId: 'WH-KOL-01', warehouseName: 'Bengal Logistics & Storage Pvt Ltd',
    warehouseIds: ['WH-KOL-01'], warehouseNames: ['Bengal Logistics & Storage Pvt Ltd'],
    warehouses: [{ id: 'WH-KOL-01', name: 'Bengal Logistics & Storage Pvt Ltd' }],
    mrp: 15, unitMode: 'piece',
    purchaseEntries: [{ id: 'PE-101', purchasePrice: 6.5, mrp: 15, unitMode: 'piece', slabs: [{ min: 1, max: 3, rate: 10 }], stock: 50, stockUnit: 'piece', lowStockAlertQty: 10, lowStockAlertUnit: 'piece', transfers: [] }],
    totalStock: 50, lowStockThreshold: 10
  }
];
let stockTransfersLog = [];
let carts = {};
let orders = [];
let homeDeliveryCharge = 0;
let recoverySnapshots = [];
let cancelOrderArchives = []; // One archive record per cancelled order

function normalizeProductWarehouses(prod) {
  const rawIds = Array.isArray(prod.warehouseIds) && prod.warehouseIds.length
    ? prod.warehouseIds
    : (prod.warehouseId ? [prod.warehouseId] : []);
  const uniqueIds = Array.from(new Set(rawIds.map((x) => String(x || '').trim()).filter(Boolean)));
  const resolved = uniqueIds.map((id) => {
    const wh = warehouses.find((w) => w.id === id);
    const fallbackName = (Array.isArray(prod.warehouses) && prod.warehouses.find((x) => x.id === id)?.name) || prod.warehouseName || id;
    return { id, name: wh ? (wh.firmName || wh.name || id) : fallbackName };
  });
  prod.warehouseIds = resolved.map((r) => r.id);
  prod.warehouseNames = resolved.map((r) => r.name);
  prod.warehouses = resolved;
  prod.warehouseId = resolved[0]?.id || '';
  prod.warehouseName = resolved[0]?.name || '';
  return prod;
}

function productMatchesWarehouse(prod, whId) {
  if (!whId || whId === 'ALL') return true;
  normalizeProductWarehouses(prod);
  return (prod.warehouseIds || []).includes(String(whId).trim());
}

function persistStore() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({
      users, warehouses, deliveryPartners, warehouseDeliveryBoys, adminRefundBankDetails,
      homeDeliveryCharge,
      nextStepNumber, globalStepsPool, headings, headCategories, categories,
      returnRequests, orderProductReturns, refundLedger, products, stockTransfersLog, carts, orders, recoverySnapshots, cancelOrderArchives
    }, null, 2));
  } catch (err) {
    console.error('Persist error:', err.message);
  }
}

function loadStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(raw.users) && raw.users.length) users = raw.users;
    if (Array.isArray(raw.warehouses) && raw.warehouses.length) warehouses = raw.warehouses;
    if (Array.isArray(raw.deliveryPartners) && raw.deliveryPartners.length) deliveryPartners = raw.deliveryPartners;
    if (Array.isArray(raw.warehouseDeliveryBoys)) warehouseDeliveryBoys = raw.warehouseDeliveryBoys;
    if (raw.nextStepNumber) nextStepNumber = raw.nextStepNumber;
    if (Array.isArray(raw.globalStepsPool)) globalStepsPool = raw.globalStepsPool;
    if (Array.isArray(raw.headings)) headings = raw.headings;
    if (Array.isArray(raw.headCategories)) headCategories = raw.headCategories;
    if (Array.isArray(raw.categories)) categories = raw.categories;
    if (Array.isArray(raw.returnRequests)) returnRequests = raw.returnRequests;
    if (Array.isArray(raw.orderProductReturns)) orderProductReturns = raw.orderProductReturns;
    if (Array.isArray(raw.refundLedger)) refundLedger = raw.refundLedger;
    if (raw.adminRefundBankDetails && typeof raw.adminRefundBankDetails === 'object') adminRefundBankDetails = raw.adminRefundBankDetails;
    if (Array.isArray(raw.products)) products = raw.products.map(normalizeProductWarehouses);
    if (Array.isArray(raw.stockTransfersLog)) stockTransfersLog = raw.stockTransfersLog;
    if (raw.carts && typeof raw.carts === 'object') carts = raw.carts;
    if (Array.isArray(raw.orders)) orders = raw.orders;
    if (raw.homeDeliveryCharge !== undefined) homeDeliveryCharge = Math.max(0, Number(raw.homeDeliveryCharge) || 0);
    if (Array.isArray(raw.recoverySnapshots)) recoverySnapshots = raw.recoverySnapshots;
    if (Array.isArray(raw.cancelOrderArchives)) cancelOrderArchives = raw.cancelOrderArchives;
  } catch (err) {
    console.error('Load store error:', err.message);
  }
}

loadStore();
products = products.map(normalizeProductWarehouses);

function getFullStoreSnapshot() {
  return {
    users,
    loginCredentials: users.map((u) => ({ ...u })),
    warehouses,
    deliveryPartners,
    warehouseDeliveryBoys,
    customers: users.filter((u) => u.role === 'customer'),
    nextStepNumber,
    globalStepsPool,
    headings,
    headCategories,
    categories,
    returnRequests,
    orderProductReturns,
    returns: returnRequests,
    refunds: [],
    products,
    stockTransfersLog,
    transfers: stockTransfersLog,
    carts,
    orders,
    homeDeliveryCharge,
    recoverySnapshots,
    snapshots: recoverySnapshots,
    cancelOrderArchives
  };
}

function readStore() {
  loadStore();
  return getFullStoreSnapshot();
}

function writeStore(nextStore) {
  if (!nextStore || typeof nextStore !== 'object') return;
  if (Array.isArray(nextStore.users) && nextStore.users.length) {
    users = nextStore.users.map((u) => ({ ...u }));
  } else if (Array.isArray(nextStore.loginCredentials) && nextStore.loginCredentials.length) {
    users = nextStore.loginCredentials.map((u) => ({ ...u }));
  }
  if (Array.isArray(nextStore.loginCredentials) && nextStore.loginCredentials.length) {
    // Merge any login credential record not already in users, and preserve passwords/fields
    const byId = new Map(users.map((u) => [u.id, { ...u }]));
    nextStore.loginCredentials.forEach((cred) => {
      if (!cred || !cred.id) return;
      const existing = byId.get(cred.id);
      if (existing) {
        byId.set(cred.id, { ...existing, ...cred, password: cred.password !== undefined ? cred.password : existing.password });
      } else {
        byId.set(cred.id, { ...cred });
      }
    });
    users = Array.from(byId.values());
  }
  if (Array.isArray(nextStore.customers) && nextStore.customers.length) {
    // Merge customers only if not already present, preserving password from users/loginCredentials
    const byId = new Map(users.map((u) => [u.id, { ...u }]));
    nextStore.customers.forEach((c) => {
      if (!c || !c.id) return;
      const existing = byId.get(c.id);
      if (existing) {
        byId.set(c.id, { ...c, ...existing, password: existing.password !== undefined ? existing.password : c.password });
      } else {
        byId.set(c.id, { ...c, role: c.role || 'customer' });
      }
    });
    users = Array.from(byId.values());
  }
  // Ensure at least one admin account exists so panel is never locked out
  if (!users.some((u) => u.role === 'admin')) {
    users.unshift({ id: 'USR-ADMIN-01', name: 'Super Admin', userId: 'admin01', email: 'admin@omnicart.local', mobile: '9000000001', password: 'Password@123', role: 'admin', warehouseId: 'ALL', partnerId: 'ALL' });
  }
  if (Array.isArray(nextStore.warehouses)) warehouses = nextStore.warehouses;
  if (Array.isArray(nextStore.deliveryPartners)) deliveryPartners = nextStore.deliveryPartners;
  if (Array.isArray(nextStore.warehouseDeliveryBoys)) warehouseDeliveryBoys = nextStore.warehouseDeliveryBoys;
  if (nextStore.nextStepNumber) nextStepNumber = Number(nextStore.nextStepNumber) || nextStepNumber;
  if (Array.isArray(nextStore.globalStepsPool)) globalStepsPool = nextStore.globalStepsPool;
  if (Array.isArray(nextStore.headings)) headings = nextStore.headings;
  if (Array.isArray(nextStore.headCategories)) headCategories = nextStore.headCategories;
  if (Array.isArray(nextStore.categories)) categories = nextStore.categories;
  if (Array.isArray(nextStore.returnRequests)) returnRequests = nextStore.returnRequests;
  if (Array.isArray(nextStore.orderProductReturns)) orderProductReturns = nextStore.orderProductReturns;
  else if (Array.isArray(nextStore.returns)) returnRequests = nextStore.returns;
  if (Array.isArray(nextStore.products)) products = nextStore.products.map(normalizeProductWarehouses);
  if (Array.isArray(nextStore.stockTransfersLog)) stockTransfersLog = nextStore.stockTransfersLog;
  else if (Array.isArray(nextStore.transfers)) stockTransfersLog = nextStore.transfers;
  if (nextStore.carts && typeof nextStore.carts === 'object') carts = nextStore.carts;
  if (Array.isArray(nextStore.orders)) orders = nextStore.orders;
  if (nextStore.homeDeliveryCharge !== undefined) homeDeliveryCharge = Math.max(0, Number(nextStore.homeDeliveryCharge) || 0);
  if (Array.isArray(nextStore.recoverySnapshots)) recoverySnapshots = nextStore.recoverySnapshots;
  else if (Array.isArray(nextStore.snapshots)) recoverySnapshots = nextStore.snapshots;
  if (Array.isArray(nextStore.cancelOrderArchives)) cancelOrderArchives = nextStore.cancelOrderArchives;
  persistStore();
}


function sanitizeUser(u) { const { password, ...safe } = u; return safe; }
function findUserByIdentifier(id) {
  const clean = String(id || '').trim().toLowerCase();
  return users.find((u) => (u.userId && u.userId.toLowerCase() === clean) || (u.email && u.email.toLowerCase() === clean) || (u.mobile && u.mobile.toLowerCase() === clean) || (u.id && u.id.toLowerCase() === clean));
}
function getRequester(req) { const uid = req.headers['x-user-id']; return uid ? users.find((u) => u.id === uid) || null : null; }
function requireAdmin(req, res, next) {
  const u = getRequester(req);
  if (!u || u.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin only' });
  req.actor = u; next();
}
function requireAnyPanelUser(req, res, next) {
  const u = getRequester(req);
  if (!u || !ALL_PANEL_ROLES.includes(u.role)) return res.status(401).json({ ok: false, error: 'Authentication required' });
  req.actor = u; next();
}

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/meta', (req, res) => res.json({ ok: true, panels: PANELS, headings, headCategories, categories, globalStepsPool, warehouses, deliveryPartners, warehouseDeliveryBoys, homeDeliveryCharge }));

app.put('/api/admin/delivery-charge', requireAdmin, (req, res) => {
  const amount = Number(req.body?.homeDeliveryCharge);
  if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ ok: false, error: 'Enter a valid delivery charge.' });
  homeDeliveryCharge = Math.round(amount * 100) / 100;
  persistStore();
  res.json({ ok: true, homeDeliveryCharge });
});

app.get('/api/headings', (req, res) => res.json({ ok: true, headings, headCategories }));
app.post('/api/headings', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Name required' });
  const heading = { id: `HDG-${Date.now()}`, name, createdAt: new Date().toISOString() };
  headings.push(heading);
  persistStore();
  res.status(201).json({ ok: true, heading, headings, headCategories });
});
app.delete('/api/headings/:id', requireAdmin, (req, res) => {
  headings = headings.filter((h) => h.id !== req.params.id);
  persistStore();
  res.json({ ok: true, headings, headCategories });
});

app.get('/api/head-categories', (req, res) => res.json({ ok: true, headCategories, headings }));
app.post('/api/head-categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Head Category name required' });
  const headingId = String(req.body?.headingId || '').trim();
  const hObj = headings.find((h) => h.id === headingId);
  const headCategory = { id: `HCAT-${Date.now()}`, headingId, headingName: hObj?.name || '', name, image: String(req.body?.image || ''), createdAt: new Date().toISOString() };
  headCategories.push(headCategory);
  persistStore();
  res.status(201).json({ ok: true, headCategory, headCategories });
});
app.put('/api/head-categories/:id', requireAdmin, (req, res) => {
  const hcObj = headCategories.find((x) => x.id === req.params.id);
  if (!hcObj) return res.status(404).json({ ok: false, error: 'Not found' });
  if (req.body?.name) hcObj.name = String(req.body.name).trim();
  if (req.body?.headingId !== undefined) {
    hcObj.headingId = req.body.headingId;
    hcObj.headingName = headings.find((h) => h.id === req.body.headingId)?.name || '';
  }
  if (req.body?.image !== undefined) hcObj.image = req.body.image;
  persistStore();
  res.json({ ok: true, headCategory: hcObj, headCategories, categories });
});
app.delete('/api/head-categories/:id', requireAdmin, (req, res) => {
  headCategories = headCategories.filter((x) => x.id !== req.params.id);
  persistStore();
  res.json({ ok: true, headCategories, categories });
});

app.get('/api/categories', (req, res) => res.json({ ok: true, headings: headings || [], headCategories: headCategories || [], categories: categories || [], globalStepsPool: globalStepsPool || [] }));
app.post('/api/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Category name required' });
  const headCategoryId = String(req.body?.headCategoryId || '').trim();
  const headCategoryName = String(req.body?.headCategoryName || '').trim();
  const hcObj = headCategories.find((h) => (headCategoryId && h.id === headCategoryId) || String(h.name || '').trim().toLowerCase() === headCategoryName.toLowerCase());
  const image = String(req.body?.image || '');
  const cat = { id: `CAT-${Date.now()}`, name, image, headCategoryId: hcObj?.id || headCategoryId, headCategoryName: hcObj?.name || headCategoryName, varieties: [], steps: [], createdAt: new Date().toISOString() };
  categories.push(cat);
  persistStore();
  res.status(201).json({ ok: true, category: cat, categories });
});
app.put('/api/categories/:id', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  const oldName = cat.name;
  if (req.body?.name) cat.name = String(req.body.name).trim();
  if (req.body?.image !== undefined) cat.image = String(req.body.image || '');
  if (req.body?.headCategoryId !== undefined || req.body?.headCategoryName !== undefined) {
    const hcId = String(req.body.headCategoryId || '').trim();
    const hcName = String(req.body.headCategoryName || '').trim();
    const hcObj = headCategories.find((h) => (hcId && h.id === hcId) || String(h.name || '').trim().toLowerCase() === hcName.toLowerCase());
    cat.headCategoryId = hcObj?.id || hcId;
    cat.headCategoryName = hcObj?.name || hcName;
  }
  products.forEach((p) => { if (String(p.category).toLowerCase() === oldName.toLowerCase()) p.category = cat.name; });
  persistStore();
  res.json({ ok: true, category: cat, categories });
});
app.delete('/api/categories/:id', requireAdmin, (req, res) => {
  categories = categories.filter((c) => c.id !== req.params.id);
  persistStore();
  res.json({ ok: true, categories });
});

app.post('/api/categories/:id/varieties', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Variety name required' });
  cat.varieties = Array.isArray(cat.varieties) ? cat.varieties : [];
  if (cat.varieties.some((v) => String(v.name || '').trim().toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'Variety name already exists' });
  }
  const variety = { id: `VAR-${Date.now()}-${Math.floor(Math.random()*1000)}`, name, steps: [], createdAt: new Date().toISOString() };
  cat.varieties.push(variety);
  persistStore();
  res.status(201).json({ ok: true, variety, category: cat, categories });
});

app.put('/api/categories/:id/varieties/:varietyId', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  cat.varieties = Array.isArray(cat.varieties) ? cat.varieties : [];
  const v = cat.varieties.find((x) => x.id === req.params.varietyId);
  if (!v) return res.status(404).json({ ok: false, error: 'Variety not found' });
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Variety name required' });
  v.name = name;
  persistStore();
  res.json({ ok: true, variety: v, category: cat, categories });
});

app.delete('/api/categories/:id/varieties/:varietyId', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  cat.varieties = (cat.varieties || []).filter((x) => x.id !== req.params.varietyId);
  persistStore();
  res.json({ ok: true, category: cat, categories });
});

app.post('/api/categories/:id/steps', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  const varietyId = String(req.body?.varietyId || '').trim();
  let targetSteps = Array.isArray(cat.steps) ? cat.steps : [];
  let varietyObj = null;
  if (varietyId) {
    cat.varieties = Array.isArray(cat.varieties) ? cat.varieties : [];
    varietyObj = cat.varieties.find((v) => v.id === varietyId);
    if (!varietyObj) return res.status(404).json({ ok: false, error: 'Variety not found' });
    varietyObj.steps = Array.isArray(varietyObj.steps) ? varietyObj.steps : [];
    targetSteps = varietyObj.steps;
  }

  const numArg = String(req.body?.number || '').trim();
  let stepObj = null;
  if (numArg) {
    const found = globalStepsPool.find((s) => String(s.number) === numArg);
    if (!found) return res.status(404).json({ ok: false, error: 'Step number not found' });
    stepObj = { ...found };
  } else {
    const name = String(req.body?.name || '').trim();
    const image = String(req.body?.image || '').trim();
    if (!name) return res.status(400).json({ ok: false, error: 'Step name required' });
    stepObj = { id: `STP-${Date.now()}-${Math.floor(Math.random()*1000)}`, number: '', name, image };
    globalStepsPool.push(stepObj);
  }
  const sameStep = (s) => (s.id && stepObj.id && s.id === stepObj.id) || (s.number && stepObj.number && String(s.number) === String(stepObj.number));
  if (!targetSteps.some(sameStep)) targetSteps.push(stepObj);
  cat.steps = Array.isArray(cat.steps) ? cat.steps : [];
  if (varietyObj && !cat.steps.some(sameStep)) cat.steps.push(stepObj);
  persistStore();
  res.status(201).json({ ok: true, step: stepObj, categories, globalStepsPool });
});

app.delete('/api/categories/:id/steps/:stepId', requireAdmin, (req, res) => {
  const cat = categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ ok: false, error: 'Category not found' });
  const varietyId = String(req.query?.varietyId || '').trim();
  if (varietyId) {
    const varietyObj = (cat.varieties || []).find((v) => v.id === varietyId);
    if (varietyObj) varietyObj.steps = (varietyObj.steps || []).filter((s) => s.id !== req.params.stepId);
  } else {
    cat.steps = (cat.steps || []).filter((s) => s.id !== req.params.stepId);
  }
  persistStore();
  res.json({ ok: true, categories });
});

app.post('/api/auth/login', (req, res) => {
  const user = findUserByIdentifier(req.body?.identifier);
  if (!user || user.password !== req.body?.password) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
  res.json({ ok: true, user: sanitizeUser(user) });
});
app.post('/api/auth/signup', (req, res) => {
  const { name, userId, email, mobile, password, role } = req.body || {};
  if (!name || !password) return res.status(400).json({ ok: false, error: 'Name and password required' });
  const safeRole = ALL_PANEL_ROLES.includes(role) ? role : 'customer';
  const u = { id: `USR-${Date.now()}`, name, userId: userId || `user${Date.now()}`, email: email || '', mobile: mobile || '', password, role: safeRole, warehouseId: safeRole === 'customer' ? 'WH-KOL-01' : 'ALL', partnerId: safeRole === 'customer' ? 'DP-FAST-01' : 'ALL' };
  users.push(u);
  persistStore();
  res.status(201).json({ ok: true, user: sanitizeUser(u) });
});
app.post('/api/auth/forgot-password', (req, res) => {
  const user = findUserByIdentifier(req.body?.identifier);
  if (!user) return res.status(404).json({ ok: false, error: 'User not found' });
  user.password = req.body?.newPassword || user.password;
  persistStore();
  res.json({ ok: true, message: 'Password updated' });
});

app.get('/api/products', requireAnyPanelUser, (req, res) => {
  const requestedWarehouseFilter = String(req.query?.warehouseId || 'ALL').trim();
  const whFilter = req.actor?.role === 'customer' ? customerWarehouseId(req.actor) : requestedWarehouseFilter;
  const normalizedAll = products.map(normalizeProductWarehouses);
  const list = whFilter && whFilter !== 'ALL'
    ? normalizedAll.filter((p) => productMatchesWarehouse(p, whFilter)).map((p) => {
        const row = getWarehouseProductStockRow(p, whFilter);
        const warehouseQty = getWarehouseBatchStock(row);
        return { ...p, totalStock: warehouseQty, warehouseAvailableStock: warehouseQty };
      })
    : normalizedAll;
  const lowStock = list.filter((p) => p.totalStock > 0 && p.totalStock <= p.lowStockThreshold);
  const outOfStock = list.filter((p) => p.totalStock <= 0);
  const warehouseRoles = ['warehouse_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse'];
  const visibleTransfers = warehouseRoles.includes(req.actor?.role)
    ? stockTransfersLog.filter(t => String(t.warehouseId) === String(req.actor?.warehouseId || ''))
    : stockTransfersLog;
  res.json({ ok: true, products: list, allProducts: list, globalAllProducts: normalizedAll, lowStock, outOfStock, transfers: visibleTransfers, counts: { total: list.length, lowStock: lowStock.length, outOfStock: outOfStock.length } });
});
app.post('/api/products', requireAdmin, (req, res) => {
  const { name, code, category, varietyId, variety, step, size, sticker, priceLabel, priceCrossed, replacementTime, image, images, warehouseId, warehouseIds, purchaseEntries } = req.body || {};
  if (!name) return res.status(400).json({ ok: false, error: 'Product name required' });
  const entries = Array.isArray(purchaseEntries) && purchaseEntries.length ? purchaseEntries : [{ purchasePrice: 0, mrp: 0, unitMode: 'piece', minQty: 1, maxQty: '', showLastSlabPlus: false, slabs: [], stock: 0, stockUnit: 'piece', lowStockAlertQty: 10, transfers: [] }];
  for (const entry of entries) {
    const minQty = Number(entry.minQty ?? 1) * (entry.unitMode === 'weight' && entry.minQtyUnit === 'kg' ? 1000 : 1);
    const maxQty = entry.maxQty === '' || entry.maxQty === null || entry.maxQty === undefined ? Infinity : Number(entry.maxQty) * (entry.unitMode === 'weight' && entry.maxQtyUnit === 'kg' ? 1000 : 1);
    if (!Number.isFinite(minQty) || minQty < 0 || (Number.isFinite(maxQty) && maxQty < minQty)) return res.status(400).json({ ok: false, error: 'Maximum quantity cannot be less than minimum quantity.' });
  }
  const totalStock = entries.reduce((sum, e) => sum + (e.unitMode === 'weight' && e.stockUnit === 'kg' ? Number(e.stock || 0) * 1000 : Number(e.stock || 0)), 0);
  const first = entries[0] || {};
  const imgs = Array.isArray(images) && images.length ? images.filter(Boolean) : (image ? [image] : []);
  const requestedWhIds = Array.isArray(warehouseIds) && warehouseIds.length ? warehouseIds : (warehouseId ? [warehouseId] : []);
  const prod = normalizeProductWarehouses({
    id: `PRD-${Date.now()}`, name, code: code || `SKU-${Date.now()}`, category: category || 'General',
    varietyId: varietyId || '', variety: variety || '',
    step: step || '', stepNumber: '', size: String(size || '').trim(), sticker: String(sticker || '').trim(),
    priceLabel: priceLabel === 'Price' ? 'Price' : 'MRP', priceCrossed: Boolean(priceCrossed), replacementTime: String(replacementTime || '').trim(),
    image: imgs[0] || '', images: imgs,
    warehouseIds: requestedWhIds, warehouseId: requestedWhIds[0] || '',
    mrp: Number(first.mrp || 0), unitMode: first.unitMode || 'piece', purchaseEntries: entries, totalStock, lowStockThreshold: Number(first.lowStockAlertQty || 10)
  });
  products.push(prod);
  persistStore();
  res.status(201).json({ ok: true, product: prod });
});
app.put('/api/products/:id', requireAdmin, (req, res) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });
  const { name, code, category, varietyId, variety, step, size, sticker, priceLabel, priceCrossed, replacementTime, image, images, warehouseId, warehouseIds, purchasePrice, mrp, lowStockThreshold, adminLowStockAlertQty, adminLowStockAlertUnit, purchaseEntries } = req.body || {};
  if (name !== undefined) prod.name = name;
  if (code !== undefined) prod.code = code;
  if (category !== undefined) prod.category = category;
  if (varietyId !== undefined) prod.varietyId = varietyId;
  if (variety !== undefined) prod.variety = variety;
  if (step !== undefined) prod.step = step;
  if (size !== undefined) prod.size = String(size || '').trim();
  if (sticker !== undefined) prod.sticker = String(sticker || '').trim();
  if (priceLabel !== undefined) prod.priceLabel = priceLabel === 'Price' ? 'Price' : 'MRP';
  if (priceCrossed !== undefined) prod.priceCrossed = Boolean(priceCrossed);
  if (replacementTime !== undefined) prod.replacementTime = String(replacementTime || '').trim();
  if (Array.isArray(images)) {
    prod.images = images.filter(Boolean);
    prod.image = prod.images[0] || '';
  } else if (image !== undefined) {
    prod.image = image;
    prod.images = image ? [image] : [];
  }
  if (Array.isArray(warehouseIds) && warehouseIds.length) {
    prod.warehouseIds = warehouseIds;
    prod.warehouseId = warehouseIds[0];
  } else if (warehouseId !== undefined) {
    prod.warehouseIds = warehouseId ? [warehouseId] : [];
    prod.warehouseId = warehouseId;
  }
  if (mrp !== undefined) prod.mrp = Number(mrp);
  if (lowStockThreshold !== undefined) prod.lowStockThreshold = Number(lowStockThreshold);
  if (adminLowStockAlertQty !== undefined) prod.adminLowStockAlertQty = Number(adminLowStockAlertQty);
  if (adminLowStockAlertUnit !== undefined) prod.adminLowStockAlertUnit = adminLowStockAlertUnit === 'kg' ? 'kg' : (prod.unitMode === 'weight' ? 'g' : 'piece');
  if (Array.isArray(purchaseEntries)) {
    purchaseEntries.forEach((entry, index) => { if (!entry.id) entry.id = `PE-${prod.id}-${index + 1}`; });
    prod.purchaseEntries = purchaseEntries;
    prod.mrp = Number(purchaseEntries[0]?.mrp ?? prod.mrp ?? 0);
    prod.unitMode = purchaseEntries[0]?.unitMode || prod.unitMode || 'piece';
    prod.lowStockThreshold = Number(purchaseEntries[0]?.lowStockAlertQty ?? prod.lowStockThreshold ?? 10);
    prod.totalStock = purchaseEntries.reduce((sum, e) => sum + (e.unitMode === 'weight' && e.stockUnit === 'kg' ? Number(e.stock || 0) * 1000 : Number(e.stock || 0)), 0);
  }
  if (purchasePrice !== undefined && prod.purchaseEntries?.[0]) prod.purchaseEntries[0].purchasePrice = Number(purchasePrice);
  normalizeProductWarehouses(prod);
  persistStore();
  res.json({ ok: true, product: prod });
});
app.post('/api/products/:id/add-stock', requireAdmin, (req, res) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });
  const qty = Number(req.body?.qty || 0);
  prod.totalStock = Number(prod.totalStock || 0) + qty;
  persistStore();
  res.json({ ok: true, product: prod });
});
app.post('/api/products/:id/warehouse-stock', requireAdmin, (req, res) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });
  const warehouseId = String(req.body?.warehouseId || '').trim();
  const purchaseEntryId = String(req.body?.purchaseEntryId || '').trim();
  const qty = Number(req.body?.qty || 0);
  if (!warehouseId || !purchaseEntryId || !Number.isFinite(qty) || qty <= 0) return res.status(400).json({ ok: false, error: 'Select a purchase entry, warehouse and valid quantity.' });
  const wh = warehouses.find((w) => w.id === warehouseId);
  if (!wh) return res.status(404).json({ ok: false, error: 'Warehouse not found' });
  const entries = Array.isArray(prod.purchaseEntries) ? prod.purchaseEntries : [];
  entries.forEach((entry, index) => { if (!entry.id) entry.id = `PE-${prod.id}-${index + 1}`; });
  const entry = entries.find((e) => String(e.id) === purchaseEntryId);
  if (!entry) return res.status(404).json({ ok: false, error: 'Selected purchase entry not found.' });
  const unitMode = entry.unitMode || prod.unitMode || 'piece';
  const stockUnit = unitMode === 'weight' ? (req.body?.unit === 'kg' ? 'kg' : 'g') : 'piece';
  const factor = unitMode === 'weight' && entry.stockUnit === 'kg' ? 1000 : 1;
  const requestedBaseQty = unitMode === 'weight' && stockUnit === 'kg' ? qty * 1000 : qty;
  const entryAvailable = Number(entry.stock || 0) * factor;
  if (entryAvailable < requestedBaseQty) return res.status(400).json({ ok: false, error: `Selected Purchase Entry has only ${unitMode === 'weight' ? (entryAvailable / 1000).toFixed(3) + ' kg' : entryAvailable + ' pcs'} available.` });
  entry.stock = (entryAvailable - requestedBaseQty) / factor;
  if (!Array.isArray(prod.warehouseStocks)) prod.warehouseStocks = [];
  let row = prod.warehouseStocks.find((x) => x.warehouseId === warehouseId);
  if (!row) { row = { warehouseId, warehouseName: wh.firmName || wh.name || warehouseId, qty: 0, unitMode, purchaseEntries: [] }; prod.warehouseStocks.push(row); }
  if (!Array.isArray(row.purchaseEntries)) row.purchaseEntries = [];
  let batch = row.purchaseEntries.find((b) => b.purchaseEntryId === purchaseEntryId);
  if (!batch) { batch = { purchaseEntryId, purchaseEntryIndex: entries.indexOf(entry), purchaseEntryName: `Purchase Entry #${entries.indexOf(entry) + 1}`, qty: 0 }; row.purchaseEntries.push(batch); }
  batch.qty = Number(batch.qty || 0) + requestedBaseQty;
  row.qty = Number(row.qty || 0) + requestedBaseQty;
  row.unitMode = unitMode;
  row.warehouseName = wh.firmName || wh.name || warehouseId;
  prod.totalStock = entries.reduce((sum, e) => sum + (e.unitMode === 'weight' && e.stockUnit === 'kg' ? Number(e.stock || 0) * 1000 : Number(e.stock || 0)), 0);
  if (!Array.isArray(prod.warehouseIds)) prod.warehouseIds = [];
  if (!prod.warehouseIds.includes(warehouseId)) prod.warehouseIds.push(warehouseId);
  normalizeProductWarehouses(prod);
  stockTransfersLog.unshift({ id: `TRF-${Date.now()}-${Math.floor(Math.random()*10000)}`, productId: prod.id, productName: prod.name, warehouseId, warehouseName: row.warehouseName, purchaseEntryId, purchaseEntryIndex: entries.indexOf(entry), qty: requestedBaseQty, unit: unitMode === 'weight' ? 'g' : 'piece', direction: 'ADMIN_TO_WAREHOUSE', status: 'PENDING', createdAt: new Date().toISOString(), createdBy: req.actor?.name || req.actor?.userId || 'Admin' });
  persistStore();
  res.json({ ok: true, product: prod });
});

app.post('/api/products/:id/warehouse-stock-less', requireAdmin, (req, res) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });
  const warehouseId = String(req.body?.warehouseId || '').trim();
  const purchaseEntryId = String(req.body?.purchaseEntryId || '').trim();
  const qty = Number(req.body?.qty || 0);
  if (!warehouseId || !purchaseEntryId || !Number.isFinite(qty) || qty <= 0) return res.status(400).json({ ok: false, error: 'Select a purchase entry, warehouse and valid quantity.' });
  const row = getWarehouseProductStockRow(prod, warehouseId);
  const batch = row?.purchaseEntries?.find((b) => String(b.purchaseEntryId) === purchaseEntryId);
  const entry = (prod.purchaseEntries || []).find((e) => String(e.id) === purchaseEntryId);
  if (!row || !batch || !entry) return res.status(404).json({ ok: false, error: 'Selected warehouse purchase entry not found.' });
  const weight = (entry.unitMode || prod.unitMode) === 'weight';
  const requested = weight && req.body?.unit === 'kg' ? qty * 1000 : qty;
  const available = Number(batch.qty || 0);
  if (available < requested) return res.status(400).json({ ok: false, error: `Warehouse entry has only ${weight ? (available / 1000).toFixed(3) + ' kg' : available + ' pcs'} available.` });
  const adminFactor = weight && entry.stockUnit === 'kg' ? 1000 : 1;
  batch.qty = available - requested;
  row.qty = Math.max(0, Number(row.qty || 0) - requested);
  entry.stock = Number(entry.stock || 0) + requested / adminFactor;
  prod.totalStock = (prod.purchaseEntries || []).reduce((sum, e) => sum + (e.unitMode === 'weight' && e.stockUnit === 'kg' ? Number(e.stock || 0) * 1000 : Number(e.stock || 0)), 0);
  stockTransfersLog.unshift({ id: `TRF-${Date.now()}-${Math.floor(Math.random()*10000)}`, productId: prod.id, productName: prod.name, warehouseId, warehouseName: row.warehouseName || warehouseId, purchaseEntryId, purchaseEntryIndex: (prod.purchaseEntries || []).indexOf(entry), qty: requested, unit: weight ? 'g' : 'piece', direction: 'WAREHOUSE_TO_ADMIN', status: 'PENDING', createdAt: new Date().toISOString(), createdBy: req.actor?.name || req.actor?.userId || 'Admin' });
  persistStore();
  res.json({ ok: true, product: prod });
});

app.post('/api/products/:id/transfer', requireAdmin, (req, res) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });
  const wh = warehouses.find((w) => w.id === req.body?.warehouseId);
  const tr = { id: `TRF-${Date.now()}-${Math.floor(Math.random()*10000)}`, productId: prod.id, productName: prod.name, warehouseId: req.body?.warehouseId, warehouseName: wh ? (wh.firmName || wh.name) : req.body?.warehouseId, qty: Number(req.body?.qty || 0), unit: prod.unitMode === 'weight' ? 'g' : 'piece', direction: 'ADMIN_TO_WAREHOUSE', status: 'PENDING', createdAt: new Date().toISOString(), createdBy: req.actor?.name || req.actor?.userId || 'Admin' };
  stockTransfersLog.unshift(tr);
  if (tr.warehouseId) {
    const existingIds = Array.isArray(prod.warehouseIds) ? prod.warehouseIds : (prod.warehouseId ? [prod.warehouseId] : []);
    if (!existingIds.includes(tr.warehouseId)) prod.warehouseIds = [...existingIds, tr.warehouseId];
    normalizeProductWarehouses(prod);
  }
  persistStore();
  res.status(201).json({ ok: true, transfer: tr });
});
app.post('/api/transfers/:id/confirm', requireAnyPanelUser, (req, res) => {
  const warehouseRoles = ['warehouse_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse'];
  if (!warehouseRoles.includes(req.actor?.role)) return res.status(403).json({ ok: false, error: 'Warehouse panel only.' });
  const transfer = stockTransfersLog.find(t => String(t.id) === String(req.params.id));
  if (!transfer) return res.status(404).json({ ok: false, error: 'Transfer history not found.' });
  if (String(transfer.warehouseId) !== String(req.actor?.warehouseId || '')) return res.status(403).json({ ok: false, error: 'You can confirm only your own warehouse history.' });
  if (req.actor.role !== 'warehouse_admin') return res.status(403).json({ ok: false, error: 'Only Warehouse Admin can submit confirmation.' });
  const status = String(req.body?.status || '').toUpperCase();
  if (!['TAKEN', 'NOT_TAKEN'].includes(status)) return res.status(400).json({ ok: false, error: 'Choose Confirm Taken or Not Taken.' });
  if (transfer.status && transfer.status !== 'PENDING') return res.status(409).json({ ok: false, error: 'This transfer has already been confirmed.' });
  transfer.status = status;
  transfer.confirmedAt = new Date().toISOString();
  transfer.confirmedBy = req.actor.name || req.actor.userId || req.actor.id;
  persistStore();
  res.json({ ok: true, transfer });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => { products = products.filter((p) => p.id !== req.params.id); persistStore(); res.json({ ok: true }); });

function customerWarehouseId(actor) {
  const dp = deliveryPartners.find((d) => d.id === actor?.partnerId);
  return (dp && dp.warehouseId) ? dp.warehouseId : (actor?.warehouseId || '');
}
function getWarehouseProductStockRow(prod, warehouseId) {
  return (prod?.warehouseStocks || []).find((r) => String(r.warehouseId) === String(warehouseId));
}
function getWarehouseBatchStock(row) {
  return (row?.purchaseEntries || []).reduce((sum, b) => sum + Math.max(0, Number(b.qty || 0)), 0);
}
function getAvailablePurchaseBatch(prod, warehouseId, requiredQty = 0) {
  const row = getWarehouseProductStockRow(prod, warehouseId);
  const batches = (row?.purchaseEntries || []).filter((b) => Number(b.qty || 0) > 0);
  return batches.find((b) => Number(b.qty || 0) >= requiredQty) || batches[0] || null;
}
function validateCustomerWarehouseStock(prod, actor, qty) {
  const warehouseId = customerWarehouseId(actor);
  const row = getWarehouseProductStockRow(prod, warehouseId);
  const available = getWarehouseBatchStock(row);
  if (!warehouseId || !row || available <= 0) return { error: 'Out of Stock', available: 0, warehouseId };
  if (available < qty) {
    const label = prod.unitMode === 'weight' ? `${(available / 1000).toFixed(3)} kg` : `${available} pcs`;
    return { error: `Out of Stock. Available stock: ${label}`, available, warehouseId };
  }
  return { available, warehouseId };
}
function deductCustomerWarehouseStock(prod, warehouseId, qty, preferredBatchId) {
  const row = getWarehouseProductStockRow(prod, warehouseId);
  if (!row) return false;
  let remaining = qty;
  const batches = [...(row.purchaseEntries || [])];
  if (preferredBatchId) batches.sort((a, b) => (a.purchaseEntryId === preferredBatchId ? -1 : b.purchaseEntryId === preferredBatchId ? 1 : 0));
  const allocations = [];
  for (const batch of batches) {
    if (remaining <= 0) break;
    const take = Math.min(Number(batch.qty || 0), remaining);
    if (take > 0) {
      batch.qty = Number(batch.qty || 0) - take;
      allocations.push({ purchaseEntryId: batch.purchaseEntryId || '', qty: take });
      remaining -= take;
    }
  }
  if (remaining > 0) return false;
  row.qty = Math.max(0, Number(row.qty || 0) - qty);
  return allocations;
}

function computeCartItemPricing(prod, rawQty, selectedEntry) {
  const entry = selectedEntry || prod.purchaseEntries?.[0] || {};
  const slabs = (entry.slabs || []).filter(s => s.customerVisible !== false);
  if ((entry.slabs || []).length && !slabs.length) return { error: 'No sale slab is enabled for customers.' };
  const isWeight = prod.unitMode === 'weight';
  const minQty = Math.max(0, Number(entry.minQty ?? 1) * (isWeight && entry.minQtyUnit === 'kg' ? 1000 : 1));
  const maxQty = entry.maxQty === '' || entry.maxQty === null || entry.maxQty === undefined ? Infinity : Math.max(minQty, Number(entry.maxQty) * (isWeight && entry.maxQtyUnit === 'kg' ? 1000 : 1));
  if (prod.unitMode === 'weight') {
    const grams = Number(rawQty || 0);
    if (!Number.isFinite(grams) || grams < minQty) return { error: `Minimum quantity is ${minQty}g` };
    if (grams > maxQty) return { error: `Maximum quantity is ${maxQty}g` };
    const toGrams = (val, unit) => (unit === 'kg' ? Number(val || 0) * 1000 : Number(val || 0));
    const matched = slabs.find((s) => {
      const minG = toGrams(s.min, s.minUnit || 'g');
      const maxG = toGrams(s.max, s.maxUnit || 'g');
      return grams >= minG && grams <= maxG;
    }) || slabs[slabs.length - 1] || slabs[0];
    const ratePerKg = Number(matched?.ratePerKg ?? prod.mrp ?? 100);
    const lineTotal = Math.round((grams / 1000 * ratePerKg) * 100) / 100;
    const kgPart = Math.floor(grams / 1000);
    const gPart = grams % 1000;
    const unitLabel = kgPart > 0 && gPart > 0 ? `${kgPart}kg ${gPart}g` : (kgPart > 0 ? `${kgPart}kg` : `${gPart}g`);
    const slabLabel = matched
      ? `${matched.min}${matched.minUnit || 'g'} to ${matched.max}${matched.maxUnit || 'g'}${entry.showLastSlabPlus && matched === slabs[slabs.length - 1] ? '+' : ''} → ₹${ratePerKg}/kg`
      : `₹${ratePerKg}/kg`;
    return { qty: grams, unitMode: 'weight', unitLabel, lineTotal, slabLabel };
  }
  const qty = Math.max(0, Number(rawQty || 0));
  if (!Number.isFinite(qty) || qty < minQty) return { error: `Minimum quantity is ${minQty} piece` };
  if (qty > maxQty) return { error: `Maximum quantity is ${maxQty} piece` };
  const matched = slabs.find((s) => qty >= Number(s.min || 0) && qty <= Number(s.max || Infinity))
    || slabs[slabs.length - 1]
    || slabs[0];
  const rate = Number(matched?.rate ?? prod.mrp ?? 10);
  const lineTotal = Math.round(qty * rate * 100) / 100;
  const unitLabel = `${qty} pcs`;
  const slabLabel = matched
    ? `${entry.showLastSlabPlus && matched === slabs[slabs.length - 1] ? `${matched.min} pcs to ${matched.max} pcs+` : `${matched.min} to ${matched.max} pcs`} → ₹${rate}/pc`
    : `₹${rate}/pc`;
  return { qty, unitMode: 'piece', unitLabel, lineTotal, slabLabel };
}

app.get('/api/cart', requireAnyPanelUser, (req, res) => {
  const rawItems = carts[req.actor.id] || [];
  const items = rawItems.map((item) => {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) return item;
    const selectedEntry = (prod.purchaseEntries || []).find((e) => e.id === item.purchaseEntryId) || prod.purchaseEntries?.[0];
    const calc = computeCartItemPricing(prod, item.qty, selectedEntry);
    if (calc.error) return { ...item, unitMode: prod.unitMode || 'piece' };
    return { ...item, ...calc };
  });
  carts[req.actor.id] = items;
  const grandTotal = Math.round(items.reduce((s, i) => s + Number(i.lineTotal || 0), 0) * 100) / 100;
  res.json({ ok: true, items, grandTotal });
});
app.post('/api/cart/add', requireAnyPanelUser, (req, res) => {
  const prod = products.find((p) => p.id === req.body?.productId);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });

  carts[req.actor.id] = carts[req.actor.id] || [];
  const existing = carts[req.actor.id].find((i) => i.productId === prod.id);
  const addQty = Number(req.body?.qty || (prod.unitMode === 'weight' ? 100 : 1));
  const setExact = Boolean(req.body?.setQty);
  const nextQty = setExact ? addQty : (existing ? Number(existing.qty || 0) + addQty : addQty);

  const actorWhId = customerWarehouseId(req.actor);
  const stockCheck = validateCustomerWarehouseStock(prod, req.actor, nextQty);
  if (stockCheck.error) return res.status(400).json({ ok: false, error: stockCheck.error, availableStock: stockCheck.available });
  const selectedBatch = getAvailablePurchaseBatch(prod, actorWhId, nextQty) || getAvailablePurchaseBatch(prod, actorWhId, 0);
  const selectedEntry = (prod.purchaseEntries || []).find((e) => e.id === selectedBatch?.purchaseEntryId) || prod.purchaseEntries?.[0];
  const calc = computeCartItemPricing(prod, nextQty, selectedEntry);
  if (calc.error) return res.status(400).json({ ok: false, error: calc.error });

  if (existing) {
    existing.purchaseEntryId = selectedEntry?.id || '';
    existing.warehouseId = actorWhId;
    existing.qty = calc.qty;
    existing.unitMode = calc.unitMode;
    existing.unitLabel = calc.unitLabel;
    existing.lineTotal = calc.lineTotal;
    existing.slabLabel = calc.slabLabel;
  } else {
    carts[req.actor.id].push({
      id: `CI-${Date.now()}`,
      productId: prod.id,
      name: prod.name,
      purchaseEntryId: selectedEntry?.id || '',
      warehouseId: actorWhId,
      unitMode: calc.unitMode,
      qty: calc.qty,
      unitLabel: calc.unitLabel,
      lineTotal: calc.lineTotal,
      slabLabel: calc.slabLabel
    });
  }
  persistStore();
  res.json({ ok: true });
});
app.post('/api/cart/update', requireAnyPanelUser, (req, res) => {
  const prod = products.find((p) => p.id === req.body?.productId);
  if (!prod) return res.status(404).json({ ok: false, error: 'Product not found' });

  carts[req.actor.id] = carts[req.actor.id] || [];
  const existing = carts[req.actor.id].find((i) => i.productId === prod.id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Item not in cart' });

  const stockCheck = validateCustomerWarehouseStock(prod, req.actor, Number(req.body?.qty || 0));
  if (stockCheck.error) return res.status(400).json({ ok: false, error: stockCheck.error, availableStock: stockCheck.available });
  const selectedBatch = getAvailablePurchaseBatch(prod, customerWarehouseId(req.actor), Number(req.body?.qty || 0)) || getAvailablePurchaseBatch(prod, customerWarehouseId(req.actor), 0);
  const selectedEntry = (prod.purchaseEntries || []).find((e) => e.id === (existing.purchaseEntryId || selectedBatch?.purchaseEntryId)) || prod.purchaseEntries?.[0];
  const calc = computeCartItemPricing(prod, req.body?.qty, selectedEntry);
  if (calc.error) return res.status(400).json({ ok: false, error: calc.error });

  existing.purchaseEntryId = selectedEntry?.id || '';
  existing.warehouseId = customerWarehouseId(req.actor);
  existing.qty = calc.qty;
  existing.unitMode = calc.unitMode;
  existing.unitLabel = calc.unitLabel;
  existing.lineTotal = calc.lineTotal;
  existing.slabLabel = calc.slabLabel;
  persistStore();
  res.json({ ok: true, item: existing });
});
app.post('/api/cart/remove', requireAnyPanelUser, (req, res) => {
  const productId = req.body?.productId;
  carts[req.actor.id] = (carts[req.actor.id] || []).filter((i) => i.productId !== productId);
  persistStore();
  res.json({ ok: true });
});
app.post('/api/cart/checkout', requireAnyPanelUser, (req, res) => {
  const items = carts[req.actor.id] || [];
  if (!items.length) return res.status(400).json({ ok: false, error: 'Cart empty' });
  for (const item of items) {
    const prod = products.find((p) => p.id === item.productId);
    const check = prod && validateCustomerWarehouseStock(prod, req.actor, Number(item.qty || 0));
    if (!prod || check?.error) return res.status(400).json({ ok: false, error: check?.error || 'Product not found' });
  }
  const totalAmount = items.reduce((s, i) => s + Number(i.lineTotal || 0), 0);
  const dpObj = deliveryPartners.find((d) => d.id === req.actor.partnerId);
  const resolvedOrderWhId = (dpObj && dpObj.warehouseId) ? dpObj.warehouseId : (req.actor.warehouseId || '');
  const whObj = warehouses.find((w) => w.id === resolvedOrderWhId);
  const ord = {
    id: `ORD-${Date.now()}`,
    customerId: req.actor.id,
    customerName: req.actor.name,
    warehouseId: resolvedOrderWhId,
    warehouseName: whObj ? (whObj.firmName || whObj.name) : resolvedOrderWhId,
    partnerId: req.actor.partnerId || '',
    partnerName: dpObj ? (dpObj.firmName || dpObj.name) : (req.actor.partnerId || ''),
    items,
    totalAmount,
    status: 'CONFIRMED',
    fulfillmentStage: 'NEW_ORDER',
    refundAmount: 0
  };
  ord.stockDeductions = [];
  for (const item of items) {
    const prod = products.find((p) => p.id === item.productId);
    if (prod) {
      const allocations = deductCustomerWarehouseStock(prod, resolvedOrderWhId, Number(item.qty || 0), item.purchaseEntryId) || [];
      allocations.forEach(a => ord.stockDeductions.push({ productId: prod.id, warehouseId: resolvedOrderWhId, purchaseEntryId: a.purchaseEntryId, qty: a.qty }));
    }
  }
  orders.unshift(ord);
  carts[req.actor.id] = [];
  persistStore();
  res.json({ ok: true, order: ord });
});
app.get('/api/orders', requireAnyPanelUser, (req, res) => res.json({ ok: true, orders: orders.filter(o => actorCanViewOrder(req.actor, o) && (req.actor.role === 'customer' || !cancelOrderArchives.some(a => a.orderId === o.id))) }));

app.get('/api/customers', requireAnyPanelUser, (req, res) => res.json({ ok: true, customers: users.filter((u) => u.role === 'customer').map(sanitizeUser) }));
app.post('/api/customers', requireAnyPanelUser, (req, res) => {
  const { name, mobile, altMobile, email, address, landmark, city, state: st, pincode, partnerId, warehouseId, customerCode, userId, password } = req.body || {};
  if (!name || !mobile) return res.status(400).json({ ok: false, error: 'Name and mobile required' });
  let resolvedWhId = String(warehouseId || '').trim();
  let resolvedDpId = String(partnerId || '').trim();
  // If a Delivery Partner adds a customer, force-link to that DP and that DP's connected warehouse
  if (req.actor && String(req.actor.role || '').startsWith('delivery_partner')) {
    if (req.actor.partnerId && req.actor.partnerId !== 'ALL') {
      resolvedDpId = req.actor.partnerId;
    }
    const actorDp = deliveryPartners.find((d) => d.id === resolvedDpId);
    if (actorDp && actorDp.warehouseId) {
      resolvedWhId = actorDp.warehouseId;
    } else if (req.actor.warehouseId && req.actor.warehouseId !== 'ALL') {
      resolvedWhId = req.actor.warehouseId;
    }
  } else if (resolvedDpId) {
    const dpObj = deliveryPartners.find((d) => d.id === resolvedDpId);
    if (dpObj && dpObj.warehouseId) resolvedWhId = dpObj.warehouseId;
  }
  const c = {
    id: `USR-CUST-${Date.now()}`,
    customerCode: customerCode || `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
    name, mobile, altMobile: altMobile || '', email: String(email || '').trim(),
    address: address || '', landmark: landmark || '', city: city || '', state: st || '', pincode: pincode || '',
    partnerId: resolvedDpId, warehouseId: resolvedWhId,
    userId: userId || `cust${Date.now()}`, password: password || 'Password@123', role: 'customer'
  };
  users.push(c);
  persistStore();
  res.status(201).json({ ok: true, customer: sanitizeUser(c) });
});
app.put('/api/customers/:id', requireAdmin, (req, res) => {
  const c = users.find((u) => u.id === req.params.id && u.role === 'customer');
  if (!c) return res.status(404).json({ ok: false, error: 'Customer not found' });
  const { name, mobile, altMobile, address, landmark, city, state: st, pincode, partnerId, warehouseId, customerCode, userId } = req.body || {};
  if (name !== undefined) c.name = name;
  if (mobile !== undefined) c.mobile = mobile;
  if (altMobile !== undefined) c.altMobile = altMobile;
  if (address !== undefined) c.address = address;
  if (landmark !== undefined) c.landmark = landmark;
  if (city !== undefined) c.city = city;
  if (st !== undefined) c.state = st;
  if (pincode !== undefined) c.pincode = pincode;
  if (partnerId !== undefined) {
    c.partnerId = partnerId;
    const dpObj = deliveryPartners.find((d) => d.id === partnerId);
    if (dpObj && dpObj.warehouseId) c.warehouseId = dpObj.warehouseId;
  }
  if (warehouseId !== undefined) c.warehouseId = warehouseId;
  if (customerCode !== undefined) c.customerCode = customerCode;
  if (userId !== undefined) c.userId = userId;
  persistStore();
  res.json({ ok: true, customer: sanitizeUser(c) });
});
app.delete('/api/customers/:id', requireAdmin, (req, res) => { users = users.filter((u) => u.id !== req.params.id); persistStore(); res.json({ ok: true }); });

app.post('/api/warehouses', requireAdmin, (req, res) => {
  const { firmName, adminName, email, mobile, altMobile, address, landmark, city, state: st, pincode, id, userId, password } = req.body || {};
  const manualId = String(id || '').trim();
  if (!firmName) return res.status(400).json({ ok: false, error: 'Firm name required' });
  if (!manualId) return res.status(400).json({ ok: false, error: 'Warehouse ID required' });
  if (warehouses.some((w) => String(w.id).toLowerCase() === manualId.toLowerCase())) return res.status(409).json({ ok: false, error: 'Warehouse ID already exists' });
  const wh = { id: manualId, firmName, name: firmName, adminName: adminName || '', email: email || '', mobile: mobile || '', altMobile: altMobile || '', address: address || '', landmark: landmark || '', city: city || '', state: st || '', pincode: pincode || '', userId: userId || `wh${Date.now()}`, active: true };
  warehouses.push(wh);
  if (userId) users.push({ id: `USR-${Date.now()}`, name: adminName || firmName, userId, email: email || '', mobile: mobile || '', password: password || 'Password@123', role: 'warehouse_admin', warehouseId: wh.id, partnerId: 'ALL' });
  persistStore();
  res.status(201).json({ ok: true, warehouse: wh, warehouses });
});
app.put('/api/warehouses/:id', requireAdmin, (req, res) => {
  const wh = warehouses.find((w) => w.id === req.params.id);
  if (!wh) return res.status(404).json({ ok: false, error: 'Warehouse not found' });
  const { firmName, adminName, email, mobile, altMobile, address, landmark, city, state: st, pincode } = req.body || {};
  if (firmName !== undefined) { wh.firmName = firmName; wh.name = firmName; }
  if (adminName !== undefined) wh.adminName = adminName;
  if (email !== undefined) wh.email = email;
  if (mobile !== undefined) wh.mobile = mobile;
  if (altMobile !== undefined) wh.altMobile = altMobile;
  if (address !== undefined) wh.address = address;
  if (landmark !== undefined) wh.landmark = landmark;
  if (city !== undefined) wh.city = city;
  if (st !== undefined) wh.state = st;
  if (pincode !== undefined) wh.pincode = pincode;
  products.forEach(normalizeProductWarehouses);
  persistStore();
  res.json({ ok: true, warehouse: wh, warehouses });
});
app.delete('/api/warehouses/:id', requireAdmin, (req, res) => {
  warehouses = warehouses.filter((w) => w.id !== req.params.id);
  persistStore();
  res.json({ ok: true, warehouses });
});

app.post('/api/delivery-partners', requireAdmin, (req, res) => {
  const { firmName, name, email, mobile, altMobile, address, landmark, city, state: st, pincode, id, userId, password } = req.body || {};
  if (!firmName && !name) return res.status(400).json({ ok: false, error: 'Firm/Partner name required' });
  const dp = { id: id || `DP-${Date.now()}`, firmName: firmName || name, name: name || firmName, email: email || '', mobile: mobile || '', altMobile: altMobile || '', address: address || '', landmark: landmark || '', city: city || '', state: st || '', pincode: pincode || '', warehouseId: '', userId: userId || `dp${Date.now()}`, active: true };
  deliveryPartners.push(dp);
  if (userId) users.push({ id: `USR-${Date.now()}`, name: name || firmName, userId, email: email || '', mobile: mobile || '', password: password || 'Password@123', role: 'delivery_partner', warehouseId: '', partnerId: dp.id });
  persistStore();
  res.status(201).json({ ok: true, deliveryPartner: dp, deliveryPartners });
});
app.put('/api/delivery-partners/:id', requireAdmin, (req, res) => {
  const dp = deliveryPartners.find((d) => d.id === req.params.id);
  if (!dp) return res.status(404).json({ ok: false, error: 'Delivery partner not found' });
  const { firmName, name, email, mobile, altMobile, address, landmark, city, state: st, pincode } = req.body || {};
  if (firmName !== undefined) dp.firmName = firmName;
  if (name !== undefined) dp.name = name;
  if (email !== undefined) dp.email = email;
  if (mobile !== undefined) dp.mobile = mobile;
  if (altMobile !== undefined) dp.altMobile = altMobile;
  if (address !== undefined) dp.address = address;
  if (landmark !== undefined) dp.landmark = landmark;
  if (city !== undefined) dp.city = city;
  if (st !== undefined) dp.state = st;
  if (pincode !== undefined) dp.pincode = pincode;
  persistStore();
  res.json({ ok: true, deliveryPartner: dp, deliveryPartners });
});
app.post('/api/delivery-partners/:id/connect-warehouse', requireAdmin, (req, res) => {
  const dp = deliveryPartners.find((d) => d.id === req.params.id);
  if (!dp) return res.status(404).json({ ok: false, error: 'Delivery partner not found' });
  const warehouseId = String(req.body?.warehouseId || '').trim();
  const wh = warehouses.find((w) => w.id === warehouseId);
  if (!wh) return res.status(404).json({ ok: false, error: 'Warehouse not found' });
  dp.warehouseId = wh.id;
  let updatedCustomersCount = 0;
  users.forEach((u) => {
    if (u.role === 'customer' && u.partnerId === dp.id) {
      u.warehouseId = wh.id;
      updatedCustomersCount += 1;
    }
  });
  persistStore();
  res.json({ ok: true, deliveryPartner: dp, deliveryPartners, customers: users.filter((u) => u.role === 'customer').map(sanitizeUser), updatedCustomersCount });
});
app.delete('/api/delivery-partners/:id', requireAdmin, (req, res) => {
  deliveryPartners = deliveryPartners.filter((d) => d.id !== req.params.id);
  persistStore();
  res.json({ ok: true, deliveryPartners });
});

// Product-level returns created only by the Delivery Partner after successful delivery.
app.get('/api/product-returns', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  let rows = orderProductReturns;
  if (actor.role === 'customer') rows = rows.filter(r => String(r.customerId) === String(actor.id));
  else if (actor.role === 'admin') rows = rows;
  else if (['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(actor.role)) { const whId=String(actor.warehouseId || actor.orgId || ''); const warehouseCreatorRoles=['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse']; const deliveryCreatorRoles=['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys']; rows = rows.filter(r => String(r.warehouseId) === whId && (r.returnType !== 'IN_HOUSE' || (actor.role === 'warehouse_admin' ? (warehouseCreatorRoles.includes(String(r.createdByRole || '')) || deliveryCreatorRoles.includes(String(r.createdByRole || ''))) : (warehouseCreatorRoles.includes(String(r.createdByRole || '')) && String(r.createdById || '') === String(actor.id))))); }
  else if (['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(actor.role)) { const deliveryCreatorRoles=['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys']; rows = rows.filter(r => String(r.partnerId) === String(actor.partnerId || actor.orgId || '') && (r.returnType !== 'IN_HOUSE' || (deliveryCreatorRoles.includes(String(r.createdByRole || '')) && (actor.role === 'delivery_partner' || String(r.createdById || '') === String(actor.id))))); }
  else return res.status(403).json({ ok: false, error: 'Return Product folder is not available for this account.' });
  res.json({ ok: true, returns: rows });
});
app.get('/api/orders/:id/refund-bank-details', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(actor.role)) return res.status(403).json({ ok: false, error: 'Only Delivery Partner staff can view refund bank details for return processing.' });
  const ord = orders.find(o => String(o.id) === String(req.params.id));
  if (!ord || String(ord.partnerId) !== String(actor.partnerId || actor.orgId || '')) return res.status(404).json({ ok: false, error: 'Order not found for this delivery partner.' });
  if (String(ord.fulfillmentStage || '') !== 'DP_DELIVERED') return res.status(400).json({ ok: false, error: 'Bank details can be confirmed only after Successfully Delivered.' });
  const customer = users.find(u => String(u.id) === String(ord.customerId));
  res.json({ ok: true, bankDetails: customer?.refundBankDetails || null, confirmed: !!ord.refundBankDetailsConfirmedAt });
});
app.post('/api/orders/:id/confirm-refund-bank-details', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(actor.role)) return res.status(403).json({ ok: false, error: 'Only Delivery Partner staff can confirm customer refund bank details.' });
  const ord = orders.find(o => String(o.id) === String(req.params.id));
  if (!ord || String(ord.partnerId) !== String(actor.partnerId || actor.orgId || '')) return res.status(404).json({ ok: false, error: 'Order not found for this delivery partner.' });
  if (String(ord.fulfillmentStage || '') !== 'DP_DELIVERED') return res.status(400).json({ ok: false, error: 'Order is not successfully delivered.' });
  const customer = users.find(u => String(u.id) === String(ord.customerId));
  if (!customer?.refundBankDetails) return res.status(400).json({ ok: false, error: 'Customer has not saved refund bank details.' });
  ord.refundBankDetailsConfirmedAt = new Date().toISOString();
  ord.refundBankDetailsConfirmedBy = actor.name || actor.userId || 'Delivery Partner';
  ord.refundBankDetailsSnapshot = { ...customer.refundBankDetails };
  persistStore();
  res.json({ ok: true, confirmed: true });
});

app.post('/api/orders/:id/return-products', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(actor.role)) return res.status(403).json({ ok: false, error: 'Only Delivery Partner staff can mark products for return.' });
  const ord = orders.find(o => String(o.id) === String(req.params.id));
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found.' });
  if (String(ord.partnerId) !== String(actor.partnerId || actor.orgId || '')) return res.status(403).json({ ok: false, error: 'This order belongs to another delivery partner.' });
  if (String(ord.fulfillmentStage || '') !== 'DP_DELIVERED') return res.status(400).json({ ok: false, error: 'Return Product is available only after Successfully Delivered.' });
  if (!ord.refundBankDetailsConfirmedAt || !ord.refundBankDetailsSnapshot) return res.status(400).json({ ok: false, error: 'Confirm customer refund bank details before returning products.' });
  const productId = String(req.body?.productId || '');
  const itemIndex = Number(req.body?.itemIndex);
  const item = (ord.items || [])[itemIndex];
  if (!item || String(item.productId || '') !== productId) return res.status(404).json({ ok: false, error: 'Order product not found.' });
  const returnQty = Number(req.body?.qty);
  const orderedQty = Number(item.qty || 0);
  if (!Number.isFinite(returnQty) || returnQty <= 0 || returnQty > orderedQty) return res.status(400).json({ ok: false, error: 'Return quantity must be greater than zero and cannot exceed ordered quantity.' });
  if (orderProductReturns.some(r => r.orderId === ord.id && Number(r.itemIndex) === itemIndex)) return res.status(409).json({ ok: false, error: 'This product is already in Return Product folder.' });
  const customer = users.find(u => String(u.id) === String(ord.customerId)) || {};
  const product = products.find(p => String(p.id) === String(item.productId)) || {};
  const ret = {
    id: `RTP-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
    orderId: ord.id, orderCreatedAt: ord.createdAt || '', deliveredAt: ord.deliveredAt || '', itemIndex, productId: item.productId, purchaseEntryId: item.purchaseEntryId || '',
    productName: item.name || item.productName || product.name || item.productId, productCode: product.code || '',
    category: product.category || '', variety: product.variety || '', step: product.step || '', replacementTime: product.replacementTime || item.replacementTime || '',
    qty: returnQty, orderedQty, unitLabel: item.unitLabel || item.unit || '', unitMode: item.unitMode || '',
    unitPrice: item.unitPrice ?? item.price ?? (orderedQty ? Number(item.lineTotal || 0) / orderedQty : null), lineTotal: orderedQty ? Number(item.lineTotal || 0) * returnQty / orderedQty : (item.lineTotal ?? null),
    refundBankDetailsSnapshot: { ...ord.refundBankDetailsSnapshot }, bankDetailsConfirmedAt: ord.refundBankDetailsConfirmedAt,
    customerId: ord.customerId, customerName: ord.customerName || customer.name || '', customerMobile: customer.mobile || '',
    customerEmail: customer.email || '', customerAddress: customer.address || '', customerCity: customer.city || '', customerPincode: customer.pincode || '',
    warehouseId: ord.warehouseId || '', warehouseName: ord.warehouseName || '',
    partnerId: ord.partnerId || '', partnerName: ord.partnerName || '',
    orderTotal: ord.totalAmount || 0, paymentStatus: ord.paymentStatus || '', paymentMethod: ord.paymentMethod || '',
    status: 'PENDING', createdAt: new Date().toISOString(), createdById: actor.id, createdByName: actor.name || actor.userId || 'Delivery Partner', createdByRole: actor.role, requestedBy: actor.name || actor.userId || 'Delivery Partner'
  };
  orderProductReturns.unshift(ret); persistStore();
  res.status(201).json({ ok: true, returnProduct: ret });
});
app.post('/api/product-returns/order/:orderId/verify-in-house/:boxId', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (actor.role !== 'delivery_partner') return res.status(403).json({ ok: false, error: 'Only Delivery Partner Admin can verify In House Waiting boxes.' });
  const orderId = String(req.params.orderId || '');
  const partnerId = String(actor.partnerId || actor.orgId || '');
  const boxId = String(req.params.boxId || '');
  const legacyCreatorId = boxId.startsWith('LEGACY-') ? boxId.slice(7) : '';
  const rows = orderProductReturns.filter(r => String(r.orderId) === orderId && (legacyCreatorId ? (!r.returnBatchId && String(r.createdById || '') === legacyCreatorId) : String(r.returnBatchId || '') === boxId) && r.returnType === 'IN_HOUSE' && String(r.partnerId || '') === partnerId && String(r.createdByRole || '') === 'delivery_partner_boys' && r.status === 'IN_HOUSE_WAITING');
  if (!rows.length) return res.status(404).json({ ok: false, error: 'Delivery Boy bill-edited In House Waiting box not found.' });
  if (rows.every(r => r.verifyStatus === 'VERIFIED')) return res.json({ ok: true, verified: true, alreadyVerified: true });
  const at = new Date().toISOString();
  rows.forEach(r => { r.verifyStatus = 'VERIFIED'; r.verifiedAt = at; r.verifiedById = actor.id; r.verifiedByName = actor.name || actor.userId || 'Delivery Partner Admin'; });
  persistStore();
  res.json({ ok: true, verified: true, verifiedAt: at });
});

app.post('/api/product-returns/order/:orderId/status', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['admin','warehouse_admin'].includes(actor.role)) return res.status(403).json({ ok: false, error: 'Only Admin and Warehouse Admin can confirm or reject returned products.' });
  const orderId = String(req.params.orderId);
  const order = orders.find(o => String(o.id) === orderId);
  if (!order || (actor.role !== 'admin' && String(order.warehouseId || '') !== String(actor.warehouseId || actor.orgId || ''))) return res.status(403).json({ ok: false, error: 'This order does not belong to your warehouse.' });
  const status = String(req.body?.status || '').toUpperCase();
  const isInside = ['INSIDE_CONFIRMED','INSIDE_REJECTED'].includes(status);
  const isInHouse = ['IN_HOUSE_CONFIRMED','IN_HOUSE_REJECTED'].includes(status);
  if (isInside ? !['INSIDE_CONFIRMED','INSIDE_REJECTED'].includes(status) : (isInHouse ? !['IN_HOUSE_CONFIRMED','IN_HOUSE_REJECTED'].includes(status) : !['CONFIRMED','REJECTED'].includes(status))) return res.status(400).json({ ok: false, error: 'Invalid return decision.' });
  const deliveryCreatorRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  const warehouseCreatorRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const pending = orderProductReturns.filter(r => r.orderId === orderId && r.status === ((isInHouse || isInside) ? 'IN_HOUSE_WAITING' : 'PENDING') && (isInside ? (r.returnType === 'IN_HOUSE' && warehouseCreatorRoles.includes(String(r.createdByRole || ''))) : (isInHouse ? (r.returnType === 'IN_HOUSE' && deliveryCreatorRoles.includes(String(r.createdByRole || ''))) : (r.returnType || 'CUSTOMER') !== 'IN_HOUSE')));
  if (!pending.length) return res.status(404).json({ ok: false, error: 'No pending returned products for this order.' });
  pending.forEach(r => { r.status = status; r.reviewedAt = new Date().toISOString(); r.reviewedBy = actor.name || actor.userId || 'Warehouse Admin'; });
  if (status === 'CONFIRMED') {
    const confirmedRows = orderProductReturns.filter(r => r.orderId === orderId && r.status === 'CONFIRMED');
    const order = orders.find(o => String(o.id) === orderId) || {};
    const amount = Math.round(confirmedRows.reduce((sum, r) => sum + Number(r.lineTotal || 0), 0) * 100) / 100;
    let refund = refundLedger.find(x => x.orderId === orderId);
    if (!refund) {
      refund = { id: `RFD-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, orderId, customerId: order.customerId || confirmedRows[0]?.customerId || '', customerName: order.customerName || confirmedRows[0]?.customerName || '', customerMobile: confirmedRows[0]?.customerMobile || '', warehouseId: order.warehouseId || confirmedRows[0]?.warehouseId || '', warehouseName: order.warehouseName || confirmedRows[0]?.warehouseName || '', partnerId: order.partnerId || confirmedRows[0]?.partnerId || '', partnerName: order.partnerName || confirmedRows[0]?.partnerName || '', amount, bankDetails: { ...(confirmedRows[0]?.refundBankDetailsSnapshot || {}) }, products: confirmedRows.map(r => ({ productName:r.productName, qty:r.qty, unitLabel:r.unitLabel, amount:r.lineTotal })), status: 'PENDING', createdAt: new Date().toISOString() };
      refundLedger.unshift(refund);
    } else if (refund.status === 'PENDING') { refund.amount = amount; refund.products = confirmedRows.map(r => ({ productName:r.productName, qty:r.qty, unitLabel:r.unitLabel, amount:r.lineTotal })); }
  }
  persistStore(); res.json({ ok: true, updated: pending.length, status });
});

// Complete Return Stock Settlement: confirmed returned products only.
app.get('/api/product-returns/settlement', requireAnyPanelUser, (req, res) => {
  if (!['admin', 'warehouse_admin'].includes(req.actor.role)) return res.status(403).json({ ok: false, error: 'Only Admin and Warehouse Admin can view complete return stock settlement.' });
  const isWarehouseAdmin = req.actor.role === 'warehouse_admin';
  const source = String(req.query.source || 'CUSTOMER').toUpperCase();
  const inHouse = source === 'IN_HOUSE';
  const inside = source === 'INSIDE';
  const whId = String(req.actor.warehouseId || req.actor.orgId || '');
  const deliveryCreatorRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  const warehouseCreatorRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const grouped = new Map();
  orderProductReturns.filter(r => r.status === (inside ? 'INSIDE_CONFIRMED' : (inHouse ? 'IN_HOUSE_CONFIRMED' : 'CONFIRMED')) && (inside ? (r.returnType === 'IN_HOUSE' && warehouseCreatorRoles.includes(String(r.createdByRole || ''))) : (inHouse ? (r.returnType === 'IN_HOUSE' && deliveryCreatorRoles.includes(String(r.createdByRole || ''))) : (r.returnType || 'CUSTOMER') !== 'IN_HOUSE')) && (!isWarehouseAdmin || String(r.warehouseId) === whId)).forEach(r => {
    const key = String(r.orderId);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(r);
  });
  const list = [...grouped.entries()].map(([orderId, returns]) => {
    const ord = orders.find(o => String(o.id) === orderId) || {};
    const amount = Math.round(returns.reduce((sum, r) => sum + Number(r.lineTotal || 0), 0) * 100) / 100;
    const settled = returns.every(r => !!r.stockSettledAt);
    const profitReversed = Math.round(returns.reduce((sum, r) => sum + Number(r.stockSettlementProfitReversed || 0), 0) * 100) / 100;
    return { orderId, warehouseId: returns[0]?.warehouseId || ord.warehouseId || '', warehouseName: returns[0]?.warehouseName || ord.warehouseName || '', customerName: returns[0]?.customerName || ord.customerName || '', amount, products: returns.map(r => ({ productName: r.productName, productId: r.productId, qty: r.qty, unitLabel: r.unitLabel })), settled, settledAt: returns.map(r => r.stockSettledAt).filter(Boolean).sort().slice(-1)[0] || null, profitReversed, settlementDetails: returns.flatMap(r => r.stockSettlementDetails || []) };
  });
  const summary = warehouses.filter(w => !isWarehouseAdmin || String(w.id) === whId).map(w => {
    const rows = list.filter(a => String(a.warehouseId) === String(w.id));
    return { warehouseId: w.id, warehouseName: w.firmName || w.name || w.id, totalOrders: rows.length, pendingOrders: rows.filter(a => !a.settled).length, settledOrders: rows.filter(a => a.settled).length, settledProfitReversed: Math.round(rows.reduce((sum, a) => sum + (a.settled ? Number(a.profitReversed || 0) : 0), 0) * 100) / 100 };
  });
  res.json({ ok: true, orders: list, warehouses: summary, canSettle: isWarehouseAdmin || req.actor.role === 'admin' });
});
app.post('/api/product-returns/settlement', requireAnyPanelUser, (req, res) => {
  if (!['admin','warehouse_admin'].includes(req.actor.role)) return res.status(403).json({ ok: false, error: 'Only Admin and Warehouse Admin can complete return stock settlement.' });
  const source = String(req.body?.source || 'CUSTOMER').toUpperCase();
  const inHouse = source === 'IN_HOUSE';
  const inside = source === 'INSIDE';
  const deliveryCreatorRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  const warehouseCreatorRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const ids = Array.isArray(req.body?.orderIds) ? [...new Set(req.body.orderIds.map(String))] : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Select at least one confirmed return order.' });
  const whId = String(req.actor.warehouseId || req.actor.orgId || '');
  const completed = [], skipped = [];
  for (const orderId of ids) {
    const ord = orders.find(o => String(o.id) === orderId);
    const returns = orderProductReturns.filter(r => String(r.orderId) === orderId && r.status === (inside ? 'INSIDE_CONFIRMED' : (inHouse ? 'IN_HOUSE_CONFIRMED' : 'CONFIRMED')) && (inside ? (r.returnType === 'IN_HOUSE' && warehouseCreatorRoles.includes(String(r.createdByRole || ''))) : (inHouse ? (r.returnType === 'IN_HOUSE' && deliveryCreatorRoles.includes(String(r.createdByRole || ''))) : (r.returnType || 'CUSTOMER') !== 'IN_HOUSE')) && (req.actor.role === 'admin' || String(r.warehouseId) === whId) && !r.stockSettledAt);
    if (!ord || !returns.length) { skipped.push({ orderId, reason: 'Pending confirmed return not found in this warehouse.' }); continue; }
    const details = [];
    let profitReversed = 0;
    for (const ret of returns) {
      const prod = products.find(p => String(p.id) === String(ret.productId));
      if (!prod) { skipped.push({ orderId, reason: `Product ${ret.productId} not found.` }); continue; }
      const qty = Math.max(0, Number(ret.qty || 0));
      if (!qty) continue;
      const targetWhId = String(ret.warehouseId || ord.warehouseId || whId);
      const deductions = (Array.isArray(ord.stockDeductions) ? ord.stockDeductions : []).filter(d => String(d.productId) === String(ret.productId) && String(d.warehouseId || ord.warehouseId || '') === targetWhId);
      const matching = deductions.find(d => String(d.purchaseEntryId || '') === String(ret.purchaseEntryId || '')) || deductions[0] || null;
      const purchaseEntryId = ret.purchaseEntryId || matching?.purchaseEntryId || '';
      if (!Array.isArray(prod.warehouseStocks)) prod.warehouseStocks = [];
      let row = getWarehouseProductStockRow(prod, targetWhId);
      if (!row) { const wh = warehouses.find(w => String(w.id) === targetWhId); row = { warehouseId: targetWhId, warehouseName: wh ? (wh.firmName || wh.name || targetWhId) : targetWhId, qty: 0, unitMode: prod.unitMode, purchaseEntries: [] }; prod.warehouseStocks.push(row); }
      if (!Array.isArray(row.purchaseEntries)) row.purchaseEntries = [];
      let batch = row.purchaseEntries.find(b => String(b.purchaseEntryId || '') === String(purchaseEntryId));
      if (!batch) { const index = (prod.purchaseEntries || []).findIndex(e => String(e.id) === String(purchaseEntryId)); batch = { purchaseEntryId, purchaseEntryIndex: index, purchaseEntryName: `Purchase Entry #${Math.max(1,index+1)}`, qty: 0 }; row.purchaseEntries.push(batch); }
      batch.qty = Number(batch.qty || 0) + qty;
      row.qty = Number(row.qty || 0) + qty;
      const orderAmount = Number(ord.totalAmount || 0);
      const orderCogs = Number(ord.cogs ?? computeOrderCogs(ord));
      const returnedAmount = Number(ret.lineTotal || 0);
      const reversed = orderAmount > 0 ? Math.round((returnedAmount - orderCogs * (returnedAmount / orderAmount)) * 100) / 100 : 0;
      profitReversed += reversed;
      const detail = { productId: prod.id, productName: prod.name, purchaseEntryId, qty, unit: prod.unitMode === 'weight' ? 'g' : 'piece' };
      details.push(detail);
      ret.stockSettledAt = new Date().toISOString();
      ret.stockSettledBy = req.actor.name || req.actor.userId || req.actor.id;
      ret.stockSettlementProfitReversed = reversed;
      ret.stockSettlementDetails = [detail];
    }
    if (details.length) completed.push({ orderId, productsRestored: details.length, profitReversed: Math.round(profitReversed * 100) / 100 });
    else if (!skipped.some(x => x.orderId === orderId)) skipped.push({ orderId, reason: 'No return product stock could be restored.' });
  }
  persistStore();
  res.json({ ok: true, completed, skipped });
});

app.get('/api/admin/refund-bank-details', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin panel only.' });
  res.json({ ok: true, bankDetails: adminRefundBankDetails });
});
app.put('/api/admin/refund-bank-details', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin panel only.' });
  const ifsc = String(req.body?.ifsc || '').trim().toUpperCase();
  const bankName = String(req.body?.bankName || '').trim();
  const branchName = String(req.body?.branchName || '').trim();
  const accountHolderName = String(req.body?.accountHolderName || '').trim();
  const accountNumber = String(req.body?.accountNumber || '').trim();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) || !bankName || !branchName || !accountHolderName || !/^[0-9]{6,20}$/.test(accountNumber)) return res.status(400).json({ ok: false, error: 'Valid IFSC, bank, branch, account holder name and account number are required.' });
  adminRefundBankDetails = { ifsc, bankName, branchName, accountHolderName, accountNumber, updatedAt: new Date().toISOString() };
  persistStore();
  res.json({ ok: true, bankDetails: adminRefundBankDetails });
});

app.get('/api/customer/refund-bank-details', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'customer') return res.status(403).json({ ok: false, error: 'Customer panel only.' });
  const u = users.find(x => String(x.id) === String(req.actor.id));
  res.json({ ok: true, bankDetails: u?.refundBankDetails || null });
});
app.put('/api/customer/refund-bank-details', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'customer') return res.status(403).json({ ok: false, error: 'Customer panel only.' });
  const ifsc = String(req.body?.ifsc || '').trim().toUpperCase();
  const bankName = String(req.body?.bankName || '').trim();
  const branchName = String(req.body?.branchName || '').trim();
  const accountHolderName = String(req.body?.accountHolderName || '').trim();
  const accountNumber = String(req.body?.accountNumber || '').trim();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) || !bankName || !branchName || !accountHolderName || !/^[0-9]{6,20}$/.test(accountNumber)) {
    return res.status(400).json({ ok: false, error: 'Valid IFSC, bank, branch, account holder name and account number are required.' });
  }
  const u = users.find(x => String(x.id) === String(req.actor.id));
  if (!u) return res.status(404).json({ ok: false, error: 'Customer account not found.' });
  u.refundBankDetails = { ifsc, bankName, branchName, accountHolderName, accountNumber, updatedAt: new Date().toISOString() };
  persistStore();
  res.json({ ok: true, bankDetails: u.refundBankDetails });
});

app.get('/api/returns', requireAnyPanelUser, (req, res) => res.json({ ok: true, returns: returnRequests }));
app.post('/api/returns', requireAnyPanelUser, (req, res) => {
  const r = { id: `RET-${Date.now()}`, ...req.body, status: 'PENDING', refundStatus: 'PENDING' };
  returnRequests.unshift(r); persistStore(); res.status(201).json({ ok: true, returnRequest: r });
});
app.get('/api/warehouse-delivery-boys', requireAnyPanelUser, (req, res) => res.json({ ok: true, deliveryBoys: warehouseDeliveryBoys }));
app.post('/api/warehouse-delivery-boys', requireAnyPanelUser, (req, res) => {
  const b = { id: `WHDB-${Date.now()}`, ...req.body, status: 'AVAILABLE' };
  warehouseDeliveryBoys.push(b); persistStore(); res.status(201).json({ ok: true, deliveryBoy: b });
});

app.get('/api/staff/managed', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  const staffRoles = ['admin_manager', 'admin_staff', 'delivery_boys_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'];
  let visible = users.filter(u => staffRoles.includes(u.role));
  if (actor.role === 'admin') {
    return res.json({ ok: true, scope: 'admin', staff: visible.map(sanitizeUser), warehouses, deliveryPartners });
  }
  if (actor.role === 'warehouse_admin') {
    const warehouseId = String(actor.warehouseId || actor.orgId || '');
    if (!warehouseId || warehouseId === 'ALL') return res.status(403).json({ ok: false, error: 'Warehouse account is not linked to a warehouse.' });
    visible = visible.filter(u => u.orgType === 'warehouse' && String(u.orgId || u.warehouseId) === warehouseId);
    const wh = warehouses.find(w => String(w.id) === warehouseId);
    return res.json({ ok: true, scope: 'warehouse', organizationName: wh ? (wh.firmName || wh.name) : warehouseId, staff: visible.map(sanitizeUser) });
  }
  if (actor.role === 'delivery_partner') {
    const partnerId = String(actor.partnerId || actor.orgId || '');
    if (!partnerId || partnerId === 'ALL') return res.status(403).json({ ok: false, error: 'Delivery partner account is not linked to a delivery partner.' });
    visible = visible.filter(u => u.orgType === 'delivery_partner' && String(u.orgId || u.partnerId) === partnerId);
    const dp = deliveryPartners.find(d => String(d.id) === partnerId);
    return res.json({ ok: true, scope: 'delivery_partner', organizationName: dp ? (dp.firmName || dp.name) : partnerId, staff: visible.map(sanitizeUser) });
  }
  return res.status(403).json({ ok: false, error: 'Only Admin, Warehouse Admin and Delivery Partner can view staff.' });
});

const WAREHOUSE_STAFF_FUNCTIONS = ['READY_ORDER', 'TRANSFER_TO_DELIVERY_BOY', 'MANAGEMENT'];
app.put('/api/staff/:id/warehouse-functions', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (actor.role !== 'warehouse_admin') return res.status(403).json({ ok: false, error: 'Only Warehouse Admin can assign staff roles.' });
  const warehouseId = String(actor.warehouseId || actor.orgId || '');
  const staff = users.find(u => String(u.id) === String(req.params.id));
  if (!staff || staff.orgType !== 'warehouse' || String(staff.orgId || staff.warehouseId) !== warehouseId) return res.status(404).json({ ok: false, error: 'Staff not found in your warehouse.' });
  const selected = Array.isArray(req.body?.functions) ? [...new Set(req.body.functions.map(x => String(x).toUpperCase()))] : [];
  if (selected.some(x => !WAREHOUSE_STAFF_FUNCTIONS.includes(x))) return res.status(400).json({ ok: false, error: 'Invalid staff function.' });
  staff.warehouseFunctions = selected;
  staff.functionsUpdatedAt = new Date().toISOString();
  staff.functionsUpdatedBy = actor.id;
  persistStore();
  res.json({ ok: true, staff: sanitizeUser(staff) });
});

const CREATABLE_STAFF_ROLES = ['admin_manager', 'admin_staff', 'delivery_boys_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'];
app.post('/api/admin/staff', requireAdmin, (req, res) => {
  const b = req.body || {};
  const role = String(b.role || '').trim();
  const required = ['name', 'staffId', 'email', 'mobile', 'address', 'city', 'state', 'pincode', 'userId', 'password'];
  if (!CREATABLE_STAFF_ROLES.includes(role)) return res.status(400).json({ ok: false, error: 'Invalid staff role' });
  for (const key of required) if (!String(b[key] || '').trim()) return res.status(400).json({ ok: false, error: `${key} is required` });
  if (users.some((u) => String(u.userId || '').toLowerCase() === String(b.userId).trim().toLowerCase())) return res.status(409).json({ ok: false, error: 'User ID already exists' });
  if (users.some((u) => String(u.staffId || '').toLowerCase() === String(b.staffId).trim().toLowerCase())) return res.status(409).json({ ok: false, error: 'Staff ID already exists' });
  if (users.some((u) => String(u.email || '').toLowerCase() === String(b.email).trim().toLowerCase())) return res.status(409).json({ ok: false, error: 'Email already exists' });
  let org = null, orgType = 'admin', orgId = req.actor.id, warehouseId = 'ALL', partnerId = 'ALL';
  if (role.startsWith('warehouse_') || role === 'delivery_boys_warehouse') {
    org = warehouses.find((x) => x.id === String(b.warehouseId || ''));
    if (!org) return res.status(400).json({ ok: false, error: 'Please select a valid warehouse' });
    orgType = 'warehouse'; orgId = org.id; warehouseId = org.id; partnerId = org.deliveryPartnerId || 'ALL';
  } else if (role.startsWith('delivery_partner_')) {
    org = deliveryPartners.find((x) => x.id === String(b.partnerId || ''));
    if (!org) return res.status(400).json({ ok: false, error: 'Please select a valid delivery partner' });
    orgType = 'delivery_partner'; orgId = org.id; partnerId = org.id; warehouseId = org.warehouseId || 'ALL';
  }
  const u = {
    id: `USR-${Date.now()}-${Math.floor(Math.random()*10000)}`, name: String(b.name).trim(), staffId: String(b.staffId).trim(),
    email: String(b.email).trim(), mobile: String(b.mobile).trim(), alternateMobile: String(b.alternateMobile || '').trim(),
    address: String(b.address).trim(), landmark: String(b.landmark || '').trim(), city: String(b.city).trim(), state: String(b.state).trim(), pincode: String(b.pincode).trim(),
    userId: String(b.userId).trim(), password: String(b.password), role, orgType, orgId, parentId: orgType === 'admin' ? req.actor.id : '',
    warehouseId, partnerId, parentDetails: orgType === 'admin' ? sanitizeUser(req.actor) : null, createdAt: new Date().toISOString()
  };
  users.push(u); persistStore();
  res.status(201).json({ ok: true, user: sanitizeUser(u), credentials: users });
});
app.get('/api/admin/credentials', requireAdmin, (req, res) => res.json({ ok: true, credentials: users }));
app.put('/api/admin/credentials/:id', requireAdmin, (req, res) => {
  const u = users.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ ok: false, error: 'User not found' });
  if (req.body?.userId !== undefined) u.userId = String(req.body.userId).trim();
  if (req.body?.password) u.password = String(req.body.password);
  persistStore();
  res.json({ ok: true, user: sanitizeUser(u), credentials: users });
});
app.delete('/api/admin/credentials/:id', requireAdmin, (req, res) => {
  const u = users.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ ok: false, error: 'User not found' });
  if (u.role === 'admin') return res.status(400).json({ ok: false, error: 'Cannot delete admin user' });
  users = users.filter((x) => x.id !== req.params.id);
  persistStore();
  res.json({ ok: true, credentials: users });
});
app.get('/api/admin/backup', requireAdmin, (req, res) => res.json({ ok: true, backup: getFullStoreSnapshot() }));
app.post('/api/admin/restore', requireAdmin, (req, res) => {
  const b = req.body?.store && typeof req.body.store === 'object' ? req.body.store : (req.body || {});
  writeStore(b);
  res.json({ ok: true, store: getFullStoreSnapshot() });
});
app.get('/api/admin/recovery-snapshots', requireAdmin, (req, res) => res.json({ ok: true, snapshots: recoverySnapshots }));


app.get('/api/backup', requireAdmin, (req, res) => {
  const store = readStore();
  return res.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    backupVersion: 2,
    store
  });
});

app.post('/api/backup/restore', requireAdmin, (req, res) => {
  const incoming = req.body?.store && typeof req.body.store === 'object' ? req.body.store : req.body;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ ok: false, error: 'Invalid backup payload' });
  }
  const current = readStore();
  const nextStore = {
    users: Array.isArray(incoming.users) ? incoming.users : current.users,
    loginCredentials: Array.isArray(incoming.loginCredentials) ? incoming.loginCredentials : (Array.isArray(incoming.users) ? incoming.users : current.loginCredentials),
    warehouses: Array.isArray(incoming.warehouses) ? incoming.warehouses : current.warehouses,
    deliveryPartners: Array.isArray(incoming.deliveryPartners) ? incoming.deliveryPartners : current.deliveryPartners,
    customers: Array.isArray(incoming.customers) ? incoming.customers : current.customers,
    headings: Array.isArray(incoming.headings) ? incoming.headings : current.headings,
    headCategories: Array.isArray(incoming.headCategories) ? incoming.headCategories : current.headCategories,
    categories: Array.isArray(incoming.categories) ? incoming.categories : current.categories,
    globalStepsPool: Array.isArray(incoming.globalStepsPool) ? incoming.globalStepsPool : current.globalStepsPool,
    products: Array.isArray(incoming.products) ? incoming.products : current.products,
    transfers: Array.isArray(incoming.transfers) ? incoming.transfers : current.transfers,
    orders: Array.isArray(incoming.orders) ? incoming.orders : current.orders,
    carts: incoming.carts && typeof incoming.carts === 'object' ? incoming.carts : current.carts,
    returns: Array.isArray(incoming.returns) ? incoming.returns : current.returns,
    refunds: Array.isArray(incoming.refunds) ? incoming.refunds : current.refunds,
    warehouseDeliveryBoys: Array.isArray(incoming.warehouseDeliveryBoys) ? incoming.warehouseDeliveryBoys : current.warehouseDeliveryBoys,
    snapshots: Array.isArray(incoming.snapshots) ? incoming.snapshots : current.snapshots,
    cancelOrderArchives: Array.isArray(incoming.cancelOrderArchives) ? incoming.cancelOrderArchives : (current.cancelOrderArchives || []),
    counters: incoming.counters && typeof incoming.counters === 'object' ? incoming.counters : current.counters,
    homeDeliveryCharge: incoming.homeDeliveryCharge !== undefined ? incoming.homeDeliveryCharge : current.homeDeliveryCharge
  };
  writeStore(nextStore);
  return res.json({ ok: true, restoredAt: new Date().toISOString(), store: nextStore });
});


// ==================== OMNICART EXTENSIONS (ZERO DELETION) ====================
let payments = []; // { id, orderId, customerId, customerName, method, receivingAccount, amount, status, referenceId, warehouseId, partnerId, createdAt }
let expenses = []; // { id, scope: 'warehouse'|'partner', targetId, title, amount, createdAt }

const PAYMENT_METHODS = [
  'UPI',
  'Net Banking',
  'Credit Card',
  'Debit Card',
  'Wallet',
  'EMI',
  'Pay Later',
  'COD'
];

const CUSTODY_STAGES = [
  { key: 'WAREHOUSE', label: 'Warehouse' },
  { key: 'WAREHOUSE_DELIVERY_BOY', label: 'Warehouse Delivery Boy' },
  { key: 'DELIVERY_PARTNER', label: 'Delivery Partner' },
  { key: 'DELIVERY_PARTNER_DELIVERY_BOY', label: 'Delivery Partner Delivery Boy' },
  { key: 'DELIVERED', label: 'Delivered' }
];

const FULFILLMENT_STAGES = [
  { key: 'NEW_ORDER', label: '1. New Order' },
  { key: 'READY_ORDER', label: '2. Ready Order' },
  { key: 'PENDING_READY_ORDER', label: '3. Pending Ready Order' },
  { key: 'CONFIRM_READY_ORDER', label: '4. Confirm Ready Order' },
  { key: 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY', label: '5. Transfer to delivery boy for delivery partner' },
  { key: 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED', label: '6. Delivery boy delivered successfully to delivery partner' },
  { key: 'DP_DELIVERY_BOY', label: 'Delivery Partner Delivery Boy' },
  { key: 'DP_DELIVERED', label: 'Successfully delivered' }
];

function actorCanViewOrder(actor, ord) {
  if (!actor || !ord) return false;
  const r = String(actor.role || '');
  if (['admin', 'admin_manager', 'admin_staff', 'delivery_boys_admin'].includes(r)) return true;
  if (r === 'customer') return ord.customerId === actor.id;
  if (['warehouse_admin', 'warehouse_manager', 'warehouse_staff', 'delivery_boys_warehouse'].includes(r)) {
    const actorWarehouseId = String(actor.warehouseId || actor.orgId || '');
    if (actorWarehouseId && actorWarehouseId !== 'ALL' && String(ord.warehouseId || '') !== actorWarehouseId) return false;
    if (r !== 'warehouse_admin') {
      if (String(ord.assignedWarehouseStaffId || '') === String(actor.id)) return true;
      const stage = String(ord.fulfillmentStage || 'NEW_ORDER');
      if (stage === 'PENDING_READY_ORDER') return String(ord.assignedReadyStaffId || '') === String(actor.id);
      if (stage === 'CONFIRM_READY_ORDER') return String(ord.confirmedReadyStaffId || '') === String(actor.id);
      if (['TRANSFER_TO_WAREHOUSE_DELIVERY_BOY', 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(stage)) return String(ord.assignedTransferStaffId || '') === String(actor.id);
      return false;
    }
    return true;
  }
  if (['delivery_partner', 'delivery_partner_manager', 'delivery_partner_staff', 'delivery_partner_boys'].includes(r)) {
    const samePartner = !actor.partnerId || actor.partnerId === 'ALL' || String(ord.partnerId) === String(actor.partnerId);
    if (!samePartner) return false;
    if (r === 'delivery_partner_boys') return String(ord.assignedPartnerDeliveryBoyId || '') === String(actor.id);
    return true;
  }
  return false;
}

function computeOrderCogs(ord) {
  return (ord.items || []).reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.productId);
    const unitCost = Number(prod?.purchaseEntries?.[0]?.purchasePrice || 0);
    const qty = Number(item.qty || 1);
    const cost = prod?.unitMode === 'weight' ? (qty / 1000) * unitCost : qty * unitCost;
    return sum + Math.round(cost * 100) / 100;
  }, 0);
}

function buildOrderBill(ord) {
  const cust = users.find((u) => u.id === ord.customerId) || {};
  const pay = payments.find((p) => p.orderId === ord.id) || null;
  const items = (ord.items || []).map((i) => {
    const prod = products.find((p) => p.id === i.productId) || {};
    const qty = Number(i.qty || 1);
    const unitPrice = qty > 0 ? Math.round((Number(i.lineTotal || 0) / qty) * 100) / 100 : Number(i.lineTotal || 0);
    return {
      productId: i.productId,
      code: prod.code || '-',
      name: i.name || prod.name || '-',
      size: prod.size || '',
      unitLabel: i.unitLabel || `${qty}`,
      qty,
      unitPrice,
      lineTotal: Number(i.lineTotal || 0)
    };
  });
  const subtotal = items.reduce((s, x) => s + x.lineTotal, 0);
  const deliveryCharge = Number(ord.deliveryCharge || 0);
  const taxAmount = Number(ord.taxAmount || 0);
  const grandTotal = subtotal + deliveryCharge + taxAmount;
  return {
    invoiceNo: ord.invoiceNo || `INV-${ord.id}`,
    orderId: ord.id,
    status: ord.status || '',
    cancelledAt: ord.cancelledAt || '',
    fulfillmentStage: ord.fulfillmentStage || '',
    assignedReadyStaffId: ord.assignedReadyStaffId || '',
    createdAt: ord.createdAt || new Date().toISOString(),
    customer: {
      id: ord.customerId,
      code: cust.customerCode || ord.customerId,
      name: ord.customerName || cust.name || '-',
      mobile: cust.mobile || '-',
      altMobile: cust.altMobile || '',
      email: cust.email || '',
      address: [cust.address, cust.landmark, cust.city, cust.state, cust.pincode].filter(Boolean).join(', ') || '-'
    },
    warehouse: { id: ord.warehouseId || '', name: ord.warehouseName || ord.warehouseId || '-' },
    deliveryPartner: { id: ord.partnerId || '', name: ord.partnerName || ord.partnerId || '-' },
    items,
    removedProducts: Array.isArray(ord.removedProducts) ? ord.removedProducts : [],
    subtotal,
    deliveryCharge,
    deliveryOption: ord.deliveryOption || 'PARTNER_PICKUP',
    deliveryOptionLabel: ord.deliveryOptionLabel || (ord.deliveryOption === 'HOME_DELIVERY' ? `Please provide home delivery (NOT FREE) — ₹${deliveryCharge}` : 'Go to Delivery partner spot taken products (FREE)'),
    taxAmount,
    grandTotal,
    refundAmount: Number(ord.refundAmount || 0),
    refundStatus: ord.refundAmount > 0 ? 'REFUND DUE' : 'NO REFUND',
    payment: pay
      ? {
          id: pay.id,
          method: pay.method,
          receivingAccount: pay.receivingAccount,
          referenceId: pay.referenceId,
          status: pay.status,
          amount: pay.amount,
          paidAt: pay.createdAt
        }
      : {
          method: ord.paymentMethod || 'PENDING',
          receivingAccount: ord.receivingAccount || '-',
          referenceId: ord.paymentRef || '-',
          status: ord.paymentStatus || 'PENDING',
          amount: grandTotal
        },
    custodyStage: ord.custodyStage || 'WAREHOUSE',
    custodyHistory: ord.custodyHistory || [],
    fulfillmentStage: ord.fulfillmentStage || 'NEW_ORDER',
    assignedReadyStaffId: ord.assignedReadyStaffId || '',
    assignedReadyStaffName: ord.assignedReadyStaffName || ''
  };
}

app.post('/api/cart/checkout-with-payment', requireAnyPanelUser, (req, res) => {
  const items = carts[req.actor.id] || [];
  if (!items.length) return res.status(400).json({ ok: false, error: 'Cart empty' });
  for (const item of items) {
    const prod = products.find((p) => p.id === item.productId);
    const check = prod && validateCustomerWarehouseStock(prod, req.actor, Number(item.qty || 0));
    if (!prod || check?.error) return res.status(400).json({ ok: false, error: check?.error || 'Product not found' });
  }

  const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();
  const receivingAccount = String(req.body?.receivingAccount || 'OmniCart Main Bank A/C').trim();
  const deliveryOption = String(req.body?.deliveryOption || '').trim();
  if (!['PARTNER_PICKUP', 'HOME_DELIVERY'].includes(deliveryOption)) return res.status(400).json({ ok: false, error: 'Please select one delivery option before placing the order.' });
  const deliveryCharge = deliveryOption === 'HOME_DELIVERY' ? homeDeliveryCharge : 0;
  const taxAmount = Number(req.body?.taxAmount || 0);
  const referenceId = String(req.body?.referenceId || `TXN-${Date.now()}`).trim();
  const paymentStatus = paymentMethod === 'COD' ? 'PENDING' : 'PAID';

  const subtotal = items.reduce((s, i) => s + Number(i.lineTotal || 0), 0);
  const totalAmount = subtotal + deliveryCharge + taxAmount;
  const dpObj = deliveryPartners.find((d) => d.id === req.actor.partnerId);
  const resolvedOrderWhId = (dpObj && dpObj.warehouseId) ? dpObj.warehouseId : (req.actor.warehouseId || '');
  const whObj = warehouses.find((w) => w.id === resolvedOrderWhId);

  const now = new Date().toISOString();
  const ordId = `ORD-${Date.now()}`;
  const ord = {
    id: ordId,
    invoiceNo: `INV-${ordId}`,
    customerId: req.actor.id,
    customerName: req.actor.name,
    warehouseId: resolvedOrderWhId,
    warehouseName: whObj ? (whObj.firmName || whObj.name) : resolvedOrderWhId,
    partnerId: req.actor.partnerId || '',
    partnerName: dpObj ? (dpObj.firmName || dpObj.name) : (req.actor.partnerId || ''),
    items: items.map((i) => ({ ...i })),
    subtotal,
    deliveryCharge,
    deliveryOption,
    deliveryOptionLabel: deliveryOption === 'HOME_DELIVERY' ? `Please provide home delivery (NOT FREE) — ₹${deliveryCharge}` : 'Go to Delivery partner spot taken products (FREE)',
    taxAmount,
    totalAmount,
    status: 'CONFIRMED',
    fulfillmentStage: 'NEW_ORDER',
    refundAmount: 0,
    paymentMethod,
    paymentStatus,
    receivingAccount,
    paymentRef: referenceId,
    custodyStage: 'WAREHOUSE',
    custodyHolder: whObj ? (whObj.firmName || whObj.name) : resolvedOrderWhId,
    custodyHistory: [
      { stage: 'WAREHOUSE', label: 'Warehouse', holder: whObj ? (whObj.firmName || whObj.name) : resolvedOrderWhId, updatedBy: req.actor.name, note: 'Order placed & assigned to warehouse', at: now }
    ],
    createdAt: now
  };
  ord.cogs = computeOrderCogs(ord);

  const pay = {
    id: `PAY-${Date.now()}`,
    orderId: ord.id,
    customerId: req.actor.id,
    customerName: req.actor.name,
    method: paymentMethod,
    receivingAccount,
    amount: totalAmount,
    status: paymentStatus,
    referenceId,
    warehouseId: resolvedOrderWhId,
    partnerId: req.actor.partnerId || '',
    createdAt: now
  };

  ord.stockDeductions = [];
  for (const item of items) {
    const prod = products.find((p) => p.id === item.productId);
    if (prod) {
      const allocations = deductCustomerWarehouseStock(prod, resolvedOrderWhId, Number(item.qty || 0), item.purchaseEntryId) || [];
      allocations.forEach(a => ord.stockDeductions.push({ productId: prod.id, warehouseId: resolvedOrderWhId, purchaseEntryId: a.purchaseEntryId, qty: a.qty }));
    }
  }
  orders.unshift(ord);
  payments.unshift(pay);
  carts[req.actor.id] = [];
  persistStore();
  res.json({ ok: true, order: ord, payment: pay, bill: buildOrderBill(ord) });
});

app.get('/api/orders/scoped', requireAnyPanelUser, (req, res) => {
  const list = orders
    .filter((o) => actorCanViewOrder(req.actor, o) && (req.actor.role === 'customer' || !cancelOrderArchives.some(a => a.orderId === o.id)))
    .map((o) => {
      const pay = payments.find((p) => p.orderId === o.id);
      const orderItemsWithReplacement = (o.items || []).map((item) => {
        const product = products.find((p) => String(p.id) === String(item.productId));
        return { ...item, replacementTime: item.replacementTime || product?.replacementTime || '' };
      });
      return {
        ...o,
        items: orderItemsWithReplacement,
        paymentStatus: o.paymentStatus || pay?.status || 'PENDING',
        paymentMethod: o.paymentMethod || pay?.method || 'COD',
        receivingAccount: o.receivingAccount || pay?.receivingAccount || '-',
        custodyStage: o.custodyStage || 'WAREHOUSE',
        custodyHolder: o.custodyHolder || o.warehouseName || o.warehouseId || '-',
        custodyHistory: o.custodyHistory || [],
        fulfillmentStage: o.fulfillmentStage || 'NEW_ORDER',
        refundAmount: Number(o.refundAmount || 0),
        refundStatus: Number(o.refundAmount || 0) > 0 ? 'REFUND DUE' : 'NO REFUND'
      };
    });
  const actorWarehouseId = String(req.actor.warehouseId || '');
  const scopedPartners = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(req.actor.role)
    ? deliveryPartners.filter(dp => String(dp.warehouseId) === actorWarehouseId) : deliveryPartners;
  const warehouseStaff = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(req.actor.role)
    ? users.filter(u => ['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(u.role)
        && String(u.orgId || u.warehouseId || '') === actorWarehouseId)
        .map(u => ({ id: u.id, name: u.name, role: u.role, warehouseFunctions: u.warehouseFunctions || [] })) : [];
  const actorPartnerId = String(req.actor.partnerId || req.actor.orgId || '');
  const partnerDeliveryBoys = ['delivery_partner','delivery_partner_manager','delivery_partner_staff'].includes(req.actor.role)
    ? users.filter(u => u.role === 'delivery_partner_boys' && u.orgType === 'delivery_partner' && String(u.partnerId || '') === actorPartnerId).map(u => ({ id: u.id, name: u.name })) : [];
  res.json({ ok: true, orders: list, custodyStages: CUSTODY_STAGES, fulfillmentStages: FULFILLMENT_STAGES, paymentMethods: PAYMENT_METHODS, warehouses, deliveryPartners: scopedPartners, warehouseStaff, partnerDeliveryBoys, products: products.filter(p => !actorWarehouseId || actorWarehouseId === 'ALL' || productMatchesWarehouse(p, actorWarehouseId)) });
});

app.post('/api/orders/:id/cancel', requireAnyPanelUser, (req, res) => {
  const ord = orders.find(o => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  const actor = req.actor;
  const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const isCustomerOwner = actor.role === 'customer' && String(ord.customerId) === String(actor.id);
  const isWarehouseActor = warehouseRoles.includes(actor.role) && String(ord.warehouseId || '') === String(actor.warehouseId || '');
  const isAdminActor = ['admin','admin_manager','admin_staff','delivery_boys_admin'].includes(actor.role);
  if (!isCustomerOwner && !isWarehouseActor && !isAdminActor) return res.status(403).json({ ok: false, error: 'Only Admin, Warehouse Admin or the customer can cancel this order.' });
  if (['CANCELLED', 'DELIVERED'].includes(String(ord.status || '').toUpperCase())) return res.status(400).json({ ok: false, error: 'This order cannot be cancelled.' });
  ord.cancelledAtStage = ord.fulfillmentStage || 'NEW_ORDER';
  ord.cancelledAtCustodyStage = ord.custodyStage || 'WAREHOUSE';
  ord.cancelledAtCustodyStageLabel = (CUSTODY_STAGES.find(x => x.key === ord.cancelledAtCustodyStage)?.label) || ord.cancelledAtCustodyStage;
  const cancelledStageDef = FULFILLMENT_STAGES.find(x => x.key === ord.cancelledAtStage);
  ord.cancelledAtStageLabel = cancelledStageDef?.label || ord.cancelledAtStage;
  ord.cancelledDepartmentName = ({
    NEW_ORDER: 'Customer / Admin Order', READY_ORDER: 'Warehouse', PENDING_READY_ORDER: 'Warehouse', CONFIRM_READY_ORDER: 'Warehouse',
    TRANSFER_TO_WAREHOUSE_DELIVERY_BOY: 'Warehouse Delivery Boy', CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED: 'Delivery Partner',
    DP_DELIVERY_BOY: 'Delivery Partner Delivery Boy', DP_DELIVERED: 'Delivery Partner'
  })[ord.cancelledAtStage] || ({ WAREHOUSE: 'Warehouse', WAREHOUSE_DELIVERY_BOY: 'Warehouse Delivery Boy', DELIVERY_PARTNER: 'Delivery Partner', DELIVERY_PARTNER_DELIVERY_BOY: 'Delivery Partner Delivery Boy', DELIVERED: 'Delivered' })[ord.cancelledAtCustodyStage] || 'Order Fulfillment';
  ord.status = 'CANCELLED';
  ord.cancelVerifyStatus = 'UNVERIFY';
  ord.cancelVerifiedAt = null;
  ord.cancelVerifiedById = '';
  ord.cancelVerifiedByName = '';
  ord.cancelledAt = new Date().toISOString();
  ord.cancelledBy = actor.name || actor.userId || 'Unknown';
  ord.cancelledByRole = actor.role;
  const cancelLabel = isCustomerOwner ? 'Order Cancelled by Customer' : 'Order Cancelled by Warehouse';
  ord.fulfillmentHistory = Array.isArray(ord.fulfillmentHistory) ? ord.fulfillmentHistory : [];
  ord.fulfillmentHistory.unshift({ stage: 'CANCELLED', label: cancelLabel, updatedBy: ord.cancelledBy, role: actor.role, at: ord.cancelledAt });
  persistStore();
  res.json({ ok: true, order: ord });
});

app.post('/api/orders/:id/verify-cancelled', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (actor.role !== 'delivery_partner') return res.status(403).json({ ok: false, error: 'Only Delivery Partner Admin can verify cancelled orders.' });
  const ord = orders.find(o => String(o.id) === String(req.params.id));
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found.' });
  const partnerId = String(actor.partnerId || actor.orgId || '');
  if (String(ord.partnerId || '') !== partnerId || !actorCanViewOrder(actor, ord)) return res.status(403).json({ ok: false, error: 'This order does not belong to your delivery partner.' });
  if (String(ord.status || '').toUpperCase() !== 'CANCELLED') return res.status(400).json({ ok: false, error: 'Only cancelled orders can be verified.' });
  if (ord.cancelVerifyStatus === 'VERIFIED') return res.json({ ok: true, verified: true, alreadyVerified: true });
  ord.cancelVerifyStatus = 'VERIFIED';
  ord.cancelVerifiedAt = new Date().toISOString();
  ord.cancelVerifiedById = actor.id;
  ord.cancelVerifiedByName = actor.name || actor.userId || 'Delivery Partner Admin';
  persistStore();
  res.json({ ok: true, verified: true, order: ord });
});

// Cancelled-order archive: one shared record per Order ID. Every panel can archive
// an order it can access; Admin and Warehouse Admin receive the shared archive view.
app.post('/api/orders/:id/remove-cancelled', requireAnyPanelUser, (req, res) => {
  const ord = orders.find(o => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  if (req.actor.role === 'customer') return res.status(403).json({ ok: false, error: 'Customer Panel cannot remove cancelled orders.' });
  const actor = req.actor;
  const stage = String(ord.fulfillmentStage || 'NEW_ORDER');
  const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const partnerRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  const canMoveStage = ['admin','admin_manager','admin_staff','delivery_boys_admin'].includes(actor.role)
    || (actor.role === 'warehouse_admin' && ['NEW_ORDER','CONFIRM_READY_ORDER'].includes(stage))
    || (['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(actor.role) && ((stage === 'PENDING_READY_ORDER' && (actor.warehouseFunctions || []).includes('READY_ORDER') && String(ord.assignedReadyStaffId || '') === String(actor.id)) || (stage === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' && (actor.warehouseFunctions || []).includes('TRANSFER_TO_DELIVERY_BOY') && String(ord.assignedTransferStaffId || '') === String(actor.id))))
    || (actor.role === 'delivery_partner' && String(ord.partnerId || '') === String(actor.partnerId || actor.orgId || '') && ['CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','DP_DELIVERY_BOY'].includes(stage));
  if (!canMoveStage) return res.status(403).json({ ok: false, error: 'Only the user who has stage move permission can remove this cancelled order.' });
  if (String(ord.status || '').toUpperCase() !== 'CANCELLED') return res.status(400).json({ ok: false, error: 'Only cancelled orders can be removed.' });
  if (!actorCanViewOrder(req.actor, ord)) return res.status(403).json({ ok: false, error: 'You cannot remove this order.' });
  let archive = cancelOrderArchives.find(a => a.orderId === ord.id);
  if (!archive) {
    archive = {
      id: `CANCEL-${ord.id}`,
      orderId: ord.id,
      warehouseId: ord.warehouseId || '',
      warehouseName: ord.warehouseName || ord.warehouseId || '-',
      cancelDepartmentName: ord.cancelledDepartmentName || 'Order Fulfillment',
      cancelDepartmentStage: ord.cancelledAtCustodyStageLabel || ord.cancelledAtStageLabel || ord.fulfillmentStage || 'NEW_ORDER',
      customerName: ord.customerName || '-',
      totalAmount: Number(ord.totalAmount || 0),
      cancelledAt: ord.cancelledAt || new Date().toISOString(),
      cancelledBy: ord.cancelledBy || 'Unknown',
      removedAt: new Date().toISOString(),
      removedByUserId: req.actor.id,
      removedBy: req.actor.name || req.actor.userId || req.actor.id,
      removedByRole: req.actor.role,
      settled: false,
      settlementDetails: []
    };
    cancelOrderArchives.unshift(archive);
  }
  persistStore();
  res.json({ ok: true, archive, alreadyArchived: cancelOrderArchives.filter(a => a.orderId === ord.id).length > 1 });
});

app.get('/api/cancel-orders/unremoved', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'delivery_partner') return res.status(403).json({ ok: false, error: 'Only Delivery Partner Admin can view unremoved cancelled orders.' });
  const partnerId = String(req.actor.partnerId || req.actor.orgId || '');
  const archivedIds = new Set(cancelOrderArchives.map(a => String(a.orderId)));
  const list = orders.filter(o => String(o.status || '').toUpperCase() === 'CANCELLED'
    && String(o.partnerId || '') === partnerId && !archivedIds.has(String(o.id)) && actorCanViewOrder(req.actor, o));
  res.json({ ok: true, orders: list });
});

app.get('/api/cancel-orders', requireAnyPanelUser, (req, res) => {
  const role = String(req.actor.role || '');
  let list = cancelOrderArchives;
  if (role === 'warehouse_admin') {
    list = list.filter(a => String(a.warehouseId) === String(req.actor.warehouseId || req.actor.orgId || ''));
  } else if (role !== 'admin') {
    list = list.filter(a => String(a.removedByUserId) === String(req.actor.id));
  }
  const enriched = list.map(a => {
    const ord = orders.find(o => o.id === a.orderId) || {};
    return { ...a, items: ord.items || [], totalAmount: Number(ord.totalAmount ?? a.totalAmount ?? 0), cogs: Number(ord.cogs ?? computeOrderCogs(ord)), profitReversed: Number(ord.cancelStockSettlementProfitReversed || 0), settled: !!(a.settled || ord.cancelStockSettledAt), settledAt: a.settledAt || ord.cancelStockSettledAt || null, settlementDetails: a.settlementDetails || [] };
  });
  res.json({ ok: true, orders: enriched });
});

app.get('/api/cancel-orders/settlement', requireAnyPanelUser, (req, res) => {
  if (!['admin', 'warehouse_admin'].includes(req.actor.role)) return res.status(403).json({ ok: false, error: 'Only Admin and Warehouse Admin can view complete cancel stock settlement.' });
  const isWarehouseAdmin = req.actor.role === 'warehouse_admin';
  const whId = String(req.actor.warehouseId || req.actor.orgId || '');
  const list = cancelOrderArchives.filter(a => !isWarehouseAdmin || String(a.warehouseId) === whId).map(a => {
    const ord = orders.find(o => o.id === a.orderId) || {};
    return { ...a, items: ord.items || [], totalAmount: Number(ord.totalAmount || a.totalAmount || 0), cogs: Number(ord.cogs ?? computeOrderCogs(ord)), settled: !!(a.settled || ord.cancelStockSettledAt), settledAt: a.settledAt || ord.cancelStockSettledAt || null, settlementDetails: a.settlementDetails || [] };
  });
  const summary = warehouses.filter(w => !isWarehouseAdmin || String(w.id) === whId).map(w => {
    const rows = list.filter(a => String(a.warehouseId) === String(w.id));
    return { warehouseId: w.id, warehouseName: w.firmName || w.name || w.id, totalOrders: rows.length, pendingOrders: rows.filter(a => !a.settled).length, settledOrders: rows.filter(a => a.settled).length, settledProfitReversed: Math.round(rows.reduce((sum, a) => sum + (a.settled ? (Number(a.totalAmount || 0) - Number(a.cogs || 0)) : 0), 0) * 100) / 100 };
  });
  res.json({ ok: true, orders: list, warehouses: summary, canSettle: isWarehouseAdmin });
});

app.post('/api/cancel-orders/settlement', requireAnyPanelUser, (req, res) => {
  if (req.actor.role !== 'warehouse_admin') return res.status(403).json({ ok: false, error: 'Only Warehouse Admin can complete stock settlement.' });
  const ids = Array.isArray(req.body?.orderIds) ? [...new Set(req.body.orderIds.map(String))] : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Select at least one cancelled order.' });
  const whId = String(req.actor.warehouseId || req.actor.orgId || '');
  const completed = [], skipped = [];
  for (const id of ids) {
    const archive = cancelOrderArchives.find(a => a.orderId === id && String(a.warehouseId) === whId);
    const ord = orders.find(o => o.id === id);
    if (!archive || !ord || String(ord.status || '').toUpperCase() !== 'CANCELLED') { skipped.push({ orderId: id, reason: 'Cancelled order not found in this warehouse archive.' }); continue; }
    if (archive.settled || ord.cancelStockSettledAt) { skipped.push({ orderId: id, reason: 'Already settled.' }); continue; }
    let deductions = Array.isArray(ord.stockDeductions) ? ord.stockDeductions : [];
    if (!deductions.length) {
      deductions = (ord.items || []).map(item => ({ productId: item.productId, warehouseId: ord.warehouseId, purchaseEntryId: item.purchaseEntryId || '', qty: Number(item.qty || 0) }));
    }
    const details = [];
    for (const d of deductions) {
      const prod = products.find(p => p.id === d.productId);
      if (!prod) continue;
      const targetWh = String(d.warehouseId || ord.warehouseId || '');
      if (targetWh !== whId) continue;
      if (!Array.isArray(prod.warehouseStocks)) prod.warehouseStocks = [];
      let row = getWarehouseProductStockRow(prod, targetWh);
      if (!row) {
        const wh = warehouses.find(w => String(w.id) === targetWh);
        row = { warehouseId: targetWh, warehouseName: wh ? (wh.firmName || wh.name || targetWh) : targetWh, qty: 0, unitMode: prod.unitMode, purchaseEntries: [] };
        prod.warehouseStocks.push(row);
      }
      if (!Array.isArray(row.purchaseEntries)) row.purchaseEntries = [];
      const qty = Math.max(0, Number(d.qty || 0));
      if (!qty) continue;
      let batch = row.purchaseEntries.find(b => String(b.purchaseEntryId || '') === String(d.purchaseEntryId || ''));
      if (!batch) {
        batch = { purchaseEntryId: d.purchaseEntryId || '', purchaseEntryIndex: (prod.purchaseEntries || []).findIndex(e => String(e.id) === String(d.purchaseEntryId || '')), purchaseEntryName: `Purchase Entry #${Math.max(1, (prod.purchaseEntries || []).findIndex(e => String(e.id) === String(d.purchaseEntryId || '')) + 1)}`, qty: 0 };
        row.purchaseEntries.push(batch);
      }
      batch.qty = Number(batch.qty || 0) + qty;
      row.qty = Number(row.qty || 0) + qty;
      details.push({ productId: prod.id, productName: prod.name, purchaseEntryId: d.purchaseEntryId || '', qty, unit: prod.unitMode === 'weight' ? 'g' : 'piece' });
    }
    const cogs = Number(ord.cogs ?? computeOrderCogs(ord));
    ord.cancelStockSettledAt = new Date().toISOString();
    ord.cancelStockSettledBy = req.actor.name || req.actor.userId || req.actor.id;
    ord.cancelStockSettlementProfitReversed = Math.round((Number(ord.totalAmount || 0) - cogs) * 100) / 100;
    archive.settled = true;
    archive.settledAt = ord.cancelStockSettledAt;
    archive.settledBy = ord.cancelStockSettledBy;
    archive.settlementDetails = details;
    archive.profitReversed = ord.cancelStockSettlementProfitReversed;
    completed.push({ orderId: id, productsRestored: details.length, profitReversed: ord.cancelStockSettlementProfitReversed });
  }
  persistStore();
  res.json({ ok: true, completed, skipped });
});

app.get('/api/orders/:id/bill', requireAnyPanelUser, (req, res) => {
  const ord = orders.find((o) => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  if (!actorCanViewOrder(req.actor, ord)) return res.status(403).json({ ok: false, error: 'Access denied' });
  res.json({ ok: true, bill: buildOrderBill(ord) });
});

app.post('/api/orders/warehouse-bulk-assign', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  if (!warehouseRoles.includes(actor.role)) return res.status(403).json({ ok: false, error: 'Only warehouse staff can assign marked orders.' });
  const warehouseId = String(actor.warehouseId || actor.orgId || '').trim();
  if (!warehouseId || warehouseId === 'ALL') return res.status(403).json({ ok: false, error: 'Warehouse account is not linked to a warehouse. Please check the Warehouse Admin account.' });
  const staffId = String(req.body?.staffId || '').trim();
  const orderIds = Array.isArray(req.body?.orderIds) ? [...new Set(req.body.orderIds.map(x => String(x).trim()).filter(Boolean))] : [];
  if (!staffId) return res.status(400).json({ ok: false, error: 'Please select a staff name from the dropdown.' });
  if (!orderIds.length) return res.status(400).json({ ok: false, error: 'Please mark at least one order before assigning.' });

  // Resolve staff by internal ID, and tolerate older records whose orgType was not saved.
  const staff = users.find(u => String(u.id) === staffId
    && ['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(String(u.role || ''))
    && String(u.orgId || u.warehouseId || '') === warehouseId);
  if (!staff) return res.status(400).json({ ok: false, error: 'Selected staff account does not belong to this warehouse. Refresh the page and select the staff again.' });

  const selectedOrders = orderIds.map(id => orders.find(o => String(o.id) === id));
  const invalidOrder = selectedOrders.find(o => !o || String(o.warehouseId || '') !== warehouseId);
  if (invalidOrder) return res.status(400).json({ ok: false, error: 'A selected order is missing or belongs to another warehouse. Refresh the order list and try again.' });

  const now = new Date().toISOString();
  selectedOrders.forEach(ord => {
    // Bulk assignment places the same order directly into Pending Ready Order.
    // The selected staff is the only staff account allowed to see this task.
    ord.fulfillmentStage = 'PENDING_READY_ORDER';
    ord.assignedReadyStaffId = staff.id;
    ord.assignedReadyStaffName = staff.name;
    ord.assignedWarehouseStaffId = staff.id;
    ord.assignedWarehouseStaffName = staff.name;
    ord.assignedWarehouseAt = now;
    ord.assignedWarehouseBy = actor.name || actor.userId || 'Warehouse Admin';
    ord.warehouseAssignmentHistory = Array.isArray(ord.warehouseAssignmentHistory) ? ord.warehouseAssignmentHistory : [];
    ord.warehouseAssignmentHistory.unshift({ staffId: staff.id, staffName: staff.name, assignedBy: ord.assignedWarehouseBy, at: now, stage: 'PENDING_READY_ORDER' });
    ord.fulfillmentHistory = Array.isArray(ord.fulfillmentHistory) ? ord.fulfillmentHistory : [];
    ord.fulfillmentHistory.unshift({ stage: 'PENDING_READY_ORDER', label: '3. Pending Ready Order', updatedBy: ord.assignedWarehouseBy, role: actor.role, staffId: staff.id, at: now });
  });
  persistStore();
  res.json({ ok: true, assignedCount: selectedOrders.length, staff: { id: staff.id, name: staff.name }, orderIds: selectedOrders.map(o => o.id) });
});

function advanceOrderCustody(ord, stageKey, holder, actor, note = '') {
  const targetIndex = CUSTODY_STAGES.findIndex(s => s.key === stageKey);
  const currentIndex = CUSTODY_STAGES.findIndex(s => s.key === (ord.custodyStage || 'WAREHOUSE'));
  if (targetIndex < 0 || targetIndex <= currentIndex) return false;
  const stage = CUSTODY_STAGES[targetIndex];
  ord.custodyStage = stageKey;
  ord.custodyHolder = holder || stage.label;
  ord.status = stageKey === 'DELIVERED' ? 'DELIVERED' : stageKey;
  ord.custodyHistory = Array.isArray(ord.custodyHistory) ? ord.custodyHistory : [];
  ord.custodyHistory.unshift({ stage: stageKey, label: stage.label, holder: ord.custodyHolder, updatedBy: actor?.name || actor?.userId || 'System', role: actor?.role || 'system', note, at: new Date().toISOString() });
  return true;
}

app.post('/api/orders/:id/fulfillment-stage', requireAnyPanelUser, (req, res) => {
  const ord = orders.find((o) => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  const actor = req.actor;
  if (!actorCanViewOrder(actor, ord) || actor.role === 'customer') return res.status(403).json({ ok: false, error: 'Access denied' });
  const stage = FULFILLMENT_STAGES.find(x => x.key === String(req.body?.stage || '').toUpperCase());
  if (!stage) return res.status(400).json({ ok: false, error: 'Invalid fulfillment stage' });
  const warehouseRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const isWarehouse = warehouseRoles.includes(actor.role);
  if (isWarehouse && String(ord.warehouseId || '') !== String(actor.warehouseId || '')) return res.status(403).json({ ok: false, error: 'Order belongs to another warehouse.' });
  const assignedStaffId = String(req.body?.assignedStaffId || '');
  const deliveryPartnerRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  if (deliveryPartnerRoles.includes(actor.role)) {
    if (String(ord.partnerId || '') !== String(actor.partnerId || '')) return res.status(403).json({ ok: false, error: 'Order belongs to another delivery partner.' });
    if (stage.key === 'DP_DELIVERY_BOY' && (ord.fulfillmentStage || '') !== 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') return res.status(400).json({ ok: false, error: 'Order is not pending customer delivery.' });
    if (stage.key === 'DP_DELIVERED' && !['DP_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(ord.fulfillmentStage || '')) return res.status(400).json({ ok: false, error: 'Order is not pending delivery.' });
    if (actor.role === 'delivery_partner_boys' && (stage.key !== 'DP_DELIVERED' || String(ord.assignedPartnerDeliveryBoyId || '') !== String(actor.id))) return res.status(403).json({ ok: false, error: 'Delivery boy can update only orders assigned to this account.' });
    if (stage.key === 'DP_DELIVERY_BOY' && actor.role === 'delivery_partner_boys') return res.status(403).json({ ok: false, error: 'Only Delivery Partner management can assign a delivery boy.' });
    if (!['DP_DELIVERY_BOY','DP_DELIVERED'].includes(stage.key)) return res.status(403).json({ ok: false, error: 'Delivery partner can update only its delivery stages.' });
  }
  if (assignedStaffId) {
    if (['delivery_partner','delivery_partner_manager','delivery_partner_staff'].includes(actor.role) && stage.key === 'DP_DELIVERY_BOY') {
      const partnerId = String(actor.partnerId || actor.orgId || '');
      const boy = users.find(u => String(u.id) === assignedStaffId && u.role === 'delivery_partner_boys' && u.orgType === 'delivery_partner' && String(u.partnerId || '') === partnerId);
      if (!boy) return res.status(400).json({ ok: false, error: 'Selected delivery boy does not belong to this delivery partner.' });
      ord.assignedPartnerDeliveryBoyId = boy.id;
      ord.assignedPartnerDeliveryBoyName = boy.name;
    } else {
      if (actor.role !== 'warehouse_admin') return res.status(403).json({ ok: false, error: 'Only Warehouse Admin can assign warehouse staff.' });
      const staff = users.find(u => u.id === assignedStaffId && u.orgType === 'warehouse' && String(u.orgId || u.warehouseId) === String(ord.warehouseId));
      const requiredFunction = stage.key === 'PENDING_READY_ORDER' ? 'READY_ORDER' : (stage.key === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' ? 'TRANSFER_TO_DELIVERY_BOY' : '');
      if (!staff || !requiredFunction || !(staff.warehouseFunctions || []).includes(requiredFunction)) return res.status(400).json({ ok: false, error: 'Selected staff is not assigned to this task.' });
      if (requiredFunction === 'READY_ORDER') { ord.assignedReadyStaffId = staff.id; ord.assignedReadyStaffName = staff.name; }
      if (requiredFunction === 'TRANSFER_TO_DELIVERY_BOY') { ord.assignedTransferStaffId = staff.id; ord.assignedTransferStaffName = staff.name; }
    }
  } else if (isWarehouse && actor.role !== 'warehouse_admin') {
    const funcs = actor.warehouseFunctions || [];
    if (stage.key === 'CONFIRM_READY_ORDER' && (!(funcs.includes('READY_ORDER')) || String(ord.assignedReadyStaffId || '') !== String(actor.id) || (ord.fulfillmentStage || 'NEW_ORDER') !== 'PENDING_READY_ORDER')) return res.status(403).json({ ok: false, error: 'This order is not assigned to you for Ready Order.' });
    if (stage.key === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED' && (!(funcs.includes('TRANSFER_TO_DELIVERY_BOY')) || String(ord.assignedTransferStaffId || '') !== String(actor.id) || (ord.fulfillmentStage || '') !== 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY')) return res.status(403).json({ ok: false, error: 'This order is not assigned to you for delivery transfer.' });
    if (!['CONFIRM_READY_ORDER','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(stage.key)) return res.status(403).json({ ok: false, error: 'Warehouse staff can update only their assigned fulfillment task.' });
  }
  ord.fulfillmentStage = stage.key;
  // A single six-digit combo number is shared by every order in one warehouse-to-partner handover batch.
  if (stage.key === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') {
    const requestedCombo = String(req.body?.comboBatchId || '');
    ord.comboBatchId = /^\d{15}$/.test(requestedCombo) ? requestedCombo : String(Math.floor(100000000000000 + Math.random() * 900000000000000));
    ord.comboCode = /^\d{6}$/.test(String(req.body?.comboCode||'')) ? String(req.body.comboCode) : String(Math.floor(100000 + Math.random() * 900000));
    ord.comboPaymentSettled = false;
    ord.comboBatchCreatedAt = new Date().toISOString();
  }
  // Moving an order into the warehouse delivery-boy transfer stage also
  // updates its custody/track status automatically.
  if (stage.key === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY') {
    advanceOrderCustody(ord, 'WAREHOUSE_DELIVERY_BOY', ord.assignedTransferStaffName || 'Warehouse Delivery Boy', actor, 'Automatically updated when transferred to delivery boy for delivery partner.');
  }
  if (stage.key === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') {
    advanceOrderCustody(ord, 'DELIVERY_PARTNER', ord.partnerName || 'Delivery Partner', actor, 'Automatically handed over to Delivery Partner.');
  }
  if (stage.key === 'DP_DELIVERY_BOY') advanceOrderCustody(ord, 'DELIVERY_PARTNER_DELIVERY_BOY', ord.assignedPartnerDeliveryBoyName || 'Delivery Partner Delivery Boy', actor, 'Automatically assigned to Delivery Partner Delivery Boy.');
  if (stage.key === 'DP_DELIVERED') { ord.successfullyDeliveredById = actor.id; ord.successfullyDeliveredByName = actor.name || actor.userId || 'Delivery Partner'; ord.successfullyDeliveredByRole = actor.role || ''; advanceOrderCustody(ord, 'DELIVERED', actor.name || 'Delivery Partner Delivery Boy', actor, 'Order delivered successfully.'); ord.deliveredAt = new Date().toISOString(); }
  if (stage.key === 'CONFIRM_READY_ORDER') { ord.confirmedReadyStaffId = actor.id; ord.confirmedReadyStaffName = actor.name; }
  ord.fulfillmentHistory = Array.isArray(ord.fulfillmentHistory) ? ord.fulfillmentHistory : [];
  ord.fulfillmentHistory.unshift({ stage: stage.key, label: stage.label, updatedBy: actor.name || actor.userId, role: actor.role, staffId: assignedStaffId || actor.id, at: new Date().toISOString() });
  // A cancelled order may continue through fulfillment stages, but its cancelled status is permanent.
  if (String(ord.cancelledAt || '').trim() || String(ord.status || '').toUpperCase() === 'CANCELLED') ord.status = 'CANCELLED';
  persistStore();
  res.json({ ok: true, order: ord });
});

app.post('/api/orders/combo-paid-amount', requireAnyPanelUser, (req, res) => {
  const actor=req.actor;
  if (!['admin','admin_manager','admin_staff'].includes(actor.role)) return res.status(403).json({ok:false,error:'Admin only.'});
  const comboBatchId=String(req.body?.comboBatchId||'');
  const warehouseId=String(req.body?.warehouseId||'');
  const partnerId=String(req.body?.partnerId||'');
  const batch=orders.filter(o=>String(o.comboBatchId||'')===comboBatchId&&String(o.warehouseId||'')===warehouseId&&String(o.partnerId||'')===partnerId);
  if(!batch.length) return res.status(404).json({ok:false,error:'Combo not found.'});
  const paidAmount=Number(req.body?.paidAmount);
  if(!Number.isFinite(paidAmount)||paidAmount<0) return res.status(400).json({ok:false,error:'Enter a valid paid amount.'});
  const at=new Date().toISOString();
  batch.forEach(o=>{o.comboPaidAmount=Math.round(paidAmount*100)/100;o.comboPaidAmountUpdatedAt=at;o.comboPaidAmountUpdatedBy=actor.id;o.comboPaidAmountUpdatedByName=actor.name||actor.userId||'';});
  persistStore();
  res.json({ok:true,paidAmount:Math.round(paidAmount*100)/100,updatedAt:at});
});

app.post('/api/orders/combo-payment-mark-settled', requireAnyPanelUser, (req, res) => {
  const actor=req.actor;
  if (!['admin','admin_manager','admin_staff'].includes(actor.role)) return res.status(403).json({ok:false,error:'Admin only.'});
  const comboBatchId=String(req.body?.comboBatchId||'');
  const warehouseId=String(req.body?.warehouseId||'');
  const partnerId=String(req.body?.partnerId||'');
  const batch=orders.filter(o=>String(o.comboBatchId||'')===comboBatchId&&String(o.warehouseId||'')===warehouseId&&String(o.partnerId||'')===partnerId);
  if(!batch.length) return res.status(404).json({ok:false,error:'Combo not found.'});
  const at=new Date().toISOString();
  batch.forEach(o=>{o.comboPaymentSettled=true;o.comboPaymentSettledAt=at;o.comboPaymentSettledBy=actor.id;o.comboPaymentSettledByName=actor.name||actor.userId||'';});
  persistStore();
  res.json({ok:true,settled:true,settledAt:at});
});

app.post('/api/orders/combo-confirm', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  const comboBatchId = String(req.body?.comboBatchId || '').trim();
  const code = String(req.body?.code || '').trim();
  if (!/^\d{6,15}$/.test(comboBatchId) || !/^\d{6}$/.test(code)) return res.status(400).json({ ok: false, error: 'Code unmatched. Retry.' });
  if (actor.role !== 'warehouse_admin' && !(['warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(actor.role) && (actor.warehouseFunctions || []).includes('TRANSFER_TO_DELIVERY_BOY'))) return res.status(403).json({ ok: false, error: 'Access denied.' });
  const warehouseId = String(actor.warehouseId || actor.orgId || '');
  const batch = orders.filter(o => String(o.comboBatchId || '') === comboBatchId && String(o.warehouseId || '') === warehouseId && String(o.assignedTransferStaffId || '') === String(actor.id));
  if (!batch.length || batch.some(o => String(o.comboCode || o.comboBatchId || '') !== code)) return res.status(400).json({ ok: false, error: 'Code unmatched. Retry.' });
  if (batch.some(o => o.comboCompletedAt)) return res.json({ ok: true, completed: true, alreadyCompleted: true });
  const completedAt = new Date().toISOString();
  batch.forEach(o => { o.comboCompletedAt = completedAt; o.comboCompletedBy = actor.id; o.comboCompletedByName = actor.name || actor.userId || ''; });
  persistStore();
  res.json({ ok: true, completed: true, completedAt });
});

app.post('/api/orders/:id/bill/edit', requireAnyPanelUser, (req, res) => {
  const ord = orders.find((o) => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  if (String(ord.status || '').toUpperCase() === 'CANCELLED' || String(ord.cancelledAt || '').trim()) return res.status(403).json({ ok: false, error: 'Cancelled order ka bill edit nahi ho sakta.' });
  if (!actorCanViewOrder(req.actor, ord) || req.actor.role === 'customer') return res.status(403).json({ ok: false, error: 'Access denied' });
  const partnerEditorRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  if (partnerEditorRoles.includes(req.actor.role)) {
    if (String(ord.partnerId || '') !== String(req.actor.partnerId || req.actor.orgId || '')) return res.status(403).json({ ok:false, error:'This order belongs to another delivery partner.' });
    if (String(ord.fulfillmentStage || '') === 'DP_DELIVERED') return res.status(403).json({ ok:false, error:'Successfully delivered order ka bill edit nahi ho sakta.' });
  }
  // Only the staff member currently assigned to Ready Order may edit this bill.
  // Admins, Warehouse Admin and other staff must not edit another person's bill.
  const readyOrderRoles = ['warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  if (!partnerEditorRoles.includes(req.actor.role) && (!readyOrderRoles.includes(req.actor.role) || String(ord.fulfillmentStage || '') !== 'PENDING_READY_ORDER' || String(ord.assignedReadyStaffId || '') !== String(req.actor.id))) {
    return res.status(403).json({ ok: false, error: 'Only the assigned staff or Delivery Partner staff can edit this bill.' });
  }
  const rows = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!rows.length) return res.status(400).json({ ok: false, error: 'Bill must contain at least one product.' });
  const nextItems = [];
  const originalItemsByProduct = new Map((ord.items || []).map(item => [String(item.productId || ''), item]));
  const submittedProductIds = new Set();
  for (const row of rows) {
    const productId = String(row.productId || '');
    const prod = products.find(p => p.id === productId);
    const qty = Number(row.qty);
    const originalItem = originalItemsByProduct.get(productId);
    if (!prod || !Number.isFinite(qty) || qty <= 0) return res.status(400).json({ ok: false, error: 'Select valid products and quantities.' });
    if (!originalItem || submittedProductIds.has(productId)) return res.status(400).json({ ok: false, error: 'Edit Bill mein sirf existing products ki quantity kam kar sakte hain. Naya product add nahi kar sakte.' });
    submittedProductIds.add(productId);
    if (qty > Number(originalItem.qty || 0) + 0.000001) return res.status(400).json({ ok: false, error: 'Product quantity increase nahi kar sakte. Sirf decrease kar sakte hain.' });
    if (ord.warehouseId && !productMatchesWarehouse(prod, ord.warehouseId)) return res.status(400).json({ ok: false, error: `${prod.name} is not available for this warehouse.` });
    const entry = (prod.purchaseEntries || []).find(e => e.id === row.purchaseEntryId) || prod.purchaseEntries?.[0];
    const pricing = computeCartItemPricing(prod, qty, entry);
    if (pricing.error) return res.status(400).json({ ok: false, error: `${prod.name}: ${pricing.error}` });
    nextItems.push({ productId: prod.id, name: prod.name, qty: pricing.qty, unitMode: pricing.unitMode, unitLabel: pricing.unitLabel, lineTotal: pricing.lineTotal, slabLabel: pricing.slabLabel, purchaseEntryId: entry?.id || '', warehouseId: ord.warehouseId });
  }
  const oldTotal = Number(ord.totalAmount || 0);
  const nextByProduct = new Map(nextItems.map(item => [String(item.productId), item]));
  const removedNow = [];
  for (const oldItem of (ord.items || [])) {
    const nextItem = nextByProduct.get(String(oldItem.productId));
    const oldQty = Number(oldItem.qty || 0);
    const nextQty = nextItem ? Number(nextItem.qty || 0) : 0;
    const removedQty = Math.max(0, oldQty - nextQty);
    if (removedQty > 0.000001) {
      const weight = oldItem.unitMode === 'weight';
      const grams = Math.round(removedQty);
      const kg = Math.floor(grams / 1000), g = grams % 1000;
      const removedLabel = weight ? (kg && g ? `${kg}kg ${g}g` : (kg ? `${kg}kg` : `${g}g`)) : `${removedQty} pcs`;
      removedNow.push({ productId: oldItem.productId, name: oldItem.name || 'Product', qty: removedQty, unitMode: oldItem.unitMode || 'piece', unitLabel: removedLabel, removedAt: new Date().toISOString() });
    }
  }
  const customerForInHouse = users.find(u => String(u.id) === String(ord.customerId)) || {};
  const returnBatchId = `IHB-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
  for (const removed of removedNow) {
    const product = products.find(p => String(p.id) === String(removed.productId)) || {};
    orderProductReturns.unshift({
      id: `IHR-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, returnBatchId, returnType:'IN_HOUSE',
      orderId: ord.id, orderCreatedAt: ord.createdAt || '', deliveredAt: ord.deliveredAt || '', itemIndex: -1,
      productId: removed.productId, purchaseEntryId: (ord.items || []).find(i => String(i.productId)===String(removed.productId))?.purchaseEntryId || '',
      productName: removed.name || product.name || removed.productId, productCode: product.code || '', category: product.category || '', variety: product.variety || '',
      qty: removed.qty, orderedQty: removed.qty, unitLabel: removed.unitLabel, unitMode: removed.unitMode,
      unitPrice: 0, lineTotal: 0, customerId:ord.customerId, customerName:ord.customerName || customerForInHouse.name || '', customerMobile:customerForInHouse.mobile || '',
      customerEmail:customerForInHouse.email || '', customerAddress:customerForInHouse.address || '', customerCity:customerForInHouse.city || '', customerPincode:customerForInHouse.pincode || '',
      warehouseId:ord.warehouseId || '', warehouseName:ord.warehouseName || '', partnerId:ord.partnerId || '', partnerName:ord.partnerName || '',
      orderTotal:ord.totalAmount || 0, paymentStatus:ord.paymentStatus || '', paymentMethod:ord.paymentMethod || '',
      status:'IN_HOUSE_WAITING', verifyStatus: req.actor.role === 'delivery_partner_boys' ? 'UNVERIFIED' : '', verifiedAt: '', verifiedById: '', verifiedByName: '', createdAt:removed.removedAt || new Date().toISOString(), createdById:req.actor.id,
      createdByName:req.actor.name || req.actor.userId || '', createdByRole:req.actor.role, requestedBy:req.actor.name || req.actor.userId || ''
    });
  }
  ord.removedProducts = [...(Array.isArray(ord.removedProducts) ? ord.removedProducts : []), ...removedNow];
  const subtotal = nextItems.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
  const deliveryCharge = Number(ord.deliveryCharge || 0);
  const taxAmount = Number(ord.taxAmount || 0);
  const newTotal = Math.round((subtotal + deliveryCharge + taxAmount) * 100) / 100;
  const pay = payments.find(p => p.orderId === ord.id);
  const method = String(ord.paymentMethod || pay?.method || 'COD').toUpperCase();
  const paid = String(ord.paymentStatus || pay?.status || 'PENDING').toUpperCase() === 'PAID';
  const paidAmount = Number(pay?.amount ?? oldTotal);
  const refund = paid && method !== 'COD' && newTotal < paidAmount ? Math.round((paidAmount - newTotal) * 100) / 100 : 0;
  ord.items = nextItems;
  ord.subtotal = subtotal;
  ord.totalAmount = newTotal;
  ord.refundAmount = refund;
  ord.billEditedAt = new Date().toISOString();
  ord.billEditedBy = req.actor.name || req.actor.userId;
  ord.invoiceNo = `${ord.invoiceNo || `INV-${ord.id}`}-R${Date.now().toString().slice(-5)}`;
  if (pay) { pay.refundAmount = refund; pay.refundStatus = refund > 0 ? 'REFUND DUE' : 'NO REFUND'; }
  persistStore();
  res.json({ ok: true, order: ord, bill: buildOrderBill(ord) });
});

app.post('/api/orders/:id/custody', requireAnyPanelUser, (req, res) => {
  const ord = orders.find((o) => o.id === req.params.id);
  if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
  if (!actorCanViewOrder(req.actor, ord)) return res.status(403).json({ ok: false, error: 'Access denied' });
  if (req.actor.role === 'customer') return res.status(403).json({ ok: false, error: 'Customer cannot update custody' });

  const stageKey = String(req.body?.stage || 'WAREHOUSE').toUpperCase();
  const stageObj = CUSTODY_STAGES.find((s) => s.key === stageKey);
  if (!stageObj) return res.status(400).json({ ok: false, error: 'Invalid custody stage' });

  if (req.actor.role !== 'warehouse_admin') return res.status(403).json({ ok: false, error: 'Only Warehouse Admin can manually change Track Status.' });
  if (String(ord.warehouseId || '') !== String(req.actor.warehouseId || req.actor.orgId || '')) return res.status(403).json({ ok: false, error: 'Order belongs to another warehouse.' });
  const stageIndex = CUSTODY_STAGES.findIndex(s => s.key === stageObj.key);
  const currentIndex = CUSTODY_STAGES.findIndex(s => s.key === (ord.custodyStage || 'WAREHOUSE'));
  if (stageIndex < currentIndex) return res.status(400).json({ ok: false, error: 'Track Status can move forward only. Moving to a previous stage is not allowed.' });
  const holder = String(req.body?.holder || stageObj.label).trim();
  const note = String(req.body?.note || '').trim();
  const now = new Date().toISOString();

  ord.custodyStage = stageObj.key;
  ord.custodyHolder = holder;
  ord.status = stageObj.key === 'DELIVERED' ? 'DELIVERED' : stageObj.key;
  // Once Warehouse hands the order to the Delivery Partner, move the same order
  // out of New Order and into the Delivery Partner's Pending Customer Delivery list.
  if (stageObj.key === 'DELIVERY_PARTNER' && ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'].includes(req.actor.role)) {
    if (String(ord.warehouseId || '') !== String(req.actor.warehouseId || '')) return res.status(403).json({ ok: false, error: 'Order belongs to another warehouse.' });
    ord.fulfillmentStage = 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED';
  }
  ord.custodyHistory = Array.isArray(ord.custodyHistory) ? ord.custodyHistory : [];
  ord.custodyHistory.unshift({
    stage: stageObj.key,
    label: stageObj.label,
    holder,
    updatedBy: req.actor.name,
    role: req.actor.role,
    note,
    at: now
  });

  persistStore();
  res.json({ ok: true, order: ord });
});

function canViewRefundLedger(actor, row) {
  if (actor.role === 'admin') return true;
  if (actor.role === 'warehouse_admin') return String(row.warehouseId) === String(actor.warehouseId || actor.orgId || '');
  if (actor.role === 'customer') return String(row.customerId) === String(actor.id);
  if (['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'].includes(actor.role)) return String(row.partnerId) === String(actor.partnerId || actor.orgId || '');
  return false;
}
app.get('/api/refund-ledger', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['admin','warehouse_admin','delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys','customer'].includes(actor.role)) return res.status(403).json({ok:false,error:'Refund ledger is not available for this panel.'});
  const rows = refundLedger.filter(r => canViewRefundLedger(actor,r));
  res.json({ok:true, refunds:rows, adminBankDetails: actor.role === 'admin' || actor.role === 'warehouse_admin' ? adminRefundBankDetails : null, canPay: actor.role === 'admin' || actor.role === 'warehouse_admin'});
});
app.post('/api/refund-ledger/pay-selected', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  if (!['admin','warehouse_admin'].includes(actor.role)) return res.status(403).json({ok:false,error:'Only Admin or Warehouse Admin can record refund payment.'});
  const ids = Array.isArray(req.body?.refundIds) ? [...new Set(req.body.refundIds.map(String))] : [];
  const utr = String(req.body?.utr || '').trim();
  if (!ids.length) return res.status(400).json({ok:false,error:'Select at least one refund.'});
  if (!utr || utr.length < 6 || utr.length > 40) return res.status(400).json({ok:false,error:'Enter valid bank transfer UTR / reference number.'});
  if (!adminRefundBankDetails?.accountNumber) return res.status(400).json({ok:false,error:'Admin refund source bank account is not configured.'});
  const selected = ids.map(id => refundLedger.find(r => r.id === id));
  if (selected.some(r => !r || r.status !== 'PENDING' || !canViewRefundLedger(actor,r))) return res.status(400).json({ok:false,error:'One or more selected refunds are unavailable or already processed.'});
  const bankCheck = selected.every(r => { const b=r.bankDetails||{}; return /^[0-9]{6,20}$/.test(String(b.accountNumber||'')) && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(b.ifsc||'')) && b.accountHolderName && b.bankName; });
  if (!bankCheck) return res.status(400).json({ok:false,error:'Customer bank details incomplete. Payment blocked for safety.'});
  const now = new Date().toISOString();
  selected.forEach(r => { r.status='SUCCESS'; r.paidAt=now; r.paidBy=actor.name||actor.userId||actor.role; r.utr=utr; r.sourceBankDetails={...adminRefundBankDetails}; });
  persistStore(); res.json({ok:true,updated:selected.length,refunds:selected});
});

app.get('/api/payments/ledger', requireAnyPanelUser, (req, res) => {
  const visibleOrderIds = new Set(orders.filter((o) => actorCanViewOrder(req.actor, o)).map((o) => o.id));
  const list = payments.filter((p) => {
    if (['admin', 'admin_manager', 'admin_staff'].includes(req.actor.role)) return true;
    return p.customerId === req.actor.id || visibleOrderIds.has(p.orderId);
  });

  const accountSummaryMap = new Map();
  list.forEach((p) => {
    const acc = p.receivingAccount || 'Unspecified Account';
    if (!accountSummaryMap.has(acc)) accountSummaryMap.set(acc, { account: acc, totalAmount: 0, paidCount: 0, pendingAmount: 0 });
    const row = accountSummaryMap.get(acc);
    if (p.status === 'PAID') {
      row.totalAmount += Number(p.amount || 0);
      row.paidCount += 1;
    } else {
      row.pendingAmount += Number(p.amount || 0);
    }
  });

  res.json({
    ok: true,
    payments: list,
    accountSummary: Array.from(accountSummaryMap.values()),
    paymentMethods: PAYMENT_METHODS
  });
});

app.post('/api/payments/:id/mark-paid', requireAnyPanelUser, (req, res) => {
  const pay = payments.find((p) => p.id === req.params.id);
  if (!pay) return res.status(404).json({ ok: false, error: 'Payment not found' });
  pay.status = 'PAID';
  if (req.body?.receivingAccount) pay.receivingAccount = String(req.body.receivingAccount).trim();
  const ord = orders.find((o) => o.id === pay.orderId);
  if (ord) {
    ord.paymentStatus = 'PAID';
    ord.receivingAccount = pay.receivingAccount;
  }
  persistStore();
  res.json({ ok: true, payment: pay });
});

app.get('/api/stock/warehouse/:warehouseId', requireAnyPanelUser, (req, res) => {
  const whId = req.params.warehouseId;
  const wh = warehouses.find((w) => w.id === whId);
  if (!wh) return res.status(404).json({ ok: false, error: 'Warehouse not found' });

  const list = products.map(normalizeProductWarehouses).filter((p) => productMatchesWarehouse(p, whId));
  const outOfStock = list.filter((p) => Number(p.totalStock || 0) <= 0);
  const lowStock = list.filter((p) => Number(p.totalStock || 0) > 0 && Number(p.totalStock || 0) <= Number(p.lowStockThreshold || 0));
  const inStock = list.filter((p) => Number(p.totalStock || 0) > Number(p.lowStockThreshold || 0));

  res.json({ ok: true, warehouse: wh, total: list.length, outOfStock, lowStock, inStock, products: list });
});

app.post('/api/pnl/expenses', requireAdmin, (req, res) => {
  const { scope, targetId, title, amount } = req.body || {};
  if (!['warehouse', 'partner'].includes(scope) || !targetId || !title) {
    return res.status(400).json({ ok: false, error: 'scope, targetId and title required' });
  }
  const exp = { id: `EXP-${Date.now()}`, scope, targetId, title: String(title).trim(), amount: Number(amount || 0), createdAt: new Date().toISOString() };
  expenses.unshift(exp);
  persistStore();
  res.status(201).json({ ok: true, expense: exp });
});

function getSettledReturnProfitAdjustment(filterFn) {
  const settledReturns = orderProductReturns.filter(r => !!r.stockSettledAt && filterFn(r));
  const returnedRevenue = Math.round(settledReturns.reduce((sum, r) => sum + Number(r.lineTotal || 0), 0) * 100) / 100;
  const profitReversed = Math.round(settledReturns.reduce((sum, r) => sum + Number(r.stockSettlementProfitReversed || 0), 0) * 100) / 100;
  const returnedCogs = Math.round((returnedRevenue - profitReversed) * 100) / 100;
  return { returnedRevenue, returnedCogs, profitReversed };
}
function getPnlSalesDeductions(filterOrder) {
  const scopedOrders = orders.filter(filterOrder);
  const grossSales = Math.round(scopedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0) * 100) / 100;
  const cancelledIds = new Set(scopedOrders.filter(o => String(o.status || '').toUpperCase() === 'CANCELLED').map(o => String(o.id)));
  cancelOrderArchives.filter(a => scopedOrders.some(o => String(o.id) === String(a.orderId))).forEach(a => cancelledIds.add(String(a.orderId)));
  const cancelledAmount = Math.round(scopedOrders.filter(o => cancelledIds.has(String(o.id))).reduce((sum, o) => sum + Number(o.totalAmount || 0), 0) * 100) / 100;
  const scopeIds = new Set(scopedOrders.map(o => String(o.id)));
  const returnedAmount = Math.round(orderProductReturns.filter(r => scopeIds.has(String(r.orderId)) && r.status === 'CONFIRMED').reduce((sum, r) => sum + Number(r.lineTotal || 0), 0) * 100) / 100;
  const revenue = Math.round((grossSales - cancelledAmount - returnedAmount) * 100) / 100;
  return { grossSales, cancelledAmount, returnedAmount, revenue };
}

app.get('/api/pnl/warehouse/:warehouseId', requireAdmin, (req, res) => {
  const whId = req.params.warehouseId;
  const wh = warehouses.find((w) => w.id === whId);
  if (!wh) return res.status(404).json({ ok: false, error: 'Warehouse not found' });
  const sales = getPnlSalesDeductions(o => String(o.warehouseId || '') === String(whId));
  const whOrders = orders.filter(o => String(o.warehouseId || '') === String(whId) && !o.cancelStockSettledAt);
  const grossCogs = whOrders.reduce((s, o) => s + (o.cogs !== undefined ? Number(o.cogs) : computeOrderCogs(o)), 0);
  const returnAdjustment = getSettledReturnProfitAdjustment(r => String(r.warehouseId || '') === String(whId));
  const cogs = Math.round((grossCogs - returnAdjustment.returnedCogs) * 100) / 100;
  const whExpenses = expenses.filter((e) => e.scope === 'warehouse' && e.targetId === whId);
  const totalExpenses = whExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = Math.round((sales.revenue - cogs - totalExpenses) * 100) / 100;
  res.json({ ok: true, warehouse: wh, ordersCount: whOrders.length, ...sales, cogs, returnSettlement: returnAdjustment, expenses: whExpenses, totalExpenses, netProfit, status: netProfit >= 0 ? 'PROFIT' : 'LOSS', orders: whOrders });
});

app.get('/api/pnl/partner/:partnerId', requireAdmin, (req, res) => {
  const dpId = req.params.partnerId;
  const dp = deliveryPartners.find((d) => d.id === dpId);
  if (!dp) return res.status(404).json({ ok: false, error: 'Delivery partner not found' });
  const sales = getPnlSalesDeductions(o => String(o.partnerId || '') === String(dpId));
  const dpOrders = orders.filter(o => String(o.partnerId || '') === String(dpId) && !o.cancelStockSettledAt);
  const grossCogs = dpOrders.reduce((s, o) => s + (o.cogs !== undefined ? Number(o.cogs) : computeOrderCogs(o)), 0);
  const returnAdjustment = getSettledReturnProfitAdjustment(r => String(r.partnerId || '') === String(dpId));
  const cogs = Math.round((grossCogs - returnAdjustment.returnedCogs) * 100) / 100;
  const dpExpenses = expenses.filter((e) => e.scope === 'partner' && e.targetId === dpId);
  const totalExpenses = dpExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = Math.round((sales.revenue - cogs - totalExpenses) * 100) / 100;
  res.json({ ok: true, partner: dp, ordersCount: dpOrders.length, ...sales, cogs, returnSettlement: returnAdjustment, expenses: dpExpenses, totalExpenses, netProfit, status: netProfit >= 0 ? 'PROFIT' : 'LOSS', orders: dpOrders });
});
// ==================== END OMNICART EXTENSIONS ====================


// ==================== WORK FLOW: ORGANIZATION-SCOPED STAFF ORDERS ====================
const WORKFLOW_ALLOWED_STAGES = ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED','DP_DELIVERY_BOY','DP_DELIVERED'];
app.get('/api/workflow/scoped', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  const warehouseRoles = ['warehouse_admin','warehouse_manager'];
  const partnerRoles = ['delivery_partner','delivery_partner_manager'];
  const adminRoles = ['admin','admin_manager','admin_staff'];
  const isAdmin = adminRoles.includes(actor.role);
  let isWarehouse, orgId;
  if (isAdmin) {
    const type = String(req.query.orgType||''); orgId = String(req.query.orgId||'');
    if (!['warehouse','partner'].includes(type) || !orgId) return res.json({ok:true,type:'admin',staff:[],orders:[],warehouses,partners:deliveryPartners,needsSelection:true});
    isWarehouse = type === 'warehouse';
    const exists = isWarehouse ? warehouses.some(w=>String(w.id)===orgId) : deliveryPartners.some(d=>String(d.id)===orgId);
    if (!exists) return res.status(404).json({ok:false,error:'Selected organization not found.'});
  } else {
    if (!warehouseRoles.includes(actor.role) && !partnerRoles.includes(actor.role)) return res.status(403).json({ok:false,error:'WORK FLOW is available only to Warehouse/Delivery Partner Admin and Manager.'});
    isWarehouse = warehouseRoles.includes(actor.role);
    orgId = String(isWarehouse ? (actor.warehouseId || actor.orgId || '') : (actor.partnerId || actor.orgId || ''));
    if (!orgId) return res.status(403).json({ok:false,error:'Your organization is not assigned.'});
  }
  // Keep each organization type strictly isolated. Delivery Partner WORK FLOW
  // must never include warehouse staff or match a warehouse orgId by mistake.
  const warehouseStaffRoles = ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'];
  const partnerStaffRoles = ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  const staff = isWarehouse
    ? users.filter(u => warehouseStaffRoles.includes(u.role) && String(u.warehouseId || u.orgId || '') === orgId)
    : users.filter(u => partnerStaffRoles.includes(u.role) && u.orgType === 'delivery_partner' && String(u.partnerId || '') === orgId);
  // Delivery Partner WORK FLOW only contains the two partner-side stages.
  // Orders still in New Order / Pending Customer Delivery remain hidden here.
  const scopedOrders = orders.filter(o => {
    const sameOrg = isWarehouse ? String(o.warehouseId || '') === orgId : String(o.partnerId || '') === orgId;
    if (!sameOrg) return false;
    return isWarehouse
      ? ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY','CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'].includes(String(o.fulfillmentStage || 'NEW_ORDER'))
      : ['DP_DELIVERY_BOY','DP_DELIVERED'].includes(String(o.fulfillmentStage || ''));
  });
  const assignedId = o => {
    if (isWarehouse) return String(o.workflowStaffId || o.assignedTransferStaffId || o.assignedReadyStaffId || o.assignedWarehouseStaffId || '');
    // For Successfully Delivered, group strictly under the partner-side user
    // who completed delivery, never under a warehouse delivery boy/old assignee.
    if (String(o.fulfillmentStage || '') === 'DP_DELIVERED') {
      const deliveredById = String(o.successfullyDeliveredById || '');
      return deliveredById;
    }
    return String(o.workflowStaffId || o.assignedPartnerDeliveryBoyId || '');
  };
  const roleLabel = u => {
    const base = ({warehouse_admin:'Warehouse Admin',warehouse_manager:'Warehouse Manager',warehouse_staff:'Warehouse Staff',delivery_boys_warehouse:'Warehouse Delivery Boy',delivery_partner:'Delivery Partner Admin',delivery_partner_manager:'Delivery Partner Manager',delivery_partner_staff:'Delivery Partner Staff',delivery_partner_boys:'Delivery Partner Delivery Boys'})[u.role] || String(u.role || 'Staff');
    const extra = isWarehouse ? (Array.isArray(u.warehouseFunctions) ? u.warehouseFunctions.map(x => ({READY_ORDER:'Ready Order',TRANSFER_TO_DELIVERY_BOY:'Transfer to Delivery Boy to Delivery Partner',MANAGEMENT:'Management'}[x] || x)) : []) : [];
    return [base, ...extra].join(', ');
  };
  const staffById = new Map(staff.map(u=>[String(u.id),u]));
  res.json({ ok:true, type:isWarehouse?'warehouse':'partner', staff:staff.map(u=>({id:u.id,name:u.name,role:roleLabel(u)})), orders:scopedOrders.map(o=>({id:o.id,warehouseId:o.warehouseId,partnerId:o.partnerId,fulfillmentStage:o.fulfillmentStage||'NEW_ORDER',workflowStaffId:assignedId(o),workflowStaffName:(String(o.fulfillmentStage||'')==='DP_DELIVERED' ? (o.successfullyDeliveredByName || (staffById.has(assignedId(o)) ? (staffById.get(assignedId(o)).name||'') : '')) : (o.workflowStaffName||o.assignedTransferStaffName||o.assignedReadyStaffName||o.assignedWarehouseStaffName||o.assignedPartnerDeliveryBoyName||'')),workflowStaffRole:(String(o.fulfillmentStage||'')==='DP_DELIVERED' ? (o.successfullyDeliveredByRole ? roleLabel({role:o.successfullyDeliveredByRole}) : (staffById.has(assignedId(o))?roleLabel(staffById.get(assignedId(o))):'')) : (staffById.has(assignedId(o))?roleLabel(staffById.get(assignedId(o))):'')),assignedTransferStaffId:o.assignedTransferStaffId||'',assignedTransferStaffName:o.assignedTransferStaffName||'',assignedReadyStaffId:o.assignedReadyStaffId||'',assignedReadyStaffName:o.assignedReadyStaffName||'',assignedWarehouseStaffId:o.assignedWarehouseStaffId||'',assignedWarehouseStaffName:o.assignedWarehouseStaffName||'',assignedPartnerDeliveryBoyId:o.assignedPartnerDeliveryBoyId||'',assignedPartnerDeliveryBoyName:o.assignedPartnerDeliveryBoyName||'',customerName:o.customerName||o.customer?.name||o.shippingAddress?.name||'',mobile:o.mobile||o.customerMobile||o.customer?.mobile||'',createdAt:o.createdAt||o.orderDate||'',items:o.items||o.products||[]})) });
});
app.post('/api/workflow/transfer', requireAnyPanelUser, (req, res) => {
  const actor = req.actor;
  const warehouseRoles = ['warehouse_admin','warehouse_manager'];
  const partnerRoles = ['delivery_partner','delivery_partner_manager'];
  const adminRoles = ['admin','admin_manager','admin_staff'];
  const isAdmin = adminRoles.includes(actor.role);
  const isWarehouse = isAdmin ? String(req.body?.orgType||'')==='warehouse' : warehouseRoles.includes(actor.role);
  if (!isAdmin && !isWarehouse && !partnerRoles.includes(actor.role)) return res.status(403).json({ok:false,error:'Access denied.'});
  const orderIds = Array.isArray(req.body?.orderIds) ? [...new Set(req.body.orderIds.map(String))] : [String(req.body?.orderId||'')];
  const targetStaffId = String(req.body?.targetStaffId || '');
  const stage = String(req.body?.fulfillmentStage || '');
  const partnerStages = ['DP_DELIVERY_BOY','DP_DELIVERED'];
  if (!WORKFLOW_ALLOWED_STAGES.includes(stage) || (isAdmin && req.body?.orgType==='partner' && !partnerStages.includes(stage)) || (!isAdmin && !isWarehouse && !partnerStages.includes(stage)) || (!isAdmin && isWarehouse && partnerStages.includes(stage))) return res.status(400).json({ok:false,error:'Please select a valid transfer stage for your organization.'});
  if (!orderIds.length || orderIds.some(x=>!x)) return res.status(400).json({ok:false,error:'Please mark at least one Order ID.'});
  const orgId = isAdmin ? String(req.body?.orgId||'') : String(isWarehouse ? (actor.warehouseId || actor.orgId || '') : (actor.partnerId || actor.orgId || ''));
  if (!orgId) return res.status(403).json({ok:false,error:'Organization not assigned.'});
  const allowedRoles = isWarehouse ? ['warehouse_admin','warehouse_manager','warehouse_staff','delivery_boys_warehouse'] : ['delivery_partner','delivery_partner_manager','delivery_partner_staff','delivery_partner_boys'];
  // Partner delivery-boy assignment must resolve only to a boy belonging to
  // this delivery partner; never fall back to a warehouse staff/org record.
  const target = users.find(u => {
    if (String(u.id) !== targetStaffId || !allowedRoles.includes(u.role)) return false;
    if (isWarehouse) return String(u.warehouseId || u.orgId || '') === orgId;
    return u.orgType === 'delivery_partner' && String(u.partnerId || '') === orgId
      && (stage !== 'DP_DELIVERY_BOY' || u.role === 'delivery_partner_boys');
  });
  if (!target) return res.status(400).json({ok:false,error: stage === 'DP_DELIVERY_BOY' && !isWarehouse ? 'Select a Delivery Partner Delivery Boy from your own delivery partner.' : 'Selected staff does not belong to your organization.'});
  const selected = orderIds.map(id=>orders.find(o=>String(o.id)===id));
  if (selected.some(o=>!o)) return res.status(404).json({ok:false,error:'One or more orders were not found.'});
  if (selected.some(o=>String(isWarehouse?(o.warehouseId||''):(o.partnerId||''))!==orgId)) return res.status(403).json({ok:false,error:'One or more orders belong to another organization.'});
  // Enforce one-way workflow progress: once an order reaches a later stage,
  // it cannot be moved back to an earlier stage. Delivered stages are final.
  const warehouseBlockedBackMoves = {
    PENDING_READY_ORDER: ['NEW_ORDER','READY_ORDER'],
    CONFIRM_READY_ORDER: ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER'],
    TRANSFER_TO_WAREHOUSE_DELIVERY_BOY: ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER'],
    CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED: ['NEW_ORDER','READY_ORDER','PENDING_READY_ORDER','CONFIRM_READY_ORDER','TRANSFER_TO_WAREHOUSE_DELIVERY_BOY']
  };
  const invalidMove = selected.find(order => {
    const currentStage = String(order.fulfillmentStage || 'NEW_ORDER');
    if (!isWarehouse && currentStage === 'DP_DELIVERED') return true;
    if (isWarehouse && currentStage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') return true;
    // Both organization workflows may change staff ownership only within the
    // order's current stage. Delivery Partner orders cannot change stage here.
    if (currentStage !== stage) return true;
    return isWarehouse && (warehouseBlockedBackMoves[currentStage] || []).includes(stage);
  });
  if (invalidMove) {
    const currentStage = String(invalidMove.fulfillmentStage || 'NEW_ORDER');
    const message = !isWarehouse && currentStage === 'DP_DELIVERED'
      ? 'Successfully delivered orders cannot be transferred to another stage.'
      : currentStage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED'
        ? 'Warehouse delivery boy delivered orders cannot be transferred to another stage.'
        : currentStage !== stage
          ? (isWarehouse
              ? 'Warehouse orders can be transferred to another staff member only within the same stage.'
              : 'Delivery Partner orders can be transferred to another staff member only within the same stage.')
          : 'This order has already moved forward and cannot be transferred to an earlier stage.';
    return res.status(400).json({ok:false,error:message,orderId:invalidMove.id});
  }
  selected.forEach(order=>{
    order.fulfillmentStage = stage;
    order.workflowStaffId = target.id;
    order.workflowStaffName = target.name;
    order.workflowStaffRole = target.role;
    order.workflowTransferredAt = new Date().toISOString();
    order.workflowTransferredBy = actor.id;
    if (isWarehouse) {
      order.assignedWarehouseStaffId = target.id; order.assignedWarehouseStaffName = target.name;
      order.assignedReadyStaffId = ''; order.assignedReadyStaffName = '';
      order.assignedTransferStaffId = ''; order.assignedTransferStaffName = '';
      order.assignedPartnerDeliveryBoyId = ''; order.assignedPartnerDeliveryBoyName = '';
      if (stage === 'PENDING_READY_ORDER' || stage === 'CONFIRM_READY_ORDER') { order.assignedReadyStaffId=target.id; order.assignedReadyStaffName=target.name; }
      if (stage === 'TRANSFER_TO_WAREHOUSE_DELIVERY_BOY' || stage === 'CONFIRM_WAREHOUSE_DELIVERY_BOY_DELIVERED') { order.assignedTransferStaffId=target.id; order.assignedTransferStaffName=target.name; }
    } else {
      // Partner workflow assignment is independent from warehouse delivery-boy
      // assignment. Clear warehouse staff pointers and keep partner-boy ownership.
      order.assignedPartnerDeliveryBoyId = ''; order.assignedPartnerDeliveryBoyName = '';
      order.assignedTransferStaffId = ''; order.assignedTransferStaffName = '';
      order.assignedReadyStaffId = ''; order.assignedReadyStaffName = '';
      order.assignedWarehouseStaffId = ''; order.assignedWarehouseStaffName = '';
      if (target.role === 'delivery_partner_boys') { order.assignedPartnerDeliveryBoyId=target.id; order.assignedPartnerDeliveryBoyName=target.name; }
    }
  });
  persistStore();
  res.json({ok:true,orderIds,stage,staff:{id:target.id,name:target.name,role:target.role}});
});
// ==================== END WORK FLOW ====================

app.listen(PORT, () => console.log(`OmniCart running on http://localhost:${PORT}`));
