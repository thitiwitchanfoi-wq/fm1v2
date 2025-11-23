let sales = [];
let categories = [];
let products = [];
let currentFilter = { categoryId: '' };
let accounts = {
  water: { balance: 0, capital: 0, profit: 0, totalProfitWithdrawn: 0, transactions: [], version: 2 },
  shrimp: { balance: 0, capital: 0, profit: 0, totalProfitWithdrawn: 0, transactions: [], version: 3, stockKg: 0, stockItems: [], totalStockGoal: 0, salesCollected: 0, soldKg: 0 }
};
let rentGoalData = {
  goal: 10000,
  saved: 0,
  history: []
};

function getEl(id) {
  return document.getElementById(id);
}

function setValue(id, value) {
  const el = getEl(id);
  if (el) el.value = value;
}

function getValue(id) {
  const el = getEl(id);
  return el ? el.value : '';
}

function setHTML(id, html) {
  const el = getEl(id);
  if (el) el.innerHTML = html;
}

function setText(id, text) {
  const el = getEl(id);
  if (el) el.textContent = text;
}

function setDisplay(id, display) {
  const el = getEl(id);
  if (el) el.style.display = display;
}

function toggleNavbar() {
  const navbarMenu = getEl('navbarMenu');
  if (navbarMenu) {
    navbarMenu.classList.toggle('show');
  }
}

function resetAllData() {
  showFloatingConfirm(
    '<strong>⚠️ คำเตือน!</strong><br><br>คุณแน่ใจหรือไม่ที่จะลบข้อมูลทั้งหมด?<br><br>ข้อมูลที่จะถูกลบ:<br>• บัญชีน้ำ 💧<br>• บัญชีกุ้ง 🦐<br>• สต็อคกุ้ง 📦<br>• ค่าที่ 🏠<br>• บันทึกการขาย 📝<br>• หมวดหมู่และสินค้า<br><br><span style="color: #dc3545; font-weight: bold;">การกระทำนี้ไม่สามารถย้อนกลับได้!</span>',
    function() {
      localStorage.removeItem('sales');
      localStorage.removeItem('categories');
      localStorage.removeItem('products');
      localStorage.removeItem('accounts');
      localStorage.removeItem('rentGoalData');
      localStorage.removeItem('calcSettings');
      localStorage.removeItem('shrimpSettings');
      
      showFloatingNotification('ลบข้อมูลทั้งหมดสำเร็จ กำลังรีเฟรชหน้า...', 'success');
      
      setTimeout(() => {
        location.reload();
      }, 1500);
    }
  );
}

function initData() {
  const savedSales = localStorage.getItem('sales');
  const savedCategories = localStorage.getItem('categories');
  const savedProducts = localStorage.getItem('products');
  const savedAccounts = localStorage.getItem('accounts');
  
  sales = savedSales ? JSON.parse(savedSales) : [];
  categories = savedCategories ? JSON.parse(savedCategories) : [];
  products = savedProducts ? JSON.parse(savedProducts) : [];
  accounts = savedAccounts ? JSON.parse(savedAccounts) : {
    water: { balance: 0, capital: 0, profit: 0, totalProfitWithdrawn: 0, transactions: [], version: 2 },
    shrimp: { balance: 0, capital: 0, profit: 0, totalProfitWithdrawn: 0, transactions: [], version: 3, stockKg: 0 }
  };
  
  if (!accounts.water.hasOwnProperty('totalProfitWithdrawn')) {
    accounts.water.totalProfitWithdrawn = 0;
  }
  if (!accounts.shrimp.hasOwnProperty('totalProfitWithdrawn')) {
    accounts.shrimp.totalProfitWithdrawn = 0;
  }
  if (!accounts.shrimp.hasOwnProperty('stockKg')) {
    accounts.shrimp.stockKg = 0;
  }
  if (!accounts.shrimp.hasOwnProperty('stockItems')) {
    accounts.shrimp.stockItems = [];
  }
  if (!accounts.shrimp.hasOwnProperty('totalStockGoal')) {
    accounts.shrimp.totalStockGoal = 0;
  }
  if (!accounts.shrimp.hasOwnProperty('salesCollected')) {
    accounts.shrimp.salesCollected = 0;
  }
  if (!accounts.shrimp.hasOwnProperty('soldKg')) {
    accounts.shrimp.soldKg = 0;
  }
  
  migrateAccounts();
  loadRentGoal();
  
  if (categories.length === 0) {
    categories = [
      { id: 1, name: 'อาหาร' },
      { id: 2, name: 'เครื่องดื่ม' },
      { id: 3, name: 'ของใช้' }
    ];
    saveCategories();
  }
  
  if (products.length === 0) {
    products = [
      { id: 1, name: 'ข้าวผัด' },
      { id: 2, name: 'กาแฟ' },
      { id: 3, name: 'น้ำดื่ม' }
    ];
    saveProducts();
  }
}

function migrateAccounts() {
  ['water', 'shrimp'].forEach(accountType => {
    const account = accounts[accountType];
    
    if (!account.version || account.version < 2) {
      account.capital = 0;
      account.profit = 0;
      account.totalProfitWithdrawn = 0;
      account.version = 2;
      
      if (account.transactions && Array.isArray(account.transactions)) {
        account.transactions.forEach(t => {
          if (t.type === 'deposit') {
            const depositCapital = t.amount - (t.profit || 0);
            const depositProfit = t.profit || 0;
            t.capitalDelta = depositCapital;
            t.profitDelta = depositProfit;
            account.capital += depositCapital;
            account.profit += depositProfit;
          } else if (t.type === 'withdraw_profit') {
            t.capitalDelta = 0;
            t.profitDelta = -t.amount;
            account.profit -= t.amount;
            account.totalProfitWithdrawn += t.amount;
          } else if (t.type === 'withdraw') {
            t.capitalDelta = -t.amount;
            t.profitDelta = 0;
            account.capital -= t.amount;
          }
        });
      }
      
      account.balance = account.capital + account.profit;
      
      saveAccounts();
    }
    
    if (accountType === 'shrimp' && account.version < 3) {
      account.totalStockGoal = 0;
      account.salesCollected = 0;
      account.soldKg = 0;
      
      if (account.stockItems && Array.isArray(account.stockItems)) {
        account.stockItems.forEach(stock => {
          const totalPrice = stock.kg * stock.pricePerKg;
          account.totalStockGoal += totalPrice;
        });
      }
      
      if (account.transactions && Array.isArray(account.transactions)) {
        account.transactions.forEach(t => {
          if (t.type === 'deposit' && t.kg) {
            account.salesCollected += t.amount;
            account.soldKg += t.kg;
          }
        });
      }
      
      account.version = 3;
      saveAccounts();
    }
  });
}

function saveSales() {
  try {
    localStorage.setItem('sales', JSON.stringify(sales));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showAlert('formAlert', 'พื้นที่จัดเก็บเต็ม ไม่สามารถบันทึกข้อมูลได้', 'error');
    }
    throw e;
  }
}

function saveAccounts() {
  try {
    localStorage.setItem('accounts', JSON.stringify(accounts));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showFloatingNotification('พื้นที่จัดเก็บเต็ม ไม่สามารถบันทึกข้อมูลได้', 'danger');
    }
    throw e;
  }
}

function saveCategories() {
  try {
    localStorage.setItem('categories', JSON.stringify(categories));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showAlert('categoryAlert', 'พื้นที่จัดเก็บเต็ม กรุณาลบรูปภาพบางส่วนหรือลดขนาดรูปภาพ', 'error');
    }
    throw e;
  }
}

function saveProducts() {
  try {
    localStorage.setItem('products', JSON.stringify(products));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showAlert('productAlert', 'พื้นที่จัดเก็บเต็ม กรุณาลบรูปภาพบางส่วนหรือลดขนาดรูปภาพ', 'error');
    }
    throw e;
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function formatMonth(monthStr) {
  if (!monthStr) return '';
  const monthNames = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
                      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const parts = monthStr.split('-');
  if (parts.length === 2) {
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${monthNames[monthIndex]} ${parseInt(parts[0]) + 543}`;
  }
  return monthStr;
}

function formatNumber(num) {
  const value = parseFloat(num);
  return (isNaN(value) ? 0 : value).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function formatKg(num) {
  const value = parseFloat(num);
  return (isNaN(value) ? 0 : value).toFixed(1).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function showAlert(elementId, message, type) {
  showFloatingNotification(message, type);
}

function showFloatingNotification(message, type) {
  const notification = getEl('floatingNotification');
  const textEl = getEl('notificationText');
  
  if (!notification || !textEl) return;
  
  notification.className = 'floating-notification';
  textEl.textContent = message;
  
  setTimeout(() => {
    notification.classList.add('show', type);
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
  
  setTimeout(() => {
    notification.classList.remove(type);
  }, 3500);
}

function showFloatingConfirm(message, onConfirm, onCancel) {
  const dialog = getEl('floatingConfirm');
  const messageEl = getEl('floatingConfirmMessage');
  const okBtn = getEl('floatingConfirmOk');
  const cancelBtn = getEl('floatingConfirmCancel');
  
  if (!dialog || !messageEl || !okBtn || !cancelBtn) return;
  
  messageEl.innerHTML = message;
  dialog.classList.add('show');
  
  function handleConfirm() {
    dialog.classList.remove('show');
    cleanup();
    if (onConfirm) onConfirm();
  }
  
  function handleCancel() {
    dialog.classList.remove('show');
    cleanup();
    if (onCancel) onCancel();
  }
  
  function cleanup() {
    okBtn.removeEventListener('click', handleConfirm);
    cancelBtn.removeEventListener('click', handleCancel);
  }
  
  okBtn.addEventListener('click', handleConfirm);
  cancelBtn.addEventListener('click', handleCancel);
}

function showConfirm(message, onConfirm) {
  const modal = getEl('confirmModal');
  const messageEl = getEl('confirmMessage');
  const okBtn = getEl('confirmOk');
  const cancelBtn = getEl('confirmCancel');
  const overlay = modal.querySelector('.confirm-overlay');
  
  if (!modal || !messageEl || !okBtn || !cancelBtn) return;
  
  messageEl.textContent = message;
  modal.classList.add('show');
  
  function handleConfirm() {
    modal.classList.remove('show');
    cleanup();
    if (onConfirm) onConfirm();
  }
  
  function handleCancel() {
    modal.classList.remove('show');
    cleanup();
  }
  
  function cleanup() {
    okBtn.removeEventListener('click', handleConfirm);
    cancelBtn.removeEventListener('click', handleCancel);
    overlay.removeEventListener('click', handleCancel);
  }
  
  okBtn.addEventListener('click', handleConfirm);
  cancelBtn.addEventListener('click', handleCancel);
  overlay.addEventListener('click', handleCancel);
}

function showPage(page) {
  setDisplay('homePage', page === 'home' ? 'block' : 'none');
  setDisplay('salePage', page === 'sale' ? 'block' : 'none');
  setDisplay('categoriesPage', page === 'categories' ? 'block' : 'none');
  setDisplay('productsPage', page === 'products' ? 'block' : 'none');
  setDisplay('calculatorPage', page === 'calculator' ? 'block' : 'none');
  setDisplay('waterAccountPage', page === 'waterAccount' ? 'block' : 'none');
  setDisplay('shrimpAccountPage', page === 'shrimpAccount' ? 'block' : 'none');
  setDisplay('rentGoalPage', page === 'rentGoal' ? 'block' : 'none');
  
  if (page === 'home') {
    updateHomeBalances();
  } else if (page === 'sale') {
    renderAll();
  } else if (page === 'categories') {
    renderCategories();
    renderCategoryOptions();
  } else if (page === 'products') {
    renderProducts();
    renderProductOptions();
  } else if (page === 'calculator') {
    loadCalcSettings();
    loadShrimpSettings();
  } else if (page === 'waterAccount') {
    renderAccountPage('water');
  } else if (page === 'shrimpAccount') {
    renderAccountPage('shrimp');
  } else if (page === 'rentGoal') {
    const savedAccounts = localStorage.getItem('accounts');
    if (savedAccounts) {
      accounts = JSON.parse(savedAccounts);
    }
    renderRentGoalPage();
  }
}

function updateHomeBalances() {
  const waterBalance = accounts.water ? accounts.water.balance : 0;
  const shrimpBalance = accounts.shrimp ? accounts.shrimp.balance : 0;
  const rentSaved = rentGoalData ? rentGoalData.saved : 0;
  
  setText('homeWaterBalance', formatNumber(waterBalance));
  setText('homeShrimpBalance', formatNumber(shrimpBalance));
  setText('homeRentSaved', formatNumber(rentSaved));
}

function renderCategories() {
  const tbody = getEl('categoriesTableBody');
  if (!tbody) return;
  
  tbody.innerHTML = '';
  
  categories.forEach((cat, index) => {
    const imgHtml = cat.image 
      ? `<img src="${cat.image}" class="item-icon" alt="${cat.name}">` 
      : '<div class="item-icon-placeholder">📁</div>';
    
    const row = `
      <tr>
        <td>${index + 1}</td>
        <td>${imgHtml}</td>
        <td>${cat.name}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editCategory(${cat.id})">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${cat.id})">ลบ</button>
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

function renderCategoryOptions() {
  const selects = [getEl('categoryId'), getEl('filterCategory')];
  
  selects.forEach(select => {
    if (!select) return;
    const currentValue = select.value;
    const isFilter = select.id === 'filterCategory';
    
    select.innerHTML = isFilter ? '<option value="">ทุกหมวดหมู่</option>' : '<option value="">-- เลือกหมวดหมู่ --</option>';
    
    categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = cat.name;
      select.appendChild(option);
    });
    
    select.value = currentValue;
  });
}

function renderProducts() {
  const tbody = getEl('productsTableBody');
  if (!tbody) return;
  
  tbody.innerHTML = '';
  
  products.forEach((prod, index) => {
    const imgHtml = prod.image 
      ? `<img src="${prod.image}" class="item-icon" alt="${prod.name}">` 
      : '<div class="item-icon-placeholder">🛍️</div>';
    
    const row = `
      <tr>
        <td>${index + 1}</td>
        <td>${imgHtml}</td>
        <td>${prod.name}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editProduct(${prod.id})">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct(${prod.id})">ลบ</button>
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

function renderProductOptions() {
  const select = getEl('saleItem');
  if (!select) return;
  
  const currentValue = select.value;
  
  select.innerHTML = '<option value="">-- เลือกสินค้า --</option>';
  
  products.forEach(prod => {
    const option = document.createElement('option');
    option.value = prod.name;
    option.textContent = prod.name;
    if (prod.image) {
      option.setAttribute('data-image', prod.image);
    }
    select.appendChild(option);
  });
  
  select.value = currentValue;
}

function getProductImage(productName) {
  const product = products.find(p => p.name === productName);
  return product && product.image ? product.image : null;
}

function getFilteredSales() {
  let filtered = sales;
  
  if (currentFilter.categoryId) {
    filtered = filtered.filter(s => s.category_id == currentFilter.categoryId);
  }
  
  return filtered;
}

function getDailySummary(limit = 30) {
  const filteredSales = getFilteredSales();
  const grouped = {};
  
  filteredSales.forEach(s => {
    const date = s.sale_date;
    if (!grouped[date]) {
      grouped[date] = { sale_date: date, total_sales: 0, total_profit: 0, count: 0 };
    }
    grouped[date].total_sales += parseFloat(s.amount || 0);
    grouped[date].total_profit += parseFloat(s.profit || 0);
    grouped[date].count++;
  });
  
  return Object.values(grouped)
    .sort((a, b) => b.sale_date.localeCompare(a.sale_date))
    .slice(0, limit);
}

function getMonthlySummary(limit = 24) {
  const filteredSales = getFilteredSales();
  const grouped = {};
  
  filteredSales.forEach(s => {
    const month = s.sale_date.substring(0, 7);
    if (!grouped[month]) {
      grouped[month] = { month, total_sales: 0, total_profit: 0, count: 0 };
    }
    grouped[month].total_sales += parseFloat(s.amount || 0);
    grouped[month].total_profit += parseFloat(s.profit || 0);
    grouped[month].count++;
  });
  
  return Object.values(grouped)
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, limit);
}

function renderLatestSales() {
  const tbody = getEl('latestSalesBody');
  if (!tbody) return;
  
  tbody.innerHTML = '';
  
  const latest = [...sales]
    .sort((a, b) => b.id - a.id)
    .slice(0, 50);
  
  latest.forEach(s => {
    const productImage = getProductImage(s.item);
    const imgHtml = productImage 
      ? `<img src="${productImage}" class="item-icon" alt="${s.item}">` 
      : '<div class="item-icon-placeholder">🛍️</div>';
    
    const row = `
      <tr>
        <td>${s.id}</td>
        <td>${formatDate(s.sale_date)}</td>
        <td>
          <div class="d-flex align-items-center gap-2">
            ${imgHtml}
            <span>${s.item}</span>
          </div>
        </td>
        <td class="text-end">${formatNumber(s.amount)}</td>
        <td class="text-end text-muted">${formatNumber(s.profit)}</td>
        <td class="text-center">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editSale(${s.id})">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteSale(${s.id}, '${s.item}')">ลบ</button>
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

function renderDailySummary() {
  const list = getEl('dailySummaryList');
  if (!list) return;
  
  list.innerHTML = '';
  
  const daily = getDailySummary(30);
  
  daily.forEach(d => {
    const ts = parseFloat(d.total_sales || 0);
    const tp = parseFloat(d.total_profit || 0);
    const cost = ts - tp;
    
    const daySales = sales.filter(s => s.sale_date === d.sale_date);
    const uniqueProducts = [...new Set(daySales.map(s => s.item))];
    const productImages = uniqueProducts
      .map(productName => {
        const img = getProductImage(productName);
        return img ? `<img src="${img}" class="item-icon-small" alt="${productName}" title="${productName}">` : '';
      })
      .filter(img => img)
      .slice(0, 5)
      .join('');
    
    const item = `
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <div class="me-auto">
          <a href="#" onclick="viewDayDetail('${d.sale_date}'); return false;" class="text-decoration-none fw-semibold text-dark">${formatDate(d.sale_date)}</a>
          <div class="small text-muted">${d.sale_date}</div>
          ${productImages ? `<div class="mt-1 d-flex gap-1">${productImages}</div>` : ''}
        </div>
        <div class="text-end">
          <div>รวม ${formatNumber(ts)}</div>
          <div class="small text-muted">กำไร ${formatNumber(tp)}</div>
          <div class="small text-muted">เฉพาะทุน ${formatNumber(cost)}</div>
        </div>
      </li>
    `;
    list.innerHTML += item;
  });
}

function renderMonthlySummary() {
  const list = getEl('monthlySummaryList');
  if (!list) return;
  
  list.innerHTML = '';
  
  const monthly = getMonthlySummary(24);
  
  monthly.forEach(m => {
    const mts = parseFloat(m.total_sales || 0);
    const mtp = parseFloat(m.total_profit || 0);
    const mcost = mts - mtp;
    
    const item = `
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <div class="me-auto">
          <a href="#" onclick="viewMonthDetail('${m.month}'); return false;" class="text-decoration-none fw-semibold text-dark">${formatMonth(m.month)}</a>
          <div class="small text-muted">${m.month}</div>
        </div>
        <div class="text-end">
          <div>รวม ${formatNumber(mts)}</div>
          <div class="small text-muted">กำไร ${formatNumber(mtp)}</div>
          <div class="small text-muted">เฉพาะทุน ${formatNumber(mcost)}</div>
        </div>
      </li>
    `;
    list.innerHTML += item;
  });
}

function renderAll() {
  renderCategoryOptions();
  renderProductOptions();
  renderLatestSales();
  renderDailySummary();
  renderMonthlySummary();
}

function addCategory(name, image) {
  const maxId = categories.length > 0 ? Math.max(...categories.map(c => c.id)) : 0;
  const newCategory = { id: maxId + 1, name, image: image || '' };
  categories.push(newCategory);
  try {
    saveCategories();
    renderCategories();
    renderCategoryOptions();
    showAlert('categoryAlert', 'เพิ่มหมวดหมู่สำเร็จ', 'success');
  } catch (e) {
    categories.pop();
    renderCategories();
  }
}

let editingCategoryImage = null;

function editCategory(id) {
  const cat = categories.find(c => c.id === id);
  if (!cat) return;
  
  setValue('editCategoryId', cat.id);
  setValue('categoryName', cat.name);
  
  editingCategoryImage = cat.image || null;
  
  const preview = getEl('categoryImagePreview');
  if (cat.image && preview) {
    const img = preview.querySelector('img');
    if (img) img.src = cat.image;
    preview.style.display = 'block';
  }
  
  setText('categoryFormLabel', 'แก้ไขหมวดหมู่');
  setText('categorySubmitBtn', 'บันทึกการแก้ไข');
  setDisplay('categoryCancelBtn', 'block');
  
  getEl('categoryName').scrollIntoView({ behavior: 'smooth' });
}

function cancelEditCategory() {
  const form = getEl('addCategoryForm');
  if (form) form.reset();
  
  setValue('editCategoryId', '');
  editingCategoryImage = null;
  setText('categoryFormLabel', 'ชื่อหมวดหมู่ใหม่');
  setText('categorySubmitBtn', 'เพิ่ม');
  setDisplay('categoryCancelBtn', 'none');
  
  const preview = getEl('categoryImagePreview');
  if (preview) preview.style.display = 'none';
}

function removeCategoryImage() {
  editingCategoryImage = null;
  const preview = getEl('categoryImagePreview');
  if (preview) preview.style.display = 'none';
  
  const imageInput = getEl('categoryImage');
  if (imageInput) imageInput.value = '';
}

function updateCategory(id, name, image) {
  const index = categories.findIndex(c => c.id === id);
  if (index !== -1) {
    const oldCategory = { ...categories[index] };
    categories[index] = { id, name, image: image || '' };
    try {
      saveCategories();
      renderCategories();
      renderCategoryOptions();
      showAlert('categoryAlert', 'แก้ไขหมวดหมู่สำเร็จ', 'success');
    } catch (e) {
      categories[index] = oldCategory;
      renderCategories();
    }
  }
}

function deleteCategory(id) {
  showConfirm('คุณแน่ใจที่จะลบหมวดหมู่นี้หรือไม่?', function() {
    categories = categories.filter(c => c.id !== id);
    
    sales.forEach(s => {
      if (s.category_id == id) {
        s.category_id = '';
      }
    });
    
    saveCategories();
    saveSales();
    renderCategories();
    renderCategoryOptions();
    showAlert('categoryAlert', 'ลบหมวดหมู่สำเร็จ', 'success');
  });
}

function addProduct(name, image) {
  const maxId = products.length > 0 ? Math.max(...products.map(p => p.id)) : 0;
  const newProduct = { id: maxId + 1, name, image: image || '' };
  products.push(newProduct);
  try {
    saveProducts();
    renderProducts();
    renderProductOptions();
    showAlert('productAlert', 'เพิ่มสินค้าสำเร็จ', 'success');
  } catch (e) {
    products.pop();
    renderProducts();
  }
}

function readImageFile(file, callback) {
  if (!file) {
    callback(null);
    return;
  }
  
  const maxWidth = 400;
  const maxHeight = 400;
  const quality = 0.7;
  
  const img = new Image();
  const reader = new FileReader();
  
  reader.onload = function(e) {
    img.src = e.target.result;
  };
  
  img.onload = function() {
    let width = img.width;
    let height = img.height;
    
    if (width > maxWidth || height > maxHeight) {
      if (width > height) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      } else {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    
    const compressedData = canvas.toDataURL('image/jpeg', quality);
    callback(compressedData);
  };
  
  img.onerror = function() {
    callback(null);
  };
  
  reader.readAsDataURL(file);
}

let editingProductImage = null;

function editProduct(id) {
  const prod = products.find(p => p.id === id);
  if (!prod) return;
  
  setValue('editProductId', prod.id);
  setValue('productName', prod.name);
  
  editingProductImage = prod.image || null;
  
  const preview = getEl('productImagePreview');
  if (prod.image && preview) {
    const img = preview.querySelector('img');
    if (img) img.src = prod.image;
    preview.style.display = 'block';
  }
  
  setText('productFormLabel', 'แก้ไขสินค้า');
  setText('productSubmitBtn', 'บันทึกการแก้ไข');
  setDisplay('productCancelBtn', 'block');
  
  getEl('productName').scrollIntoView({ behavior: 'smooth' });
}

function cancelEditProduct() {
  const form = getEl('addProductForm');
  if (form) form.reset();
  
  setValue('editProductId', '');
  editingProductImage = null;
  setText('productFormLabel', 'ชื่อสินค้าใหม่');
  setText('productSubmitBtn', 'เพิ่ม');
  setDisplay('productCancelBtn', 'none');
  
  const preview = getEl('productImagePreview');
  if (preview) preview.style.display = 'none';
}

function removeProductImage() {
  editingProductImage = null;
  const preview = getEl('productImagePreview');
  if (preview) preview.style.display = 'none';
  
  const imageInput = getEl('productImage');
  if (imageInput) imageInput.value = '';
}

function updateProduct(id, name, image) {
  const index = products.findIndex(p => p.id === id);
  if (index !== -1) {
    const oldProduct = { ...products[index] };
    products[index] = { id, name, image: image || '' };
    try {
      saveProducts();
      renderProducts();
      renderProductOptions();
      showAlert('productAlert', 'แก้ไขสินค้าสำเร็จ', 'success');
    } catch (e) {
      products[index] = oldProduct;
      renderProducts();
    }
  }
}

function deleteProduct(id) {
  showConfirm('คุณแน่ใจที่จะลบสินค้านี้หรือไม่?', function() {
    products = products.filter(p => p.id !== id);
    saveProducts();
    renderProducts();
    renderProductOptions();
    showAlert('productAlert', 'ลบสินค้าสำเร็จ', 'success');
  });
}

function addSale(saleData) {
  const maxId = sales.length > 0 ? Math.max(...sales.map(s => s.id)) : 0;
  sales.push({
    id: maxId + 1,
    ...saleData
  });
  saveSales();
  renderAll();
  showAlert('formAlert', 'บันทึกการขายสำเร็จ', 'success');
}

function saveAndSendToAccount(accountType) {
  const saleData = {
    sale_date: getValue('saleDate'),
    category_id: getValue('categoryId'),
    item: getValue('saleItem'),
    amount: parseFloat(getValue('saleAmount')),
    profit: parseFloat(getValue('saleProfit'))
  };
  
  if (!saleData.sale_date || !saleData.item || isNaN(saleData.amount) || isNaN(saleData.profit)) {
    showAlert('formAlert', 'กรุณากรอกข้อมูลให้ครบถ้วน', 'danger');
    return;
  }
  
  addSale(saleData);
  
  const form = getEl('saleForm');
  if (form) form.reset();
  const today = new Date().toISOString().split('T')[0];
  setValue('saleDate', today);
  
  showFloatingNotification(`✓ บันทึกและส่งไปบัญชี${accountType === 'water' ? 'น้ำ' : 'กุ้ง'}สำเร็จ`, 'success');
  
  setTimeout(() => {
    if (accountType === 'water') {
      showPage('waterAccount');
    } else if (accountType === 'shrimp') {
      showPage('shrimpAccount');
    }
  }, 500);
}

function updateSale(id, saleData) {
  const index = sales.findIndex(s => s.id === id);
  if (index !== -1) {
    sales[index] = { id, ...saleData };
    saveSales();
    renderAll();
    showAlert('formAlert', 'แก้ไขการขายสำเร็จ', 'success');
  }
}

function deleteSale(id, item) {
  showConfirm(`คุณแน่ใจที่จะลบ: "${item}" ?`, function() {
    sales = sales.filter(s => s.id !== id);
    saveSales();
    renderAll();
    showAlert('formAlert', 'ลบการขายสำเร็จ', 'success');
  });
}

function editSale(id) {
  const sale = sales.find(s => s.id === id);
  if (!sale) return;
  
  setValue('editSaleId', sale.id);
  setValue('saleDate', sale.sale_date);
  setValue('categoryId', sale.category_id || '');
  setValue('saleItem', sale.item);
  setValue('saleAmount', sale.amount);
  setValue('saleProfit', sale.profit);
  
  setText('formTitle', 'แก้ไขบันทึกการขาย');
  setText('submitBtn', 'บันทึกการแก้ไข');
  setDisplay('cancelBtn', 'inline-block');
  
  const saleItemEl = getEl('saleItem');
  if (saleItemEl) saleItemEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function cancelEdit() {
  const form = getEl('saleForm');
  if (form) form.reset();
  
  setValue('editSaleId', '');
  setText('formTitle', 'เพิ่มบันทึกการขาย');
  setText('submitBtn', 'บันทึก');
  setDisplay('cancelBtn', 'none');
  
  const today = new Date().toISOString().split('T')[0];
  setValue('saleDate', today);
}

function viewDayDetail(date) {
  const filteredSales = getFilteredSales();
  const daySales = filteredSales.filter(s => s.sale_date === date);
  
  if (daySales.length === 0) {
    showAlert('formAlert', 'ไม่มีข้อมูลสำหรับวันนี้', 'warning');
    return;
  }
  
  let sumSales = 0;
  let sumProfit = 0;
  daySales.forEach(s => {
    sumSales += parseFloat(s.amount || 0);
    sumProfit += parseFloat(s.profit || 0);
  });
  const sumCost = sumSales - sumProfit;
  
  setText('detailTitle', `รายละเอียดวันที่ ${formatDate(date)}`);
  setHTML('detailSummary', `
    <strong>รวม ${formatNumber(sumSales)}</strong>
    <div class="small text-muted">กำไร ${formatNumber(sumProfit)} &nbsp; เฉพาะทุน ${formatNumber(sumCost)}</div>
  `);
  
  const tbody = getEl('detailTableBody');
  if (tbody) {
    tbody.innerHTML = '';
    daySales.forEach(s => {
      const productImage = getProductImage(s.item);
      const imgHtml = productImage 
        ? `<img src="${productImage}" class="item-icon" alt="${s.item}">` 
        : '<div class="item-icon-placeholder">🛍️</div>';
      
      tbody.innerHTML += `
        <tr>
          <td>${s.id}</td>
          <td>${formatDate(s.sale_date)}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              ${imgHtml}
              <span>${s.item}</span>
            </div>
          </td>
          <td class="text-end">${formatNumber(s.amount)}</td>
          <td class="text-end">${formatNumber(s.profit)}</td>
        </tr>
      `;
    });
  }
  
  setDisplay('detailCard', 'block');
  const detailCard = getEl('detailCard');
  if (detailCard) detailCard.scrollIntoView({ behavior: 'smooth' });
}

function viewMonthDetail(month) {
  const filteredSales = getFilteredSales();
  const monthSales = filteredSales.filter(s => s.sale_date.startsWith(month));
  
  if (monthSales.length === 0) {
    showAlert('formAlert', 'ไม่มีข้อมูลสำหรับเดือนนี้', 'warning');
    return;
  }
  
  let sumSales = 0;
  let sumProfit = 0;
  monthSales.forEach(s => {
    sumSales += parseFloat(s.amount || 0);
    sumProfit += parseFloat(s.profit || 0);
  });
  const sumCost = sumSales - sumProfit;
  
  setText('detailTitle', `รายละเอียดเดือน ${formatMonth(month)}`);
  setHTML('detailSummary', `
    <strong>รวม ${formatNumber(sumSales)}</strong>
    <div class="small text-muted">กำไร ${formatNumber(sumProfit)} &nbsp; เฉพาะทุน ${formatNumber(sumCost)}</div>
  `);
  
  const tbody = getEl('detailTableBody');
  if (tbody) {
    tbody.innerHTML = '';
    monthSales.forEach(s => {
      const productImage = getProductImage(s.item);
      const imgHtml = productImage 
        ? `<img src="${productImage}" class="item-icon" alt="${s.item}">` 
        : '<div class="item-icon-placeholder">🛍️</div>';
      
      tbody.innerHTML += `
        <tr>
          <td>${s.id}</td>
          <td>${formatDate(s.sale_date)}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              ${imgHtml}
              <span>${s.item}</span>
            </div>
          </td>
          <td class="text-end">${formatNumber(s.amount)}</td>
          <td class="text-end">${formatNumber(s.profit)}</td>
        </tr>
      `;
    });
  }
  
  setDisplay('detailCard', 'block');
  const detailCard = getEl('detailCard');
  if (detailCard) detailCard.scrollIntoView({ behavior: 'smooth' });
}

function closeDetail() {
  setDisplay('detailCard', 'none');
}

function showGrandTotal() {
  const filteredSales = getFilteredSales();
  
  let gtSales = 0;
  let gtProfit = 0;
  filteredSales.forEach(s => {
    gtSales += parseFloat(s.amount || 0);
    gtProfit += parseFloat(s.profit || 0);
  });
  const gtCost = gtSales - gtProfit;
  
  setText('gtSales', formatNumber(gtSales));
  setText('gtProfit', formatNumber(gtProfit));
  setText('gtCost', formatNumber(gtCost));
  setText('gtRecords', filteredSales.length);
  
  const daily = getDailySummary(1000);
  const tbody = getEl('allDailySummaryBody');
  if (tbody) {
    tbody.innerHTML = '';
    
    daily.forEach(d => {
      const ts = parseFloat(d.total_sales || 0);
      const tp = parseFloat(d.total_profit || 0);
      const tc = ts - tp;
      
      tbody.innerHTML += `
        <tr>
          <td>${formatDate(d.sale_date)}<br><small class="text-muted">${d.sale_date}</small></td>
          <td class="text-end">${formatNumber(ts)}</td>
          <td class="text-end text-success">${formatNumber(tp)}</td>
          <td class="text-end text-warning">${formatNumber(tc)}</td>
        </tr>
      `;
    });
  }
  
  setDisplay('grandTotalCard', 'block');
  const grandTotalCard = getEl('grandTotalCard');
  if (grandTotalCard) grandTotalCard.scrollIntoView({ behavior: 'smooth' });
}

function closeGrandTotal() {
  setDisplay('grandTotalCard', 'none');
}

function filterByCategory() {
  const categoryId = getValue('filterCategory');
  currentFilter.categoryId = categoryId;
  renderAll();
}

let calculatorData = {
  cost: 0,
  profit: 0,
  price: 0
};

function loadCalcSettings() {
  const packSize = localStorage.getItem('calcPackSize') || '23';
  const profitMultiplier = localStorage.getItem('calcProfitMultiplier') || '3';
  setValue('calcPackSize', packSize);
  setValue('calcProfitMultiplier', profitMultiplier);
}

function saveCalcSettings() {
  const packSize = getValue('calcPackSize');
  const profitMultiplier = getValue('calcProfitMultiplier');
  localStorage.setItem('calcPackSize', packSize);
  localStorage.setItem('calcProfitMultiplier', profitMultiplier);
  showFloatingNotification('✓ บันทึกค่าตั้งต้นแล้ว', 'success');
}

function toggleCalcSettings() {
  const settings = getEl('calcSettings');
  if (settings) {
    const isHidden = settings.style.display === 'none';
    settings.style.display = isHidden ? 'block' : 'none';
  }
}

function roundToNice(num) {
  if (num >= 250) {
    return Math.ceil(num / 100) * 100;
  } else {
    return Math.ceil(num / 10) * 10;
  }
}

function calculateProfit() {
  const amount = parseFloat(getValue('calcAmount') || 0);
  const packSize = parseFloat(getValue('calcPackSize') || 23);
  const profitMultiplier = parseFloat(getValue('calcProfitMultiplier') || 3);
  
  if (amount <= 0 || packSize <= 0) {
    showFloatingNotification('กรุณาใส่จำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }
  
  const perUnit = Math.floor(amount / packSize);
  const rawProfit = perUnit * profitMultiplier;
  const roundedProfit = roundToNice(rawProfit);
  const cost = amount - roundedProfit;
  
  calculatorData.cost = Math.round(cost);
  calculatorData.profit = roundedProfit;
  calculatorData.price = amount;
  
  getEl('resultCost').textContent = calculatorData.cost.toLocaleString();
  getEl('resultProfit').textContent = calculatorData.profit.toLocaleString();
  getEl('resultPrice').textContent = calculatorData.price.toLocaleString();
  
  setDisplay('calcResult', 'block');
  
  const resultEl = getEl('calcResult');
  if (resultEl) resultEl.scrollIntoView({ behavior: 'smooth' });
}

function sendToSaleForm() {
  setValue('saleAmount', calculatorData.price);
  setValue('saleProfit', calculatorData.profit);
  showPage('home');
  showFloatingNotification('✓ ข้อมูลถูกส่งไปยังฟอร์มบันทึกแล้ว', 'success');
  
  const amountInput = getEl('saleAmount');
  if (amountInput) {
    setTimeout(() => {
      amountInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      amountInput.focus();
    }, 300);
  }
}

function sendToWaterAccount() {
  showFloatingNotification('✓ ข้อมูลน้ำถูกส่งไปบัญชีน้ำแล้ว', 'success');
  
  setTimeout(() => {
    showPage('waterAccount');
    
    setTimeout(() => {
      addMoneyToAccount('water');
      
      setTimeout(() => {
        setValue('transactionAmount', calculatorData.price);
        setValue('transactionProfit', calculatorData.profit);
        setValue('transactionDescription', 'ฝากเงินน้ำ (จากการคำนวณ)');
        
        const profitContainer = getEl('profitFieldContainer');
        if (profitContainer) {
          profitContainer.style.display = 'block';
        }
        
        const amountInput = getEl('transactionAmount');
        if (amountInput) {
          amountInput.focus();
        }
      }, 100);
    }, 300);
  }, 300);
}

let shrimpCalculatorData = {
  cost: 0,
  profit: 0,
  price: 0,
  kg: 0
};

function loadShrimpSettings() {
  const costPerKg = localStorage.getItem('shrimpCostPerKg') || '250';
  const pricePerKg = localStorage.getItem('shrimpPricePerKg') || '380';
  setValue('shrimpCostPerKg', costPerKg);
  setValue('shrimpPricePerKg', pricePerKg);
}

function saveShrimpSettings() {
  const costPerKg = getValue('shrimpCostPerKg');
  const pricePerKg = getValue('shrimpPricePerKg');
  localStorage.setItem('shrimpCostPerKg', costPerKg);
  localStorage.setItem('shrimpPricePerKg', pricePerKg);
  showFloatingNotification('✓ บันทึกค่าตั้งต้นกุ้งแล้ว', 'success');
}

function toggleShrimpSettings() {
  const settings = getEl('shrimpSettings');
  if (settings) {
    const isHidden = settings.style.display === 'none';
    settings.style.display = isHidden ? 'block' : 'none';
  }
}

function calculateShrimpProfit() {
  const kg = parseFloat(getValue('shrimpKg') || 0);
  const costPerKg = parseFloat(getValue('shrimpCostPerKg') || 250);
  const pricePerKg = parseFloat(getValue('shrimpPricePerKg') || 380);
  
  if (kg <= 0) {
    showFloatingNotification('กรุณาใส่จำนวนกิโลกรัมที่ถูกต้อง', 'warning');
    return;
  }
  
  const totalPrice = kg * pricePerKg;
  const totalCost = kg * costPerKg;
  const profit = totalPrice - totalCost;
  
  shrimpCalculatorData.cost = Math.round(totalCost);
  shrimpCalculatorData.profit = Math.round(profit);
  shrimpCalculatorData.price = Math.round(totalPrice);
  
  getEl('shrimpResultCost').textContent = shrimpCalculatorData.cost.toLocaleString();
  getEl('shrimpResultProfit').textContent = shrimpCalculatorData.profit.toLocaleString();
  getEl('shrimpResultPrice').textContent = shrimpCalculatorData.price.toLocaleString();
  
  setDisplay('shrimpResult', 'block');
  
  const resultEl = getEl('shrimpResult');
  if (resultEl) resultEl.scrollIntoView({ behavior: 'smooth' });
}

function sendShrimpToSaleForm() {
  setValue('saleAmount', shrimpCalculatorData.price);
  setValue('saleProfit', shrimpCalculatorData.profit);
  showPage('home');
  showFloatingNotification('✓ ข้อมูลกุ้งถูกส่งไปยังฟอร์มบันทึกแล้ว', 'success');
  
  const amountInput = getEl('saleAmount');
  if (amountInput) {
    setTimeout(() => {
      amountInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      amountInput.focus();
    }, 300);
  }
}

function sendToShrimpAccount() {
  const kg = parseFloat(getValue('shrimpKg') || 0);
  shrimpCalculatorData.kg = kg;
  
  showFloatingNotification('✓ ข้อมูลกุ้งถูกส่งไปบัญชีกุ้งแล้ว', 'success');
  
  setTimeout(() => {
    showPage('shrimpAccount');
    
    setTimeout(() => {
      addMoneyToAccount('shrimp');
      
      setTimeout(() => {
        setValue('transactionAmount', shrimpCalculatorData.price);
        setValue('transactionProfit', shrimpCalculatorData.profit);
        setValue('transactionDescription', `ฝากเงินกุ้ง ${formatKg(kg)} kg (จากการคำนวณ)`);
        
        if (getEl('transactionKg')) {
          setValue('transactionKg', kg);
        }
        
        const profitContainer = getEl('profitFieldContainer');
        if (profitContainer) {
          profitContainer.style.display = 'block';
        }
        
        const amountInput = getEl('transactionAmount');
        if (amountInput) {
          amountInput.focus();
        }
      }, 100);
    }, 300);
  }, 300);
}

function addShrimpStock() {
  currentEditAccountType = 'shrimp';
  const accountName = 'บัญชีกุ้ง 🦐';
  
  tempInvestors = [];
  
  setText('accountEditTitle', `เติมสต็อค${accountName}`);
  
  const modal = getEl('accountEditModal');
  if (modal) {
    modal.classList.add('show');
    
    const container = getEl('addStockFormContainer');
    if (container) {
      const costPerKg = parseFloat(localStorage.getItem('shrimpCostPerKg')) || 250;
      const pricePerKg = parseFloat(localStorage.getItem('shrimpPricePerKg')) || 380;
      
      setValue('stockKg', '');
      setValue('stockCostPerKg', costPerKg);
      setValue('stockPricePerKg', pricePerKg);
      
      const oursRadio = getEl('capitalSourceOurs');
      if (oursRadio) oursRadio.checked = true;
      
      const investorsContainer = getEl('capitalInvestorsContainer');
      if (investorsContainer) investorsContainer.style.display = 'none';
      
      container.style.display = 'block';
      
      updateInvestorsList();
      updateTotalCapital();
      
      setTimeout(() => {
        const kgInput = getEl('stockKg');
        if (kgInput) kgInput.focus();
      }, 300);
    }
    
    const transContainer = getEl('addTransactionFormContainer');
    if (transContainer) {
      transContainer.style.display = 'none';
    }
    
    const stockListContainer = getEl('stockItemsListContainer');
    if (stockListContainer) {
      stockListContainer.style.display = 'block';
    }
    
    renderStockItemsTable();
    renderAccountEditTable();
  }
}

function toggleCapitalSourceForm() {
  const mixedRadio = getEl('capitalSourceMixed');
  const container = getEl('capitalInvestorsContainer');
  
  if (mixedRadio && mixedRadio.checked && container) {
    container.style.display = 'block';
  } else if (container) {
    container.style.display = 'none';
  }
}

function addInvestorToList() {
  const nameInput = getEl('newInvestorName');
  const amountInput = getEl('newInvestorAmount');
  
  const name = nameInput ? nameInput.value.trim() : '';
  const amount = amountInput ? parseFloat(amountInput.value) : 0;
  
  if (!name) {
    showFloatingNotification('กรุณาระบุชื่อผู้ลงทุน', 'warning');
    return;
  }
  
  if (isNaN(amount) || amount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }
  
  if (name.toLowerCase() === 'เรา') {
    showFloatingNotification('ไม่ต้องระบุ "เรา" ระบบจะใส่ให้อัตโนมัติ', 'warning');
    return;
  }
  
  tempInvestors.push({ name, amount, collected: 0 });
  
  if (nameInput) nameInput.value = '';
  if (amountInput) amountInput.value = '';
  
  updateInvestorsList();
  updateTotalCapital();
  
  if (nameInput) nameInput.focus();
}

function removeInvestorFromList(index) {
  tempInvestors.splice(index, 1);
  updateInvestorsList();
  updateTotalCapital();
}

function updateInvestorsList() {
  const listEl = getEl('investorsList');
  if (!listEl) return;
  
  if (tempInvestors.length === 0) {
    listEl.innerHTML = '';
    return;
  }
  
  let html = '<div class="list-group list-group-flush">';
  tempInvestors.forEach((inv, index) => {
    html += `
      <div class="list-group-item d-flex justify-content-between align-items-center p-2">
        <div>
          <strong>${inv.name}</strong>
          <span class="ms-2 text-danger">${formatNumber(inv.amount)} บาท</span>
        </div>
        <button class="btn btn-sm btn-outline-danger" onclick="removeInvestorFromList(${index})">✕</button>
      </div>
    `;
  });
  html += '</div>';
  
  listEl.innerHTML = html;
}

function updateTotalCapital() {
  const kg = parseFloat(getValue('stockKg')) || 0;
  const costPerKg = parseFloat(getValue('stockCostPerKg')) || 0;
  const totalCapital = kg * costPerKg;
  
  const totalCapitalEl = getEl('stockTotalCapital');
  if (totalCapitalEl) {
    totalCapitalEl.textContent = formatNumber(totalCapital);
  }
  
  const summaryEl = getEl('investorSummary');
  if (!summaryEl) return;
  
  if (tempInvestors.length === 0) {
    summaryEl.innerHTML = '<div class="text-muted">กรอกรายชื่อผู้ลงทุนข้างบน (ระบบจะใส่ "เรา" อัตโนมัติ)</div>';
    return;
  }
  
  const othersTotal = tempInvestors.reduce((sum, inv) => sum + inv.amount, 0);
  const oursAmount = totalCapital - othersTotal;
  
  let html = '<div class="alert alert-info p-2 mb-0">';
  html += '<small class="fw-bold">สรุปทุน:</small><br>';
  tempInvestors.forEach(inv => {
    html += `<small>• ${inv.name}: ${formatNumber(inv.amount)} บาท</small><br>`;
  });
  html += `<small>• เรา: ${formatNumber(oursAmount)} บาท</small>`;
  html += '</div>';
  
  summaryEl.innerHTML = html;
}

function saveStockItem() {
  const kg = parseFloat(getValue('stockKg'));
  const costPerKg = parseFloat(getValue('stockCostPerKg'));
  const pricePerKg = parseFloat(getValue('stockPricePerKg'));
  
  if (isNaN(kg) || kg <= 0) {
    showFloatingNotification('กรุณาระบุจำนวน kg ที่ถูกต้อง', 'warning');
    return;
  }
  
  if (isNaN(costPerKg) || costPerKg <= 0) {
    showFloatingNotification('กรุณาระบุทุน/kg ที่ถูกต้อง', 'warning');
    return;
  }
  
  if (isNaN(pricePerKg) || pricePerKg <= 0) {
    showFloatingNotification('กรุณาระบุราคาขาย/kg ที่ถูกต้อง', 'warning');
    return;
  }
  
  const totalCapital = kg * costPerKg;
  
  const mixedRadio = getEl('capitalSourceMixed');
  const isMixed = mixedRadio && mixedRadio.checked;
  
  let investors = [];
  
  if (isMixed) {
    if (tempInvestors.length === 0) {
      showFloatingNotification('กรุณาเพิ่มรายชื่อนักลงทุนอย่างน้อย 1 คน', 'warning');
      return;
    }
    
    const othersTotal = tempInvestors.reduce((sum, inv) => sum + inv.amount, 0);
    const oursAmount = totalCapital - othersTotal;
    
    if (oursAmount < 0) {
      showFloatingNotification('ทุนรวมของคนอื่นเกินกว่าทุนทั้งหมด กรุณาแก้ไข', 'danger');
      return;
    }
    
    investors = [...tempInvestors];
    investors.push({ name: 'เรา', amount: oursAmount, collected: 0 });
  } else {
    investors = [{ name: 'เรา', amount: totalCapital, collected: 0 }];
  }
  
  const account = accounts.shrimp;
  const maxId = account.stockItems.length > 0 ? Math.max(...account.stockItems.map(s => s.id)) : 0;
  const today = new Date().toISOString().split('T')[0];
  
  const newStock = {
    id: maxId + 1,
    date: today,
    kg: kg,
    costPerKg: costPerKg,
    pricePerKg: pricePerKg,
    remainingKg: kg,
    investors: investors
  };
  
  account.stockItems.push(newStock);
  account.stockKg += kg;
  
  const totalPrice = kg * pricePerKg;
  const totalProfit = totalPrice - totalCapital;
  
  account.totalStockGoal += totalPrice;
  
  localStorage.setItem('shrimpCostPerKg', costPerKg.toString());
  localStorage.setItem('shrimpPricePerKg', pricePerKg.toString());
  
  saveAccounts();
  
  showFloatingNotification(`✓ เติมสต็อค ${formatKg(kg)} kg สำเร็จ\nรวม ${formatNumber(totalPrice)} บาท | กำไร ${formatNumber(totalProfit)} บาท`, 'success');
  
  setValue('stockKg', '');
  tempInvestors = [];
  renderStockItemsTable();
  renderAccountPage('shrimp');
}

function renderStockItemsTable() {
  const tbody = getEl('stockItemsTableBody');
  if (!tbody) return;
  
  const account = accounts.shrimp;
  
  if (!account.stockItems || account.stockItems.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">ยังไม่มีรายการสต็อค</td></tr>';
    return;
  }
  
  const sorted = [...account.stockItems].sort((a, b) => b.id - a.id);
  let html = '';
  
  sorted.forEach(stock => {
    const totalCost = stock.kg * stock.costPerKg;
    const totalPrice = stock.kg * stock.pricePerKg;
    const profit = totalPrice - totalCost;
    
    const remainingDisplay = stock.remainingKg === stock.kg 
      ? `${formatKg(stock.kg)} kg (เต็ม)` 
      : `คงเหลือ ${formatKg(stock.remainingKg)} จาก ${formatKg(stock.kg)} kg`;
    
    const remainingClass = stock.remainingKg === stock.kg ? 'text-success' : 'text-warning';
    
    html += `
      <tr>
        <td>${formatDate(stock.date)}</td>
        <td class="text-end">${formatKg(stock.kg)}</td>
        <td class="text-end">${formatNumber(stock.costPerKg)}</td>
        <td class="text-end">${formatNumber(stock.pricePerKg)}</td>
        <td class="text-end text-danger">${formatNumber(totalCost)}</td>
        <td class="text-end text-success">${formatNumber(profit)}</td>
        <td class="text-end ${remainingClass}">${remainingDisplay}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editStockItem(${stock.id})">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteStockItem(${stock.id})">ลบ</button>
        </td>
      </tr>
    `;
  });
  
  tbody.innerHTML = html;
}

function editStockItem(id) {
  const account = accounts.shrimp;
  const stock = account.stockItems.find(s => s.id === id);
  
  if (!stock) {
    showFloatingNotification('ไม่พบรายการสต็อค', 'danger');
    return;
  }
  
  const oldTotalPrice = stock.kg * stock.pricePerKg;
  
  const newCost = prompt(`แก้ไขทุน/kg\n\nทุนปัจจุบัน: ${stock.costPerKg} บาท/kg\n\nระบุทุน/kg ใหม่:`, stock.costPerKg);
  if (!newCost) return;
  
  const cost = parseFloat(newCost);
  if (isNaN(cost) || cost <= 0) {
    showFloatingNotification('กรุณาระบุทุนที่ถูกต้อง', 'danger');
    return;
  }
  
  const newPrice = prompt(`แก้ไขราคาขาย/kg\n\nราคาขายปัจจุบัน: ${stock.pricePerKg} บาท/kg\n\nระบุราคาขาย/kg ใหม่:`, stock.pricePerKg);
  if (!newPrice) return;
  
  const price = parseFloat(newPrice);
  if (isNaN(price) || price <= 0) {
    showFloatingNotification('กรุณาระบุราคาขายที่ถูกต้อง', 'danger');
    return;
  }
  
  stock.costPerKg = cost;
  stock.pricePerKg = price;
  
  const newTotalPrice = stock.kg * stock.pricePerKg;
  account.totalStockGoal = account.totalStockGoal - oldTotalPrice + newTotalPrice;
  
  saveAccounts();
  showFloatingNotification('✓ แก้ไขสต็อคสำเร็จ', 'success');
  renderStockItemsTable();
  renderAccountPage('shrimp');
}

function deleteStockItem(id) {
  const account = accounts.shrimp;
  const stock = account.stockItems.find(s => s.id === id);
  
  if (!stock) {
    showFloatingNotification('ไม่พบรายการสต็อค', 'danger');
    return;
  }
  
  if (stock.remainingKg < stock.kg) {
    showFloatingNotification('ไม่สามารถลบสต็อคที่ถูกใช้ไปบางส่วนแล้ว', 'warning');
    return;
  }
  
  showConfirm(`คุณแน่ใจที่จะลบสต็อค ${formatKg(stock.kg)} kg หรือไม่?`, function() {
    account.stockKg -= stock.remainingKg;
    account.stockItems = account.stockItems.filter(s => s.id !== id);
    
    const totalPrice = stock.kg * stock.pricePerKg;
    account.totalStockGoal -= totalPrice;
    
    saveAccounts();
    showFloatingNotification('✓ ลบสต็อคสำเร็จ', 'success');
    renderStockItemsTable();
    renderAccountPage('shrimp');
  });
}

function resetAllStock() {
  const account = accounts.shrimp;
  
  if (!account.stockItems || account.stockItems.length === 0) {
    showFloatingNotification('ไม่มีสต็อคให้ล้าง', 'warning');
    return;
  }
  
  const hasUsedStock = account.stockItems.some(stock => stock.remainingKg < stock.kg);
  
  if (hasUsedStock) {
    showConfirm('มีบางสต็อคที่ถูกใช้ไปบางส่วนแล้ว<br>คุณแน่ใจที่จะล้างสต็อค<strong>ทั้งหมด</strong>หรือไม่?<br><br><small class="text-danger">⚠️ การดำเนินการนี้จะลบสต็อคทั้งหมด (รวมสต็อคที่ถูกใช้ไปแล้ว)</small>', function() {
      account.stockItems = [];
      account.stockKg = 0;
      account.totalStockGoal = 0;
      account.salesCollected = 0;
      account.soldKg = 0;
      
      saveAccounts();
      showFloatingNotification('✓ ล้างสต็อคทั้งหมดสำเร็จ', 'success');
      renderStockItemsTable();
      renderAccountPage('shrimp');
    });
  } else {
    const totalKg = account.stockItems.reduce((sum, stock) => sum + stock.kg, 0);
    showConfirm(`คุณแน่ใจที่จะล้างสต็อคทั้งหมด ${formatKg(totalKg)} kg หรือไม่?`, function() {
      account.stockItems = [];
      account.stockKg = 0;
      account.totalStockGoal = 0;
      account.salesCollected = 0;
      account.soldKg = 0;
      
      saveAccounts();
      showFloatingNotification('✓ ล้างสต็อคทั้งหมดสำเร็จ', 'success');
      renderStockItemsTable();
      renderAccountPage('shrimp');
    });
  }
}

function resetAllAndStock() {
  if (!currentEditAccountType) {
    showFloatingNotification('ไม่พบข้อมูลบัญชี', 'danger');
    return;
  }
  
  const accountName = currentEditAccountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  const accountTypeToReset = currentEditAccountType;
  
  showConfirm(`คุณแน่ใจที่จะรีเซ็ตข้อมูลทั้งหมดและสต็อคใน${accountName}หรือไม่?<br><br><strong class="text-danger">⚠️ การดำเนินการนี้จะลบ:</strong><br>- ข้อมูลบัญชีทั้งหมด<br>- สต็อคทั้งหมด (กุ้ง)<br><br>และไม่สามารถกู้คืนได้`, function() {
    if (!accounts[accountTypeToReset]) {
      accounts[accountTypeToReset] = { balance: 0, capital: 0, profit: 0, transactions: [], version: 2 };
    }
    
    accounts[accountTypeToReset].balance = 0;
    accounts[accountTypeToReset].capital = 0;
    accounts[accountTypeToReset].profit = 0;
    accounts[accountTypeToReset].transactions = [];
    accounts[accountTypeToReset].version = 2;
    
    if (accountTypeToReset === 'shrimp') {
      accounts[accountTypeToReset].stockItems = [];
      accounts[accountTypeToReset].stockKg = 0;
    }
    
    saveAccounts();
    
    showFloatingNotification('✓ รีเซ็ตข้อมูลและสต็อคสำเร็จ ค่าทั้งหมดถูกตั้งเป็น 0', 'success');
    
    renderAccountEditTable();
    renderStockItemsTable();
    
    setTimeout(function() {
      renderAccountPage(accountTypeToReset);
    }, 100);
  });
}

function hideStockForm() {
  const container = getEl('addStockFormContainer');
  if (container) {
    container.style.display = 'none';
  }
}

function calculateFromKg() {
  const kgInput = getEl('transactionKg');
  if (!kgInput) return;
  
  const kg = parseFloat(kgInput.value) || 0;
  if (kg <= 0) {
    setValue('transactionAmount', '');
    setValue('transactionProfit', '');
    return;
  }
  
  const account = accounts.shrimp;
  if (!account || !account.stockItems || account.stockItems.length === 0) {
    showFloatingNotification('ไม่มีสต็อค กรุณาเติมสต็อคก่อน', 'warning');
    setValue('transactionKg', '0');
    return;
  }
  
  if (kg > account.stockKg) {
    showFloatingNotification(`สต็อคไม่เพียงพอ (มีสต็อคเหลือ ${formatKg(account.stockKg)} kg)`, 'danger');
    return;
  }
  
  let remainingKg = kg;
  let totalCost = 0;
  let totalPrice = 0;
  
  const sortedStocks = [...account.stockItems].sort((a, b) => a.id - b.id);
  
  for (const stock of sortedStocks) {
    if (remainingKg <= 0) break;
    
    const useFromStock = Math.min(remainingKg, stock.remainingKg);
    totalCost += useFromStock * stock.costPerKg;
    totalPrice += useFromStock * stock.pricePerKg;
    remainingKg -= useFromStock;
  }
  
  const profit = totalPrice - totalCost;
  
  setValue('transactionAmount', totalPrice.toFixed(2));
  setValue('transactionProfit', profit.toFixed(2));
}

function toggleKgMode() {
  const useKgMode = getEl('useKgMode') && getEl('useKgMode').checked;
  
  const amountContainer = getEl('singleAmountContainer');
  const profitContainer = getEl('profitFieldContainer');
  const kgContainer = getEl('kgFieldContainer');
  
  if (useKgMode) {
    if (amountContainer) amountContainer.style.display = 'none';
    if (profitContainer) profitContainer.style.display = 'none';
    if (kgContainer) kgContainer.style.display = 'block';
    
    const amountInput = getEl('transactionAmount');
    if (amountInput) amountInput.required = false;
    
    const kgInput = getEl('transactionKg');
    if (kgInput) {
      kgInput.required = true;
      kgInput.focus();
    }
  } else {
    if (amountContainer) amountContainer.style.display = 'block';
    if (profitContainer) profitContainer.style.display = 'block';
    if (kgContainer) kgContainer.style.display = 'none';
    
    const amountInput = getEl('transactionAmount');
    if (amountInput) {
      amountInput.required = true;
      amountInput.focus();
    }
    
    const kgInput = getEl('transactionKg');
    if (kgInput) kgInput.required = false;
  }
}

document.addEventListener('DOMContentLoaded', function() {
  initData();
  
  updateHomeBalances();
  
  showFinanceChart('rent');
  
  const toggle = getEl('darkToggle');
  const body = document.body;
  
  if (toggle) {
    function applyMode(mode, showNotification = false) {
      if (mode === 'dark') {
        body.classList.add('dark-mode');
        toggle.innerHTML = 'Light ✓';
        toggle.classList.remove('btn-outline-dark');
        toggle.classList.add('btn-outline-light');
        toggle.setAttribute('aria-pressed', 'true');
      } else {
        body.classList.remove('dark-mode');
        toggle.innerHTML = 'Dark ✓';
        toggle.classList.remove('btn-outline-light');
        toggle.classList.add('btn-outline-dark');
        toggle.setAttribute('aria-pressed', 'false');
      }
      
      if (showNotification) {
        const modeText = mode === 'dark' ? 'Dark Mode' : 'Light Mode';
        showFloatingNotification(`✓ ${modeText} บันทึกเป็นค่าเริ่มต้นแล้ว`, 'success');
      }
    }
    
    const saved = localStorage.getItem('theme') || 'light';
    applyMode(saved, false);
    
    toggle.addEventListener('click', function() {
      const cur = body.classList.contains('dark-mode') ? 'dark' : 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      applyMode(next, true);
    });
  }
  
  const today = new Date().toISOString().split('T')[0];
  setValue('saleDate', today);
  
  const currentMonth = today.substring(0, 7);
  setValue('viewMonth', currentMonth);
  
  const saleForm = getEl('saleForm');
  if (saleForm) {
    saleForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const saleData = {
        sale_date: getValue('saleDate'),
        category_id: getValue('categoryId'),
        item: getValue('saleItem'),
        amount: parseFloat(getValue('saleAmount')),
        profit: parseFloat(getValue('saleProfit'))
      };
      
      const editId = getValue('editSaleId');
      
      if (editId) {
        updateSale(parseInt(editId), saleData);
        cancelEdit();
      } else {
        addSale(saleData);
        this.reset();
        setValue('saleDate', today);
      }
    });
  }
  
  const categoryImageInput = getEl('categoryImage');
  if (categoryImageInput) {
    categoryImageInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      const preview = getEl('categoryImagePreview');
      if (file) {
        readImageFile(file, function(imageData) {
          if (preview) {
            const img = preview.querySelector('img');
            if (img) img.src = imageData;
            preview.style.display = 'block';
          }
        });
      } else {
        if (preview) preview.style.display = 'none';
      }
    });
  }
  
  const addCategoryForm = getEl('addCategoryForm');
  if (addCategoryForm) {
    addCategoryForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const name = getValue('categoryName').trim();
      const imageFile = getEl('categoryImage').files[0];
      const editId = getValue('editCategoryId');
      
      if (name) {
        if (editId) {
          if (imageFile) {
            readImageFile(imageFile, function(imageData) {
              updateCategory(parseInt(editId), name, imageData);
              cancelEditCategory();
            });
          } else {
            updateCategory(parseInt(editId), name, editingCategoryImage);
            cancelEditCategory();
          }
        } else {
          if (imageFile) {
            readImageFile(imageFile, function(imageData) {
              addCategory(name, imageData);
              addCategoryForm.reset();
              const preview = getEl('categoryImagePreview');
              if (preview) preview.style.display = 'none';
            });
          } else {
            addCategory(name, null);
            addCategoryForm.reset();
          }
        }
      }
    });
  }
  
  const productImageInput = getEl('productImage');
  if (productImageInput) {
    productImageInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      const preview = getEl('productImagePreview');
      if (file) {
        readImageFile(file, function(imageData) {
          if (preview) {
            const img = preview.querySelector('img');
            if (img) img.src = imageData;
            preview.style.display = 'block';
          }
        });
      } else {
        if (preview) preview.style.display = 'none';
      }
    });
  }
  
  const addProductForm = getEl('addProductForm');
  if (addProductForm) {
    addProductForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const name = getValue('productName').trim();
      const imageFile = getEl('productImage').files[0];
      const editId = getValue('editProductId');
      
      if (name) {
        if (editId) {
          if (imageFile) {
            readImageFile(imageFile, function(imageData) {
              updateProduct(parseInt(editId), name, imageData);
              cancelEditProduct();
            });
          } else {
            updateProduct(parseInt(editId), name, editingProductImage);
            cancelEditProduct();
          }
        } else {
          if (imageFile) {
            readImageFile(imageFile, function(imageData) {
              addProduct(name, imageData);
              addProductForm.reset();
              const preview = getEl('productImagePreview');
              if (preview) preview.style.display = 'none';
            });
          } else {
            addProduct(name, null);
            addProductForm.reset();
          }
        }
      }
    });
  }
  
  const viewDayForm = getEl('viewDayForm');
  if (viewDayForm) {
    viewDayForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const date = getValue('viewDate');
      if (date) {
        viewDayDetail(date);
      }
    });
  }
  
  const viewMonthForm = getEl('viewMonthForm');
  if (viewMonthForm) {
    viewMonthForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const month = getValue('viewMonth');
      if (month) {
        viewMonthDetail(month);
      }
    });
  }
  
  const calculatorForm = getEl('calculatorForm');
  if (calculatorForm) {
    calculatorForm.addEventListener('submit', function(e) {
      e.preventDefault();
      calculateProfit();
    });
  }
  
  const shrimpCalculatorForm = getEl('shrimpCalculatorForm');
  if (shrimpCalculatorForm) {
    shrimpCalculatorForm.addEventListener('submit', function(e) {
      e.preventDefault();
      calculateShrimpProfit();
    });
  }
  
  showPage('home');
});

function getAllInvestorsFromStocks() {
  const account = accounts.shrimp;
  if (!account.stockItems || account.stockItems.length === 0) {
    return [];
  }
  
  const investorsMap = new Map();
  
  account.stockItems.forEach(stock => {
    if (stock.investors && Array.isArray(stock.investors)) {
      stock.investors.forEach(inv => {
        const key = inv.name;
        if (!investorsMap.has(key)) {
          investorsMap.set(key, {
            name: inv.name,
            totalAmount: 0,
            collected: 0,
            isUs: inv.name === 'เรา'
          });
        }
        const investor = investorsMap.get(key);
        investor.totalAmount += inv.amount || 0;
        investor.collected += inv.collected || 0;
      });
    }
  });
  
  const investors = Array.from(investorsMap.values());
  
  investors.sort((a, b) => {
    if (a.isUs && !b.isUs) return 1;
    if (!a.isUs && b.isUs) return -1;
    return 0;
  });
  
  return investors;
}

function renderInvestorsProgress() {
  const container = getEl('investorsProgressContainer');
  const boxesContainer = getEl('investorsProgressBoxes');
  
  if (!container || !boxesContainer) return;
  
  const investors = getAllInvestorsFromStocks();
  
  if (investors.length === 0) {
    container.style.display = 'none';
    return;
  }
  
  container.style.display = 'block';
  
  let html = '';
  
  investors.forEach(inv => {
    const percent = inv.totalAmount > 0 ? Math.min((inv.collected / inv.totalAmount) * 100, 100) : 0;
    const remaining = Math.max(0, inv.totalAmount - inv.collected);
    const isComplete = inv.collected >= inv.totalAmount;
    
    const boxClass = inv.isUs ? 'border-primary' : 'border-warning';
    const progressClass = isComplete ? 'bg-success' : (inv.isUs ? 'bg-primary' : 'bg-warning');
    const checkmark = isComplete ? '<span class="text-success fs-4">✓</span>' : '';
    
    html += `
      <div class="col-md-6 col-lg-4">
        <div class="card ${boxClass} h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="mb-0 fw-bold">${inv.name}</h6>
              ${checkmark}
            </div>
            <div class="mb-2">
              <small class="text-muted">ทุน:</small>
              <div class="fw-bold text-danger">${formatNumber(inv.totalAmount)} บาท</div>
            </div>
            <div class="mb-2">
              <small class="text-muted">คืนแล้ว:</small>
              <div class="fw-bold text-success">${formatNumber(inv.collected)} บาท</div>
            </div>
            <div class="mb-2">
              <small class="text-muted">คงเหลือ:</small>
              <div class="fw-bold text-warning">${formatNumber(remaining)} บาท</div>
            </div>
            <div class="progress" style="height: 20px;">
              <div class="progress-bar ${progressClass} progress-bar-striped ${isComplete ? '' : 'progress-bar-animated'}" 
                   role="progressbar" 
                   style="width: ${percent}%;" 
                   aria-valuenow="${percent}" 
                   aria-valuemin="0" 
                   aria-valuemax="100">
                <small class="fw-bold">${percent.toFixed(1)}%</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  });
  
  boxesContainer.innerHTML = html;
}

function distributeReturnsToInvestors(saleAmount) {
  const account = accounts.shrimp;
  if (!account.stockItems || account.stockItems.length === 0) {
    return;
  }
  
  let remainingAmount = saleAmount;
  
  const stocksWithInvestors = account.stockItems.filter(stock => 
    stock.investors && stock.investors.length > 0
  ).sort((a, b) => a.id - b.id);
  
  for (const stock of stocksWithInvestors) {
    if (remainingAmount <= 0) break;
    
    if (!stock.investors) continue;
    
    const investorIndices = stock.investors.map((inv, idx) => ({ inv, idx }))
      .sort((a, b) => {
        if (a.inv.name === 'เรา' && b.inv.name !== 'เรา') return 1;
        if (a.inv.name !== 'เรา' && b.inv.name === 'เรา') return -1;
        return 0;
      });
    
    for (const { inv, idx } of investorIndices) {
      if (remainingAmount <= 0) break;
      
      const needToReturn = Math.max(0, inv.amount - (inv.collected || 0));
      
      if (needToReturn > 0) {
        const amountToReturn = Math.min(needToReturn, remainingAmount);
        stock.investors[idx].collected = (stock.investors[idx].collected || 0) + amountToReturn;
        remainingAmount -= amountToReturn;
      }
    }
  }
}

function renderAccountPage(accountType) {
  if (!accountType || !accounts[accountType]) return;
  
  const account = accounts[accountType];
  const prefix = accountType === 'water' ? 'water' : 'shrimp';
  
  let totalIncome = 0;
  let totalExpense = 0;
  
  if (account.transactions && Array.isArray(account.transactions)) {
    account.transactions.forEach(t => {
      if (t.type === 'deposit') {
        totalIncome += t.amount;
      } else if (t.type === 'withdraw') {
        totalExpense += t.amount;
      }
    });
  }
  
  const balanceEl = getEl(`${prefix}Balance`);
  const capitalEl = getEl(`${prefix}Capital`);
  const profitEl = getEl(`${prefix}Profit`);
  const profitStatEl = getEl(`${prefix}ProfitStat`);
  const incomeEl = getEl(`${prefix}Income`);
  const expenseEl = getEl(`${prefix}Expense`);
  const totalProfitWithdrawnEl = getEl(`${prefix}TotalProfitWithdrawn`);
  
  if (balanceEl) {
    balanceEl.textContent = formatNumber(account.balance);
    balanceEl.setAttribute('data-balance', account.balance);
  }
  if (capitalEl) {
    capitalEl.textContent = formatNumber(account.capital);
    capitalEl.setAttribute('data-capital', account.capital);
  }
  if (profitEl) {
    profitEl.textContent = formatNumber(account.profit);
    profitEl.setAttribute('data-profit', account.profit);
  }
  if (profitStatEl) {
    profitStatEl.textContent = formatNumber(account.profit);
    profitStatEl.setAttribute('data-profit', account.profit);
  }
  if (incomeEl) {
    incomeEl.textContent = formatNumber(totalIncome);
    incomeEl.setAttribute('data-income', totalIncome);
  }
  if (expenseEl) {
    expenseEl.textContent = formatNumber(totalExpense);
    expenseEl.setAttribute('data-expense', totalExpense);
  }
  
  const withdrawTransactions = account.transactions.filter(t => t.type === 'withdraw').sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalWithdraw = withdrawTransactions.reduce((sum, t) => sum + t.amount, 0);
  
  const totalProfitEver = (account.profit || 0) + (account.totalProfitWithdrawn || 0);
  const totalProfitEverEl = getEl(`${prefix}TotalProfitEver`);
  const profitWithdrawnTextEl = getEl(`${prefix}ProfitWithdrawnText`);
  
  if (totalProfitEverEl) {
    totalProfitEverEl.textContent = formatNumber(totalProfitEver);
  }
  if (profitWithdrawnTextEl) {
    const withdrawn = account.totalProfitWithdrawn || 0;
    profitWithdrawnTextEl.textContent = `${formatNumber(withdrawn)} จาก ${formatNumber(totalProfitEver)} บาท`;
  }
  
  const summaryTotalIncomeEl = getEl(`${prefix}SummaryTotalIncome`);
  const summaryTotalCapitalEl = getEl(`${prefix}SummaryTotalCapital`);
  const summaryTotalProfitEl = getEl(`${prefix}SummaryTotalProfit`);
  const summaryProfitWithdrawnEl = getEl(`${prefix}SummaryProfitWithdrawn`);
  const summaryMoneyWithdrawnEl = getEl(`${prefix}SummaryMoneyWithdrawn`);
  const summaryMustReturnEl = getEl(`${prefix}SummaryMustReturn`);
  const summaryFinalEl = getEl(`${prefix}SummaryFinal`);
  
  const totalCapitalEver = (account.capital || 0) + totalWithdraw;
  const mustReturn = totalWithdraw;
  const finalBalance = account.balance || 0;
  
  if (summaryTotalIncomeEl) {
    summaryTotalIncomeEl.textContent = `${formatNumber(totalIncome)} บาท`;
  }
  if (summaryTotalCapitalEl) {
    summaryTotalCapitalEl.textContent = `${formatNumber(totalCapitalEver)} บาท`;
  }
  if (summaryTotalProfitEl) {
    summaryTotalProfitEl.textContent = `${formatNumber(totalProfitEver)} บาท`;
  }
  if (summaryProfitWithdrawnEl) {
    summaryProfitWithdrawnEl.textContent = `${formatNumber(account.totalProfitWithdrawn || 0)} บาท`;
  }
  if (summaryMoneyWithdrawnEl) {
    summaryMoneyWithdrawnEl.textContent = `${formatNumber(totalWithdraw)} บาท`;
  }
  if (summaryMustReturnEl) {
    summaryMustReturnEl.textContent = `${formatNumber(mustReturn)} บาท`;
  }
  if (summaryFinalEl) {
    summaryFinalEl.textContent = `${formatNumber(finalBalance)} บาท`;
  }
  
  const summaryDateRangeEl = getEl(`${prefix}SummaryDateRange`);
  const summaryDateDetailEl = getEl(`${prefix}SummaryDateDetail`);
  
  if (account.transactions && account.transactions.length > 0) {
    const sortedTransactions = [...account.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    const firstDate = new Date(sortedTransactions[0].date);
    const today = new Date();
    
    const diffTime = Math.abs(today - firstDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const formatThaiDate = (date) => {
      const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      const day = date.getDate();
      const month = thaiMonths[date.getMonth()];
      return `${day} ${month}`;
    };
    
    if (summaryDateRangeEl) {
      summaryDateRangeEl.textContent = `(${diffDays} วัน)`;
    }
    if (summaryDateDetailEl) {
      summaryDateDetailEl.textContent = `จาก ${formatThaiDate(firstDate)} - ${formatThaiDate(today)}`;
    }
  } else {
    if (summaryDateRangeEl) {
      summaryDateRangeEl.textContent = `(0 วัน)`;
    }
    if (summaryDateDetailEl) {
      summaryDateDetailEl.textContent = `-`;
    }
  }
  
  const totalWithdrawEl = getEl(`${prefix}TotalWithdraw`);
  if (totalWithdrawEl) {
    totalWithdrawEl.textContent = formatNumber(totalWithdraw);
  }
  
  const withdrawListEl = getEl(`${prefix}WithdrawList`);
  if (withdrawListEl) {
    if (withdrawTransactions.length === 0) {
      withdrawListEl.innerHTML = '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการดึงเงินออก</td></tr>';
    } else {
      const withdrawRows = withdrawTransactions.map(t => `
        <tr>
          <td>${formatDateTime(t.date)}</td>
          <td>${t.description || '-'}</td>
          <td class="text-end text-danger fw-bold">-${formatNumber(t.amount)}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-success" onclick="returnWithdraw('${accountType}', ${t.id})">คืนเงิน</button>
          </td>
        </tr>
      `).join('');
      withdrawListEl.innerHTML = withdrawRows;
    }
  }
  
  if (accountType === 'shrimp') {
    const stockKgEl = getEl('shrimpStockKg');
    if (stockKgEl) {
      const currentStock = account.stockKg || 0;
      const totalStock = account.stockItems && account.stockItems.length > 0 
        ? account.stockItems.reduce((sum, item) => sum + (item.kg || 0), 0) 
        : 0;
      stockKgEl.textContent = `${formatKg(currentStock)}/${formatKg(totalStock)}`;
    }
    
    const salesCollectedEl = getEl('shrimpSalesCollected');
    const totalGoalEl = getEl('shrimpTotalGoal');
    const salesProgressEl = getEl('shrimpSalesProgress');
    const progressPercentEl = getEl('shrimpProgressPercent');
    const soldKgEl = getEl('shrimpSoldKg');
    const totalStockKgEl = getEl('shrimpTotalStockKg');
    
    const salesCollected = account.salesCollected || 0;
    const totalGoal = account.totalStockGoal || 0;
    const soldKg = account.soldKg || 0;
    const totalStockKg = account.stockItems && account.stockItems.length > 0 
      ? account.stockItems.reduce((sum, item) => sum + (item.kg || 0), 0) 
      : 0;
    
    if (salesCollectedEl) salesCollectedEl.textContent = formatNumber(salesCollected);
    if (totalGoalEl) totalGoalEl.textContent = formatNumber(totalGoal);
    if (soldKgEl) soldKgEl.textContent = formatKg(soldKg);
    if (totalStockKgEl) totalStockKgEl.textContent = formatKg(totalStockKg);
    
    const progressPercent = totalGoal > 0 ? Math.min((salesCollected / totalGoal) * 100, 100) : 0;
    if (salesProgressEl) {
      salesProgressEl.style.width = `${progressPercent}%`;
      salesProgressEl.setAttribute('aria-valuenow', progressPercent.toFixed(0));
    }
    if (progressPercentEl) {
      progressPercentEl.textContent = `${progressPercent.toFixed(1)}%`;
    }
    
    const remainingAmount = Math.max(0, totalGoal - salesCollected);
    const remainingAmountDisplayEl = getEl('shrimpRemainingAmountDisplay');
    if (remainingAmountDisplayEl) {
      remainingAmountDisplayEl.textContent = formatNumber(remainingAmount);
    }
    
    renderInvestorsProgress();
  }
  
  const tbody = getEl(`${prefix}TransactionList`);
  if (!tbody) return;
  
  tbody.style.display = 'none';
  tbody.innerHTML = '';
  
  if (account.transactions.length === 0) {
    const colspan = accountType === 'shrimp' ? '6' : '5';
    tbody.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-muted">ยังไม่มีรายการ</td></tr>`;
    tbody.style.display = '';
    return;
  }
  
  const sortedAsc = [...account.transactions].sort((a, b) => a.id - b.id);
  let runningStockKg = 0;
  const stockAtTransaction = {};
  
  if (accountType === 'shrimp') {
    sortedAsc.forEach(t => {
      const beforeStock = runningStockKg;
      if (t.type === 'deposit' && t.kg) {
        runningStockKg -= t.kg;
      }
      stockAtTransaction[t.id] = {
        before: beforeStock,
        after: runningStockKg,
        kg: t.kg || 0
      };
    });
    runningStockKg = account.stockKg || 0;
    for (let i = sortedAsc.length - 1; i >= 0; i--) {
      const t = sortedAsc[i];
      if (t.type === 'deposit' && t.kg) {
        stockAtTransaction[t.id].after = runningStockKg;
        runningStockKg += t.kg;
        stockAtTransaction[t.id].before = runningStockKg;
      }
    }
  }
  
  const sorted = [...account.transactions].sort((a, b) => b.id - a.id);
  let html = '';
  sorted.forEach(t => {
    let amountClass, amountSign;
    if (t.type === 'deposit') {
      amountClass = 'text-success';
      amountSign = '+';
    } else if (t.type === 'withdraw_profit') {
      amountClass = 'text-warning';
      amountSign = '-';
    } else {
      amountClass = 'text-danger';
      amountSign = '-';
    }
    const profitDisplay = t.type === 'deposit' && t.profit ? formatNumber(t.profit) : '-';
    
    let descriptionText = t.description;
    if (t.paymentType === 'split' && t.type === 'deposit') {
      descriptionText += `<br><small class="text-muted">💵 สด: ${formatNumber(t.cashAmount || 0)} | 💳 โอน: ${formatNumber(t.transferAmount || 0)}</small>`;
    }
    
    let kgDisplay = '-';
    if (accountType === 'shrimp' && t.kg && stockAtTransaction[t.id]) {
      const stock = stockAtTransaction[t.id];
      kgDisplay = `<div class="text-info fw-bold">${formatKg(t.kg)} kg</div>`;
      kgDisplay += `<div class="small text-muted">ขายไป ${formatKg(t.kg)} kg<br>จาก ${formatKg(stock.before)} kg<br>คงเหลือ ${formatKg(stock.after)} kg</div>`;
    }
    const kgCol = accountType === 'shrimp' ? `<td class="text-end">${kgDisplay}</td>` : '';
    
    html += `
      <tr>
        <td>${formatDateTime(t.date)}</td>
        <td>${descriptionText}</td>
        <td class="text-end ${amountClass}">${amountSign}${formatNumber(t.amount)}</td>
        <td class="text-end text-success">${profitDisplay}</td>
        ${kgCol}
        <td class="text-end fw-bold">${formatNumber(t.balance)}</td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
  tbody.offsetHeight;
  tbody.style.display = '';
}

function addMoneyToAccount(accountType) {
  currentEditAccountType = accountType;
  const accountName = accountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  
  setText('accountEditTitle', `ฝากเงินเข้า${accountName}`);
  
  const modal = getEl('accountEditModal');
  if (modal) {
    modal.classList.add('show');
    
    const editControls = getEl('accountEditControls');
    const tableContainer = getEl('accountEditTableContainer');
    if (editControls) editControls.style.display = 'none';
    if (tableContainer) tableContainer.style.display = 'none';
    
    const container = getEl('addTransactionFormContainer');
    const form = getEl('addTransactionForm');
    
    if (container && form) {
      setValue('editTransactionId', '');
      form.reset();
      
      const today = new Date().toISOString().split('T')[0];
      setValue('transactionDate', today);
      setValue('transactionType', 'deposit');
      setValue('transactionProfit', '0');
      setValue('transactionDescription', accountType === 'shrimp' ? 'ฝากเงินกุ้ง' : 'ฝากเงิน');
      setValue('cashAmount', '0');
      setValue('transferAmount', '0');
      setValue('transactionKg', '0');
      
      const typeContainer = getEl('transactionTypeContainer');
      if (typeContainer) {
        typeContainer.style.display = 'none';
      }
      
      const paymentTypeContainer = getEl('paymentTypeContainer');
      if (paymentTypeContainer) {
        paymentTypeContainer.style.display = 'block';
      }
      
      const singleRadio = getEl('paymentTypeSingle');
      if (singleRadio) {
        singleRadio.checked = true;
      }
      
      const singleContainer = getEl('singleAmountContainer');
      const splitContainer = getEl('splitAmountContainer');
      if (singleContainer) singleContainer.style.display = 'block';
      if (splitContainer) splitContainer.style.display = 'none';
      
      const profitContainer = getEl('profitFieldContainer');
      if (profitContainer) {
        profitContainer.style.display = 'block';
      }
      
      const kgModeContainer = getEl('kgModeContainer');
      if (kgModeContainer) {
        kgModeContainer.style.display = accountType === 'shrimp' ? 'block' : 'none';
      }
      
      const useKgModeCheckbox = getEl('useKgMode');
      if (useKgModeCheckbox && accountType === 'shrimp') {
        useKgModeCheckbox.checked = true;
        toggleKgMode();
      }
      
      const amountInput = getEl('transactionAmount');
      if (amountInput) {
        amountInput.required = true;
      }
      
      setText('addTransactionFormTitle', 'ฝากเงินเข้าบัญชี');
      setText('submitTransactionBtn', 'บันทึก');
      
      container.style.display = 'block';
      
      setTimeout(() => {
        if (amountInput) {
          amountInput.removeAttribute('max');
          amountInput.placeholder = '';
          amountInput.focus();
        }
      }, 300);
    }
    
    renderAccountEditTable();
  }
}

function withdrawMoneyFromAccount(accountType) {
  currentEditAccountType = accountType;
  const accountName = accountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  const account = accounts[accountType];
  
  if (account.capital <= 0) {
    showFloatingNotification('ไม่มีทุนให้ดึงออก', 'warning');
    return;
  }
  
  setText('accountEditTitle', `ดึงเงินออกจาก${accountName} (ทุนคงเหลือ: ${formatNumber(account.capital)} บาท)`);
  
  const modal = getEl('accountEditModal');
  if (modal) {
    modal.classList.add('show');
    
    const editControls = getEl('accountEditControls');
    const tableContainer = getEl('accountEditTableContainer');
    if (editControls) editControls.style.display = 'none';
    if (tableContainer) tableContainer.style.display = 'none';
    
    const container = getEl('addTransactionFormContainer');
    const form = getEl('addTransactionForm');
    
    if (container && form) {
      setValue('editTransactionId', '');
      form.reset();
      
      const today = new Date().toISOString().split('T')[0];
      setValue('transactionDate', today);
      setValue('transactionType', 'withdraw');
      setValue('transactionProfit', '0');
      setValue('transactionDescription', 'ดึงเงินออก');
      
      const typeSelect = getEl('transactionType');
      const typeContainer = typeSelect ? typeSelect.closest('.mb-2') : null;
      if (typeContainer) {
        typeContainer.style.display = 'none';
      }
      if (typeSelect) {
        typeSelect.removeAttribute('required');
      }
      
      const profitContainer = getEl('profitFieldContainer');
      if (profitContainer) {
        profitContainer.style.display = 'none';
      }
      
      const amountLabel = document.querySelector('label[for="transactionAmount"]');
      if (amountLabel) {
        amountLabel.innerHTML = `จำนวนเงินที่ต้องการดึงออก (บาท) <small class="text-danger fw-bold">ทุนที่มี: ${formatNumber(account.capital)} บาท</small>`;
      }
      
      setText('addTransactionFormTitle', 'ดึงเงินออกจากบัญชี');
      setText('submitTransactionBtn', 'ดึงเงินออก');
      
      container.style.display = 'block';
      
      setTimeout(() => {
        const amountInput = getEl('transactionAmount');
        if (amountInput) {
          amountInput.setAttribute('max', account.capital);
          amountInput.placeholder = `ดึงออกได้สูงสุด ${formatNumber(account.capital)} บาท`;
          amountInput.focus();
        }
      }, 300);
    }
    
    renderAccountEditTable();
  }
}

function calculateAvailableProfit(accountType) {
  const account = accounts[accountType];
  let totalProfitDeposited = 0;
  let totalProfitWithdrawn = 0;
  
  if (account.transactions && Array.isArray(account.transactions)) {
    account.transactions.forEach(t => {
      if (t.type === 'deposit') {
        totalProfitDeposited += (t.profit || 0);
      } else if (t.type === 'withdraw_profit') {
        totalProfitWithdrawn += t.amount;
      }
    });
  }
  
  return totalProfitDeposited - totalProfitWithdrawn;
}

let currentWithdrawAccountType = null;

function withdrawProfitFromAccount(accountType) {
  const account = accounts[accountType];
  
  if (!account) {
    showFloatingNotification('ไม่พบข้อมูลบัญชี', 'danger');
    return;
  }
  
  if (account.profit <= 0) {
    showFloatingNotification(`ไม่มีกำไรให้ถอน (กำไรปัจจุบัน: ${formatNumber(account.profit)} บาท)`, 'warning');
    return;
  }
  
  currentWithdrawAccountType = accountType;
  
  const modal = getEl('withdrawProfitModal');
  const availableEl = getEl('withdrawProfitAvailable');
  const amountInput = getEl('withdrawProfitAmount');
  const rentRadio = getEl('withdrawToRent');
  const reasonContainer = getEl('withdrawReasonContainer');
  const reasonTextarea = getEl('withdrawProfitReason');
  
  if (availableEl) {
    availableEl.textContent = `${formatNumber(account.profit)} บาท`;
  }
  
  if (amountInput) {
    amountInput.value = account.profit;
    amountInput.max = account.profit;
  }
  
  if (rentRadio) {
    rentRadio.checked = true;
  }
  
  if (reasonContainer) {
    reasonContainer.style.display = 'none';
  }
  
  if (reasonTextarea) {
    reasonTextarea.value = '';
  }
  
  if (modal) {
    modal.classList.add('show');
    setTimeout(() => {
      if (amountInput) amountInput.focus();
    }, 100);
  }
}

function closeWithdrawProfitModal() {
  const modal = getEl('withdrawProfitModal');
  if (modal) {
    modal.classList.remove('show');
  }
  currentWithdrawAccountType = null;
}

function confirmWithdrawProfit() {
  if (!currentWithdrawAccountType) return;
  
  const account = accounts[currentWithdrawAccountType];
  const accountName = currentWithdrawAccountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  
  const amountInput = getEl('withdrawProfitAmount');
  const amount = parseFloat(amountInput ? amountInput.value : 0);
  
  if (isNaN(amount) || amount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'danger');
    return;
  }
  
  if (amount > account.profit) {
    showFloatingNotification(`กำไรไม่เพียงพอ (มีกำไรเหลือ ${formatNumber(account.profit)} บาท)`, 'danger');
    return;
  }
  
  if (amount > account.balance) {
    showFloatingNotification('ยอดเงินไม่เพียงพอ', 'danger');
    return;
  }
  
  const withdrawType = document.querySelector('input[name="withdrawProfitType"]:checked');
  const isToRent = withdrawType && withdrawType.value === 'rent';
  
  let reason = '';
  if (!isToRent) {
    const reasonTextarea = getEl('withdrawProfitReason');
    reason = reasonTextarea ? reasonTextarea.value.trim() : '';
    
    if (!reason) {
      showFloatingNotification('กรุณาระบุเหตุผลการถอน', 'danger');
      return;
    }
  }
  
  account.profit -= amount;
  account.balance = account.capital + account.profit;
  account.totalProfitWithdrawn = (account.totalProfitWithdrawn || 0) + amount;
  
  const maxId = account.transactions.length > 0 ? Math.max(...account.transactions.map(t => t.id)) : 0;
  const today = new Date().toISOString();
  
  const newTransaction = {
    id: maxId + 1,
    date: today,
    type: 'withdraw_profit',
    description: isToRent ? 'ถอนกำไร (ไปค่าที่)' : `ถอนกำไร: ${reason}`,
    amount: amount,
    profit: 0,
    capitalDelta: 0,
    profitDelta: -amount,
    balance: account.balance,
    withdrawType: isToRent ? 'rent' : 'reason',
    reason: reason
  };
  
  account.transactions.push(newTransaction);
  
  saveAccounts();
  
  const accountTypeForLater = currentWithdrawAccountType;
  
  closeWithdrawProfitModal();
  renderAccountPage(accountTypeForLater);
  
  showFloatingNotification('✓ ถอนกำไรสำเร็จ', 'success');
  
  if (isToRent) {
    setTimeout(() => {
      showFloatingConfirm(
        `ต้องการส่งเงิน ${formatNumber(amount)} บาท ไปยังค่าที่หรือไม่?`,
        () => {
          sendProfitToRentGoal(amount, accountTypeForLater);
        }
      );
    }, 500);
  }
  
  currentWithdrawAccountType = null;
}

function editAccountTransaction(accountType, transactionId) {
  const account = accounts[accountType];
  const transaction = account.transactions.find(t => t.id === transactionId);
  
  if (!transaction) {
    showFloatingNotification('ไม่พบรายการที่ต้องการแก้ไข', 'danger');
    return;
  }
  
  const accountName = accountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  
  const newAmount = prompt(`แก้ไขจำนวนเงิน (${accountName})\n\nจำนวนเงินปัจจุบัน: ${formatNumber(transaction.amount)} บาท\n\nระบุจำนวนเงินใหม่:`, transaction.amount);
  
  if (newAmount === null) return;
  
  const numAmount = parseFloat(newAmount);
  if (isNaN(numAmount) || numAmount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'danger');
    return;
  }
  
  const newDescription = prompt('แก้ไขรายละเอียด:', transaction.description) || transaction.description;
  
  const accountTypeToRefresh = accountType;
  
  transaction.amount = numAmount;
  transaction.description = newDescription;
  
  if (transaction.type === 'deposit') {
    const currentProfit = transaction.profit || 0;
    const newProfit = prompt(`แก้ไขจำนวนกำไร (${accountName})\n\nกำไรปัจจุบัน: ${formatNumber(currentProfit)} บาท\n\nระบุจำนวนกำไรใหม่:`, currentProfit);
    
    if (newProfit !== null) {
      const numProfit = parseFloat(newProfit);
      if (!isNaN(numProfit) && numProfit >= 0 && numProfit <= numAmount) {
        transaction.profit = numProfit;
      }
    }
  }
  
  account.balance = 0;
  account.capital = 0;
  account.profit = 0;
  account.totalProfitWithdrawn = 0;
  
  if (accountType === 'shrimp') {
    account.salesCollected = 0;
    account.soldKg = 0;
  }
  
  account.transactions.forEach((t, i) => {
    if (t.type === 'deposit') {
      const depositCapital = t.amount - (t.profit || 0);
      const depositProfit = t.profit || 0;
      t.capitalDelta = depositCapital;
      t.profitDelta = depositProfit;
      account.capital += depositCapital;
      account.profit += depositProfit;
      account.balance += t.amount;
      
      if (accountType === 'shrimp' && t.kg) {
        account.salesCollected += t.amount;
        account.soldKg += t.kg;
      }
    } else if (t.type === 'withdraw_profit') {
      t.capitalDelta = 0;
      t.profitDelta = -t.amount;
      account.profit -= t.amount;
      account.balance -= t.amount;
      account.totalProfitWithdrawn += t.amount;
    } else if (t.type === 'withdraw') {
      t.capitalDelta = -t.amount;
      t.profitDelta = 0;
      account.capital -= t.amount;
      account.balance -= t.amount;
    }
    t.balance = account.balance;
  });
  
  saveAccounts();
  showFloatingNotification('✓ แก้ไขรายการสำเร็จ', 'success');
  
  setTimeout(function() {
    const pageName = accountTypeToRefresh === 'water' ? 'waterAccount' : 'shrimpAccount';
    showPage(pageName);
  }, 100);
}

function deleteAccountTransaction(accountType, transactionId) {
  const account = accounts[accountType];
  const transaction = account.transactions.find(t => t.id === transactionId);
  
  if (!transaction) {
    showFloatingNotification('ไม่พบรายการที่ต้องการลบ', 'danger');
    return;
  }
  
  showConfirm(`คุณแน่ใจที่จะลบรายการ: "${transaction.description}" (${formatNumber(transaction.amount)} บาท)?`, function() {
    const index = account.transactions.findIndex(t => t.id === transactionId);
    const accountTypeToRefresh = accountType;
    
    account.transactions.splice(index, 1);
    
    account.balance = 0;
    account.capital = 0;
    account.profit = 0;
    account.totalProfitWithdrawn = 0;
    
    if (accountType === 'shrimp') {
      account.salesCollected = 0;
      account.soldKg = 0;
    }
    
    account.transactions.forEach((t, i) => {
      if (t.type === 'deposit') {
        const depositCapital = t.amount - (t.profit || 0);
        const depositProfit = t.profit || 0;
        t.capitalDelta = depositCapital;
        t.profitDelta = depositProfit;
        account.capital += depositCapital;
        account.profit += depositProfit;
        account.balance += t.amount;
        
        if (accountType === 'shrimp' && t.kg) {
          account.salesCollected += t.amount;
          account.soldKg += t.kg;
        }
      } else if (t.type === 'withdraw_profit') {
        t.capitalDelta = 0;
        t.profitDelta = -t.amount;
        account.profit -= t.amount;
        account.balance -= t.amount;
        account.totalProfitWithdrawn += t.amount;
      } else if (t.type === 'withdraw') {
        t.capitalDelta = -t.amount;
        t.profitDelta = 0;
        account.capital -= t.amount;
        account.balance -= t.amount;
      }
      t.balance = account.balance;
    });
    
    saveAccounts();
    showFloatingNotification('✓ ลบรายการสำเร็จ', 'success');
    
    setTimeout(function() {
      const pageName = accountTypeToRefresh === 'water' ? 'waterAccount' : 'shrimpAccount';
      showPage(pageName);
    }, 100);
  });
}

let currentEditAccountType = null;
let tempInvestors = [];

function openAccountEditModal(accountType) {
  currentEditAccountType = accountType;
  const accountName = accountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  
  setText('accountEditTitle', `จัดการรายการ${accountName}`);
  
  const modal = getEl('accountEditModal');
  if (modal) {
    modal.classList.add('show');
    hideAddTransactionForm();
    hideStockForm();
    
    const editControls = getEl('accountEditControls');
    const tableContainer = getEl('accountEditTableContainer');
    if (editControls) editControls.style.display = 'block';
    if (tableContainer) tableContainer.style.display = 'block';
    
    const stockListContainer = getEl('stockItemsListContainer');
    if (stockListContainer) {
      stockListContainer.style.display = 'none';
    }
    
    const btnAddStock = getEl('btnAddStock');
    const btnResetStock = getEl('btnResetStock');
    
    if (accountType === 'shrimp') {
      if (btnAddStock) btnAddStock.style.display = 'block';
      if (btnResetStock) btnResetStock.style.display = 'block';
    } else {
      if (btnAddStock) btnAddStock.style.display = 'none';
      if (btnResetStock) btnResetStock.style.display = 'none';
    }
    
    renderAccountEditTable();
  }
}

function closeAccountEditModal(skipRefresh) {
  const modal = getEl('accountEditModal');
  if (modal) {
    modal.classList.remove('show');
    hideAddTransactionForm();
    hideStockForm();
    
    const stockListContainer = getEl('stockItemsListContainer');
    if (stockListContainer) {
      stockListContainer.style.display = 'none';
    }
    
    if (currentEditAccountType && !skipRefresh) {
      renderAccountPage(currentEditAccountType);
    }
    currentEditAccountType = null;
  }
}

function resetAllAccountData() {
  if (!currentEditAccountType) {
    showFloatingNotification('ไม่พบข้อมูลบัญชี', 'danger');
    return;
  }
  
  const accountName = currentEditAccountType === 'water' ? 'บัญชีน้ำ 💧' : 'บัญชีกุ้ง 🦐';
  const accountTypeToReset = currentEditAccountType;
  
  showConfirm(`คุณแน่ใจที่จะรีเซ็ตข้อมูลทั้งหมดใน${accountName}หรือไม่?\n\nการดำเนินการนี้จะลบข้อมูลทั้งหมดและไม่สามารถกู้คืนได้`, function() {
    if (!accounts[accountTypeToReset]) {
      accounts[accountTypeToReset] = { balance: 0, capital: 0, profit: 0, transactions: [], version: 2 };
    }
    
    accounts[accountTypeToReset].balance = 0;
    accounts[accountTypeToReset].capital = 0;
    accounts[accountTypeToReset].profit = 0;
    accounts[accountTypeToReset].transactions = [];
    accounts[accountTypeToReset].version = 2;
    
    saveAccounts();
    
    showFloatingNotification('✓ รีเซ็ตข้อมูลสำเร็จ ค่าทั้งหมดถูกตั้งเป็น 0', 'success');
    
    renderAccountEditTable();
    
    setTimeout(function() {
      renderAccountPage(accountTypeToReset);
    }, 100);
  });
}

function renderAccountEditTable() {
  if (!currentEditAccountType) return;
  
  const account = accounts[currentEditAccountType];
  const tbody = getEl('accountEditTableBody');
  
  if (!tbody) return;
  
  tbody.style.display = 'none';
  tbody.innerHTML = '';
  
  if (account.transactions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">ยังไม่มีรายการ</td></tr>';
    tbody.style.display = '';
    return;
  }
  
  const sorted = [...account.transactions].sort((a, b) => b.id - a.id);
  let html = '';
  sorted.forEach(t => {
    let amountClass, amountSign;
    if (t.type === 'deposit') {
      amountClass = 'text-success';
      amountSign = '+';
    } else if (t.type === 'withdraw_profit') {
      amountClass = 'text-warning';
      amountSign = '-';
    } else {
      amountClass = 'text-danger';
      amountSign = '-';
    }
    const profitDisplay = t.type === 'deposit' && t.profit ? formatNumber(t.profit) : '-';
    
    html += `
      <tr>
        <td>${formatDate(t.date)}</td>
        <td>${t.description}</td>
        <td class="text-end ${amountClass}">${amountSign}${formatNumber(t.amount)}</td>
        <td class="text-end text-success">${profitDisplay}</td>
        <td class="text-end fw-bold">${formatNumber(t.balance)}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editTransactionInModal(${t.id})">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteTransactionInModal(${t.id})">ลบ</button>
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
  tbody.offsetHeight;
  tbody.style.display = '';
}

function showAddTransactionForm() {
  const container = getEl('addTransactionFormContainer');
  const form = getEl('addTransactionForm');
  
  if (container && form) {
    setValue('editTransactionId', '');
    form.reset();
    
    const today = new Date().toISOString().split('T')[0];
    setValue('transactionDate', today);
    setValue('transactionType', 'deposit');
    setValue('transactionProfit', '0');
    
    const profitContainer = getEl('profitFieldContainer');
    if (profitContainer) {
      profitContainer.style.display = 'block';
    }
    
    setText('addTransactionFormTitle', 'เพิ่มรายการใหม่');
    setText('submitTransactionBtn', 'บันทึก');
    
    container.style.display = 'block';
  }
}

function hideAddTransactionForm() {
  const container = getEl('addTransactionFormContainer');
  const form = getEl('addTransactionForm');
  
  if (container && form) {
    container.style.display = 'none';
    form.reset();
    setValue('editTransactionId', '');
  }
}

function editTransactionInModal(transactionId) {
  if (!currentEditAccountType) return;
  
  const account = accounts[currentEditAccountType];
  const transaction = account.transactions.find(t => t.id === transactionId);
  
  if (!transaction) {
    showFloatingNotification('ไม่พบรายการที่ต้องการแก้ไข', 'danger');
    return;
  }
  
  setValue('editTransactionId', transaction.id);
  setValue('transactionType', transaction.type);
  setValue('transactionAmount', transaction.amount);
  setValue('transactionProfit', transaction.profit || 0);
  setValue('transactionDescription', transaction.description);
  setValue('transactionDate', transaction.date);
  
  const profitContainer = getEl('profitFieldContainer');
  if (profitContainer) {
    profitContainer.style.display = transaction.type === 'deposit' ? 'block' : 'none';
  }
  
  setText('addTransactionFormTitle', 'แก้ไขรายการ');
  setText('submitTransactionBtn', 'บันทึกการแก้ไข');
  
  const container = getEl('addTransactionFormContainer');
  if (container) {
    container.style.display = 'block';
    getEl('transactionAmount').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function deleteTransactionInModal(transactionId) {
  if (!currentEditAccountType) return;
  
  const accountType = currentEditAccountType;
  const account = accounts[accountType];
  const transaction = account.transactions.find(t => t.id === transactionId);
  
  if (!transaction) {
    showFloatingNotification('ไม่พบรายการที่ต้องการลบ', 'danger');
    return;
  }
  
  showConfirm(`คุณแน่ใจที่จะลบรายการ: "${transaction.description}" (${formatNumber(transaction.amount)} บาท)?`, function() {
    const index = account.transactions.findIndex(t => t.id === transactionId);
    
    account.transactions.splice(index, 1);
    
    account.balance = 0;
    account.transactions.forEach((t, i) => {
      if (t.type === 'deposit') {
        account.balance += t.amount;
      } else {
        account.balance -= t.amount;
      }
      t.balance = account.balance;
    });
    
    saveAccounts();
    renderAccountPage(accountType);
    closeAccountEditModal(true);
    showFloatingNotification('✓ ลบรายการสำเร็จ', 'success');
  });
}

document.addEventListener('DOMContentLoaded', function() {
  const transactionTypeSelect = getEl('transactionType');
  if (transactionTypeSelect) {
    transactionTypeSelect.addEventListener('change', function() {
      const profitContainer = getEl('profitFieldContainer');
      if (profitContainer) {
        profitContainer.style.display = this.value === 'deposit' ? 'block' : 'none';
        if (this.value !== 'deposit') {
          setValue('transactionProfit', '0');
        }
      }
    });
  }
  
  const paymentTypeSingle = getEl('paymentTypeSingle');
  const paymentTypeSplit = getEl('paymentTypeSplit');
  
  if (paymentTypeSingle) {
    paymentTypeSingle.addEventListener('change', function() {
      if (this.checked) {
        const singleContainer = getEl('singleAmountContainer');
        const splitContainer = getEl('splitAmountContainer');
        const amountInput = getEl('transactionAmount');
        
        if (singleContainer) singleContainer.style.display = 'block';
        if (splitContainer) splitContainer.style.display = 'none';
        if (amountInput) amountInput.required = true;
        
        setValue('cashAmount', '0');
        setValue('transferAmount', '0');
      }
    });
  }
  
  if (paymentTypeSplit) {
    paymentTypeSplit.addEventListener('change', function() {
      if (this.checked) {
        const singleContainer = getEl('singleAmountContainer');
        const splitContainer = getEl('splitAmountContainer');
        const amountInput = getEl('transactionAmount');
        
        if (singleContainer) singleContainer.style.display = 'none';
        if (splitContainer) splitContainer.style.display = 'block';
        if (amountInput) amountInput.required = false;
        
        setValue('transactionAmount', '0');
        updateTotalAmount();
      }
    });
  }
  
  const cashAmountInput = getEl('cashAmount');
  const transferAmountInput = getEl('transferAmount');
  
  if (cashAmountInput) {
    cashAmountInput.addEventListener('input', updateTotalAmount);
  }
  
  if (transferAmountInput) {
    transferAmountInput.addEventListener('input', updateTotalAmount);
  }
  
  function updateTotalAmount() {
    const cash = parseFloat(getValue('cashAmount')) || 0;
    const transfer = parseFloat(getValue('transferAmount')) || 0;
    const total = cash + transfer;
    
    const totalAmountInput = getEl('totalAmount');
    if (totalAmountInput) {
      totalAmountInput.value = formatNumber(total);
    }
  }
  
  const withdrawToRent = getEl('withdrawToRent');
  const withdrawWithReason = getEl('withdrawWithReason');
  const withdrawReasonContainer = getEl('withdrawReasonContainer');
  
  if (withdrawToRent) {
    withdrawToRent.addEventListener('change', function() {
      if (this.checked && withdrawReasonContainer) {
        withdrawReasonContainer.style.display = 'none';
      }
    });
  }
  
  if (withdrawWithReason) {
    withdrawWithReason.addEventListener('change', function() {
      if (this.checked && withdrawReasonContainer) {
        withdrawReasonContainer.style.display = 'block';
        const reasonTextarea = getEl('withdrawProfitReason');
        if (reasonTextarea) {
          setTimeout(() => reasonTextarea.focus(), 100);
        }
      }
    });
  }
  
  const useKgModeCheckbox = getEl('useKgMode');
  if (useKgModeCheckbox) {
    useKgModeCheckbox.addEventListener('change', function() {
      toggleKgMode();
    });
  }
  
  const addTransactionForm = getEl('addTransactionForm');
  if (addTransactionForm) {
    addTransactionForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      if (!currentEditAccountType) return;
      
      const editId = getValue('editTransactionId');
      const type = getValue('transactionType');
      const description = getValue('transactionDescription').trim();
      const date = getValue('transactionDate');
      
      let amount = 0;
      let paymentType = 'single';
      let cashAmount = 0;
      let transferAmount = 0;
      
      const paymentTypeSingleRadio = getEl('paymentTypeSingle');
      const paymentTypeSplitRadio = getEl('paymentTypeSplit');
      
      if (type === 'deposit' && paymentTypeSplitRadio && paymentTypeSplitRadio.checked) {
        paymentType = 'split';
        cashAmount = parseFloat(getValue('cashAmount')) || 0;
        transferAmount = parseFloat(getValue('transferAmount')) || 0;
        amount = cashAmount + transferAmount;
        
        if (amount <= 0) {
          showFloatingNotification('กรุณาระบุจำนวนเงินสดหรือเงินโอนอย่างน้อยหนึ่งรายการ', 'danger');
          return;
        }
      } else {
        amount = parseFloat(getValue('transactionAmount'));
        
        if (isNaN(amount) || amount <= 0) {
          showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'danger');
          return;
        }
      }
      
      let profit = 0;
      let kg = 0;
      
      const account = accounts[currentEditAccountType];
      
      if (currentEditAccountType === 'shrimp' && type === 'deposit') {
        const useKgMode = getEl('useKgMode') && getEl('useKgMode').checked;
        
        if (useKgMode) {
          kg = parseFloat(getValue('transactionKg')) || 0;
          
          if (kg <= 0) {
            showFloatingNotification('กรุณาระบุจำนวน kg', 'danger');
            return;
          }
          
          if (kg > account.stockKg) {
            showFloatingNotification(`สต็อคไม่เพียงพอ (มีสต็อคเหลือ ${formatKg(account.stockKg)} kg)`, 'danger');
            return;
          }
          
          let remainingKg = kg;
          let totalCost = 0;
          let totalPrice = 0;
          
          const sortedStocks = [...account.stockItems].sort((a, b) => a.id - b.id);
          
          for (const stock of sortedStocks) {
            if (remainingKg <= 0) break;
            
            const useFromStock = Math.min(remainingKg, stock.remainingKg);
            totalCost += useFromStock * stock.costPerKg;
            totalPrice += useFromStock * stock.pricePerKg;
            remainingKg -= useFromStock;
          }
          
          amount = totalPrice;
          profit = totalPrice - totalCost;
        } else {
          profit = parseFloat(getValue('transactionProfit')) || 0;
          kg = parseFloat(getValue('transactionKg')) || 0;
          
          if (kg > 0 && kg > account.stockKg) {
            showFloatingNotification(`สต็อคไม่เพียงพอ (มีสต็อคเหลือ ${formatKg(account.stockKg)} kg)`, 'danger');
            return;
          }
        }
      } else {
        profit = type === 'deposit' ? (parseFloat(getValue('transactionProfit')) || 0) : 0;
      }
      
      if (!description) {
        showFloatingNotification('กรุณาระบุรายละเอียด', 'danger');
        return;
      }
      
      if (editId) {
        const transaction = account.transactions.find(t => t.id == editId);
        if (transaction) {
          const oldKg = transaction.kg || 0;
          
          transaction.type = type;
          transaction.amount = amount;
          transaction.profit = profit;
          transaction.description = description;
          if (!transaction.date || transaction.date.length === 10) {
            transaction.date = new Date().toISOString();
          }
          
          if (type === 'deposit' && paymentType === 'split') {
            transaction.paymentType = paymentType;
            transaction.cashAmount = cashAmount;
            transaction.transferAmount = transferAmount;
          } else {
            delete transaction.paymentType;
            delete transaction.cashAmount;
            delete transaction.transferAmount;
          }
          
          if (currentEditAccountType === 'shrimp' && type === 'deposit') {
            if (oldKg > 0) {
              account.stockKg += oldKg;
            }
            if (kg > 0) {
              if (kg > account.stockKg) {
                showFloatingNotification(`สต็อคไม่เพียงพอ (มีสต็อคเหลือ ${formatKg(account.stockKg)} kg)`, 'danger');
                return;
              }
              transaction.kg = kg;
              account.stockKg -= kg;
            } else {
              delete transaction.kg;
            }
          }
          
          account.balance = 0;
          account.capital = 0;
          account.profit = 0;
          
          if (currentEditAccountType === 'shrimp') {
            account.salesCollected = 0;
            account.soldKg = 0;
          }
          
          account.transactions.forEach((t, i) => {
            if (t.type === 'deposit') {
              const depositCapital = t.amount - (t.profit || 0);
              const depositProfit = t.profit || 0;
              t.capitalDelta = depositCapital;
              t.profitDelta = depositProfit;
              account.capital += depositCapital;
              account.profit += depositProfit;
              account.balance += t.amount;
              
              if (currentEditAccountType === 'shrimp' && t.kg) {
                account.salesCollected += t.amount;
                account.soldKg += t.kg;
              }
            } else if (t.type === 'withdraw_profit') {
              t.capitalDelta = 0;
              t.profitDelta = -t.amount;
              account.profit -= t.amount;
              account.balance -= t.amount;
            } else if (t.type === 'withdraw') {
              t.capitalDelta = -t.amount;
              t.profitDelta = 0;
              account.capital -= t.amount;
              account.balance -= t.amount;
            }
            t.balance = account.balance;
          });
        }
      } else {
        let capitalDelta = 0;
        let profitDelta = 0;
        
        if (type === 'deposit') {
          capitalDelta = amount - profit;
          profitDelta = profit;
          account.capital += capitalDelta;
          account.profit += profitDelta;
          account.balance += amount;
        } else if (type === 'withdraw_profit') {
          if (amount > account.profit) {
            showFloatingNotification(`กำไรไม่เพียงพอ (มีกำไรเหลือ ${formatNumber(account.profit)} บาท)`, 'danger');
            return;
          }
          if (amount > account.balance) {
            showFloatingNotification('ยอดเงินไม่เพียงพอ', 'danger');
            return;
          }
          capitalDelta = 0;
          profitDelta = -amount;
          account.profit -= amount;
          account.balance -= amount;
        } else {
          if (amount > account.balance) {
            showFloatingNotification('ยอดเงินไม่เพียงพอ', 'danger');
            return;
          }
          capitalDelta = -amount;
          profitDelta = 0;
          account.capital -= amount;
          account.balance -= amount;
        }
        
        const maxId = account.transactions.length > 0 ? Math.max(...account.transactions.map(t => t.id)) : 0;
        const newTransaction = {
          id: maxId + 1,
          date: new Date().toISOString(),
          type: type,
          description: description,
          amount: amount,
          profit: profit,
          capitalDelta: capitalDelta,
          profitDelta: profitDelta,
          balance: account.balance
        };
        
        if (type === 'deposit' && paymentType === 'split') {
          newTransaction.paymentType = paymentType;
          newTransaction.cashAmount = cashAmount;
          newTransaction.transferAmount = transferAmount;
        }
        
        if (currentEditAccountType === 'shrimp' && type === 'deposit' && kg > 0) {
          newTransaction.kg = kg;
          account.stockKg -= kg;
          account.soldKg += kg;
          account.salesCollected += amount;
          
          let remainingKg = kg;
          const sortedStocks = [...account.stockItems].sort((a, b) => a.id - b.id);
          
          for (const stock of sortedStocks) {
            if (remainingKg <= 0) break;
            
            const useFromStock = Math.min(remainingKg, stock.remainingKg);
            stock.remainingKg -= useFromStock;
            remainingKg -= useFromStock;
          }
        }
        
        account.transactions.push(newTransaction);
      }
      
      const accountType = currentEditAccountType;
      
      saveAccounts();
      
      if (accountType === 'shrimp' && type === 'deposit' && amount > 0) {
        const capitalPortion = amount - profit;
        if (capitalPortion > 0) {
          distributeReturnsToInvestors(capitalPortion);
          saveAccounts();
          renderAccountPage('shrimp');
        }
      }
      
      closeAccountEditModal(false);
      
      if (!editId && type === 'withdraw_profit') {
        showFloatingNotification('✓ ถอนกำไรสำเร็จ', 'success');
        setTimeout(() => {
          showFloatingConfirm(
            `ต้องการส่งเงิน ${formatNumber(amount)} บาท ไปยังค่าที่หรือไม่?`,
            () => {
              sendProfitToRentGoal(amount, accountType);
            }
          );
        }, 500);
      } else {
        showFloatingNotification(editId ? '✓ แก้ไขรายการสำเร็จ' : '✓ เพิ่มรายการสำเร็จ', 'success');
      }
    });
  }

  const rentGoalForm = getEl('rentGoalForm');
  if (rentGoalForm) {
    rentGoalForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const goal = parseFloat(getValue('rentGoalInput')) || 0;
      if (goal <= 0) {
        showFloatingNotification('กรุณาระบุเป้าหมายที่มากกว่า 0', 'warning');
        return;
      }
      rentGoalData.goal = goal;
      saveRentGoal();
      renderRentGoalPage();
      showFloatingNotification('✓ ตั้งเป้าหมายสำเร็จ', 'success');
      setValue('rentGoalInput', '');
    });
  }

  const addRentMoneyForm = getEl('addRentMoneyForm');
  if (addRentMoneyForm) {
    addRentMoneyForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const amount = parseFloat(getValue('rentAmountInput')) || 0;
      const note = getValue('rentNoteInput') || '';
      if (amount <= 0) {
        showFloatingNotification('กรุณาระบุจำนวนเงินที่มากกว่า 0', 'warning');
        return;
      }
      addMoneyToRentGoal(amount, note);
    });
  }

  const withdrawRentMoneyForm = getEl('withdrawRentMoneyForm');
  if (withdrawRentMoneyForm) {
    withdrawRentMoneyForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const amount = parseFloat(getValue('rentWithdrawAmountInput')) || 0;
      const note = getValue('rentWithdrawNoteInput') || '';
      if (amount <= 0) {
        showFloatingNotification('กรุณาระบุจำนวนเงินที่มากกว่า 0', 'warning');
        return;
      }
      if (amount > rentGoalData.saved) {
        showFloatingNotification(`เงินไม่เพียงพอ (มีเงินเหลือ ${formatNumber(rentGoalData.saved)} บาท)`, 'danger');
        return;
      }
      withdrawMoneyFromRentGoal(amount, note);
    });
  }
});

function saveRentGoal() {
  try {
    localStorage.setItem('rentGoalData', JSON.stringify(rentGoalData));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showFloatingNotification('พื้นที่จัดเก็บเต็ม', 'error');
    }
  }
}

function loadRentGoal() {
  const saved = localStorage.getItem('rentGoalData');
  if (saved) {
    rentGoalData = JSON.parse(saved);
  }
}

function addMoneyToRentGoal(amount, note) {
  const maxId = rentGoalData.history.length > 0 ? Math.max(...rentGoalData.history.map(h => h.id)) : 0;
  
  const newEntry = {
    id: maxId + 1,
    date: new Date().toISOString(),
    amount: amount,
    note: note || 'เพิ่มเงิน',
    type: 'deposit'
  };
  
  rentGoalData.saved += amount;
  rentGoalData.history.push(newEntry);
  saveRentGoal();
  renderRentGoalPage();
  showFloatingNotification('✓ เพิ่มเงินสำเร็จ', 'success');
  setValue('rentAmountInput', '');
  setValue('rentNoteInput', '');
}

function withdrawMoneyFromRentGoal(amount, note) {
  const maxId = rentGoalData.history.length > 0 ? Math.max(...rentGoalData.history.map(h => h.id)) : 0;
  
  const newEntry = {
    id: maxId + 1,
    date: new Date().toISOString(),
    amount: amount,
    note: note || 'ถอนเงิน',
    type: 'withdraw'
  };
  
  rentGoalData.saved -= amount;
  rentGoalData.history.push(newEntry);
  saveRentGoal();
  renderRentGoalPage();
  showFloatingNotification('✓ ถอนเงินสำเร็จ', 'success');
  setValue('rentWithdrawAmountInput', '');
  setValue('rentWithdrawNoteInput', '');
}

function deleteRentEntry(id) {
  const entry = rentGoalData.history.find(h => h.id === id);
  if (!entry) return;
  
  showConfirm(`ลบรายการเงิน ${formatNumber(entry.amount)} บาท?`, () => {
    rentGoalData.saved -= entry.amount;
    rentGoalData.history = rentGoalData.history.filter(h => h.id !== id);
    saveRentGoal();
    renderRentGoalPage();
    showFloatingNotification('✓ ลบรายการสำเร็จ', 'success');
  });
}

function resetRentGoal() {
  const currentGoal = rentGoalData.goal;
  const currentSaved = rentGoalData.saved;
  const historyCount = rentGoalData.history.length;
  
  showConfirm(`คุณแน่ใจที่จะรีเซ็ตข้อมูลค่าที่ทั้งหมดหรือไม่?<br><br><strong class="text-danger">⚠️ การดำเนินการนี้จะลบ:</strong><br>- เป้าหมาย: ${formatNumber(currentGoal)} บาท<br>- เงินที่เก็บได้: ${formatNumber(currentSaved)} บาท<br>- ประวัติ: ${historyCount} รายการ<br><br>และไม่สามารถกู้คืนได้`, function() {
    rentGoalData = {
      goal: 10000,
      saved: 0,
      history: []
    };
    
    saveRentGoal();
    renderRentGoalPage();
    showFloatingNotification('✓ รีเซ็ตข้อมูลค่าที่สำเร็จ', 'success');
  });
}

function renderRentGoalPage() {
  setText('rentGoal', formatNumber(rentGoalData.goal));
  setText('rentSaved', formatNumber(rentGoalData.saved));
  
  const remaining = Math.max(0, rentGoalData.goal - rentGoalData.saved);
  setText('rentRemaining', formatNumber(remaining));
  
  const percent = rentGoalData.goal > 0 ? Math.min(100, (rentGoalData.saved / rentGoalData.goal) * 100) : 0;
  setText('rentPercent', percent.toFixed(1));
  
  const progressBar = getEl('rentProgress');
  if (progressBar) {
    progressBar.style.width = percent + '%';
  }
  
  renderCalendar();
  checkTodayGoal();
  
  const sortedHistory = [...rentGoalData.history].sort((a, b) => new Date(b.date) - new Date(a.date));
  
  const waterHistory = sortedHistory.filter(entry => {
    const note = (entry.note || '').toLowerCase();
    return note.includes('น้ำ') || note.includes('water');
  });
  
  const shrimpHistory = sortedHistory.filter(entry => {
    const note = (entry.note || '').toLowerCase();
    return note.includes('กุ้ง') || note.includes('shrimp');
  });
  
  const otherHistory = sortedHistory.filter(entry => {
    const note = (entry.note || '').toLowerCase();
    return !note.includes('น้ำ') && !note.includes('water') && !note.includes('กุ้ง') && !note.includes('shrimp');
  });
  
  const waterList = getEl('rentHistoryWaterList');
  if (waterList) {
    if (waterHistory.length === 0) {
      setHTML('rentHistoryWaterList', '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการ</td></tr>');
    } else {
      const rows = waterHistory.map(entry => {
        const isWithdraw = entry.type === 'withdraw';
        const amountClass = isWithdraw ? 'text-danger' : 'text-success';
        const amountSign = isWithdraw ? '-' : '+';
        return `
          <tr>
            <td>${formatDateTime(entry.date)}</td>
            <td class="${amountClass} fw-bold">${amountSign}${formatNumber(entry.amount)}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-primary me-1" onclick="editRentEntry(${entry.id})">แก้ไข</button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteRentEntry(${entry.id})">ลบ</button>
            </td>
          </tr>
        `;
      }).join('');
      setHTML('rentHistoryWaterList', rows);
    }
  }
  
  const shrimpList = getEl('rentHistoryShrimpList');
  if (shrimpList) {
    if (shrimpHistory.length === 0) {
      setHTML('rentHistoryShrimpList', '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการ</td></tr>');
    } else {
      const rows = shrimpHistory.map(entry => {
        const isWithdraw = entry.type === 'withdraw';
        const amountClass = isWithdraw ? 'text-danger' : 'text-success';
        const amountSign = isWithdraw ? '-' : '+';
        return `
          <tr>
            <td>${formatDateTime(entry.date)}</td>
            <td class="${amountClass} fw-bold">${amountSign}${formatNumber(entry.amount)}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-primary me-1" onclick="editRentEntry(${entry.id})">แก้ไข</button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteRentEntry(${entry.id})">ลบ</button>
            </td>
          </tr>
        `;
      }).join('');
      setHTML('rentHistoryShrimpList', rows);
    }
  }
  
  const otherList = getEl('rentHistoryOtherList');
  if (otherList) {
    if (otherHistory.length === 0) {
      setHTML('rentHistoryOtherList', '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการ</td></tr>');
    } else {
      const rows = otherHistory.map(entry => {
        const isWithdraw = entry.type === 'withdraw';
        const amountClass = isWithdraw ? 'text-danger' : 'text-success';
        const amountSign = isWithdraw ? '-' : '+';
        return `
          <tr>
            <td>${formatDateTime(entry.date)}</td>
            <td class="${amountClass} fw-bold">${amountSign}${formatNumber(entry.amount)}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-primary me-1" onclick="editRentEntry(${entry.id})">แก้ไข</button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteRentEntry(${entry.id})">ลบ</button>
            </td>
          </tr>
        `;
      }).join('');
      setHTML('rentHistoryOtherList', rows);
    }
  }
  
  const waterWithdraws = accounts.water.transactions.filter(t => t.type === 'withdraw' || t.type === 'withdraw_profit').sort((a, b) => new Date(b.date) - new Date(a.date));
  const shrimpWithdraws = accounts.shrimp.transactions.filter(t => t.type === 'withdraw' || t.type === 'withdraw_profit').sort((a, b) => new Date(b.date) - new Date(a.date));
  
  const totalWaterWithdraw = waterWithdraws.reduce((sum, t) => sum + t.amount, 0);
  const totalShrimpWithdraw = shrimpWithdraws.reduce((sum, t) => sum + t.amount, 0);
  const totalAllWithdraw = totalWaterWithdraw + totalShrimpWithdraw;
  
  const waterWithdrawList = getEl('withdrawHistoryWaterList');
  if (waterWithdrawList) {
    if (waterWithdraws.length === 0) {
      setHTML('withdrawHistoryWaterList', '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการ</td></tr>');
    } else {
      const rows = waterWithdraws.map(t => `
        <tr>
          <td>${formatDateTime(t.date)}</td>
          <td class="text-danger fw-bold">-${formatNumber(t.amount)}</td>
          <td class="text-truncate" style="max-width: 150px;">${t.description || '-'}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-success" onclick="returnWithdraw('water', ${t.id})">คืนเงิน</button>
          </td>
        </tr>
      `).join('');
      setHTML('withdrawHistoryWaterList', rows);
    }
  }
  
  const shrimpWithdrawList = getEl('withdrawHistoryShrimpList');
  if (shrimpWithdrawList) {
    if (shrimpWithdraws.length === 0) {
      setHTML('withdrawHistoryShrimpList', '<tr><td colspan="4" class="text-center text-muted">ยังไม่มีรายการ</td></tr>');
    } else {
      const rows = shrimpWithdraws.map(t => `
        <tr>
          <td>${formatDateTime(t.date)}</td>
          <td class="text-danger fw-bold">-${formatNumber(t.amount)}</td>
          <td class="text-truncate" style="max-width: 150px;">${t.description || '-'}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-success" onclick="returnWithdraw('shrimp', ${t.id})">คืนเงิน</button>
          </td>
        </tr>
      `).join('');
      setHTML('withdrawHistoryShrimpList', rows);
    }
  }
  
  setText('totalWithdrawWater', formatNumber(totalWaterWithdraw));
  setText('totalWithdrawShrimp', formatNumber(totalShrimpWithdraw));
  setText('summaryWithdrawWater', formatNumber(totalWaterWithdraw));
  setText('summaryWithdrawShrimp', formatNumber(totalShrimpWithdraw));
  setText('totalWithdrawAll', formatNumber(totalAllWithdraw));
}

function sendProfitToRentGoal(amount, accountType) {
  const accountName = accountType === 'water' ? 'บัญชีน้ำ' : 'บัญชีกุ้ง';
  const note = `ถอนกำไรจาก${accountName}`;
  
  addMoneyToRentGoal(amount, note);
  
  showPage('rentGoal');
  
  showFloatingNotification(`✓ ส่งเงิน ${formatNumber(amount)} บาท ไปยังค่าที่สำเร็จ`, 'success');
}

function returnWithdraw(accountType, transactionId) {
  const account = accounts[accountType];
  const transaction = account.transactions.find(t => t.id === transactionId);
  
  if (!transaction || (transaction.type !== 'withdraw' && transaction.type !== 'withdraw_profit')) {
    showFloatingNotification('ไม่พบรายการดึงเงิน', 'danger');
    return;
  }
  
  const isWithdrawProfit = transaction.type === 'withdraw_profit';
  const promptMsg = isWithdrawProfit 
    ? `คืนกำไรจากรายการถอน ${formatNumber(transaction.amount)} บาท\n\nระบุจำนวนเงินที่ต้องการคืน:`
    : `คืนเงินจากรายการดึง ${formatNumber(transaction.amount)} บาท\n\nระบุจำนวนเงินที่ต้องการคืน:`;
  
  const returnAmount = prompt(promptMsg, transaction.amount);
  if (returnAmount === null) return;
  
  const amount = parseFloat(returnAmount);
  if (isNaN(amount) || amount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }
  
  if (amount > transaction.amount) {
    showFloatingNotification(`จำนวนเงินเกินรายการดึง (สามารถคืนได้สูงสุด ${formatNumber(transaction.amount)} บาท)`, 'danger');
    return;
  }
  
  transaction.amount -= amount;
  
  if (isWithdrawProfit) {
    account.profit += amount;
    account.totalProfitWithdrawn = Math.max(0, (account.totalProfitWithdrawn || 0) - amount);
  } else {
    account.capital += amount;
  }
  
  account.balance += amount;
  
  if (transaction.amount <= 0.01) {
    account.transactions = account.transactions.filter(t => t.id !== transactionId);
  }
  
  account.transactions.forEach((t, i) => {
    let runningBalance = 0;
    account.transactions.slice(0, i + 1).forEach(prevT => {
      if (prevT.type === 'deposit') {
        runningBalance += prevT.amount;
      } else {
        runningBalance -= prevT.amount;
      }
    });
    t.balance = runningBalance;
  });
  
  saveAccounts();
  renderAccountPage(accountType);
  
  const successMsg = isWithdrawProfit 
    ? `✓ คืนกำไร ${formatNumber(amount)} บาท สำเร็จ`
    : `✓ คืนเงิน ${formatNumber(amount)} บาท สำเร็จ`;
  showFloatingNotification(successMsg, 'success');
}

function returnRentWithdraw(entryId) {
  const entry = rentGoalData.history.find(h => h.id === entryId);
  
  if (!entry || entry.type !== 'withdraw') {
    showFloatingNotification('ไม่พบรายการถอนเงิน', 'danger');
    return;
  }
  
  const returnAmount = prompt(`คืนเงินจากรายการถอน ${formatNumber(entry.amount)} บาท\n\nระบุจำนวนเงินที่ต้องการคืน:`, entry.amount);
  if (returnAmount === null) return;
  
  const amount = parseFloat(returnAmount);
  if (isNaN(amount) || amount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }
  
  if (amount > entry.amount) {
    showFloatingNotification(`จำนวนเงินเกินรายการถอน (สามารถคืนได้สูงสุด ${formatNumber(entry.amount)} บาท)`, 'danger');
    return;
  }
  
  entry.amount -= amount;
  rentGoalData.saved += amount;
  
  if (entry.amount <= 0.01) {
    rentGoalData.history = rentGoalData.history.filter(h => h.id !== entryId);
  }
  
  saveRentGoal();
  renderRentGoalPage();
  showFloatingNotification(`✓ คืนเงิน ${formatNumber(amount)} บาท สำเร็จ`, 'success');
}

function renderCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  
  const monthNames = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 
                      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  setText('calendarCurrentMonth', `${monthNames[month]} ${year + 543}`);
  setText('calendarToday', `${today} ${monthNames[month]} ${year + 543}`);
  
  const daysPassed = today - 1;
  const daysRemaining = daysInMonth - today;
  
  setText('daysPassed', daysPassed);
  setText('daysRemaining', daysRemaining);
  
  const remaining = Math.max(0, rentGoalData.goal - rentGoalData.saved);
  const dailyGoal = daysRemaining > 0 ? remaining / daysRemaining : 0;
  setText('dailyGoal', formatNumber(dailyGoal));
  
  const calendarBody = getEl('calendarBody');
  if (!calendarBody) return;
  
  let html = '';
  let day = 1;
  
  for (let week = 0; week < 6; week++) {
    html += '<tr>';
    
    for (let weekday = 0; weekday < 7; weekday++) {
      if ((week === 0 && weekday < firstDay) || day > daysInMonth) {
        html += '<td class="text-muted" style="background-color: #f8f9fa;">-</td>';
      } else {
        let cellClass = '';
        let bgColor = '';
        let textColor = 'text-dark';
        
        if (day === today) {
          cellClass = 'fw-bold';
          bgColor = '#0d6efd';
          textColor = 'text-white';
        } else if (day < today) {
          bgColor = '#198754';
          textColor = 'text-white';
        } else {
          bgColor = '#e9ecef';
        }
        
        const currentDay = day;
        html += `<td class="${cellClass} ${textColor}" style="background-color: ${bgColor}; padding: 8px; cursor: pointer;" onclick="showDayDeposits(${currentDay}, ${month}, ${year})">${day}</td>`;
        day++;
      }
    }
    
    html += '</tr>';
    
    if (day > daysInMonth) {
      break;
    }
  }
  
  setHTML('calendarBody', html);
}

function checkTodayGoal() {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysRemaining = daysInMonth - now.getDate();
  
  const remaining = Math.max(0, rentGoalData.goal - rentGoalData.saved);
  const dailyGoal = daysRemaining > 0 ? remaining / daysRemaining : 0;
  
  const todayEntries = rentGoalData.history.filter(entry => {
    const entryDate = entry.date.split('T')[0];
    return entryDate === today;
  });
  const todayAmount = todayEntries.reduce((sum, entry) => sum + entry.amount, 0);
  
  const todayStatus = getEl('todayStatus');
  if (!todayStatus) return;
  
  if (todayAmount >= dailyGoal && dailyGoal > 0) {
    todayStatus.className = 'alert alert-success mb-2';
    setText('todayStatusText', 'เก็บครบเป้าแล้ว!');
    setHTML('todayStatusIcon', '<span class="badge bg-success fs-5">✓</span>');
    setText('todayAmount', formatNumber(todayAmount));
    todayStatus.style.display = 'block';
  } else if (todayAmount > 0) {
    todayStatus.className = 'alert alert-warning mb-2';
    setText('todayStatusText', `เก็บได้ ${formatNumber(todayAmount)} / ${formatNumber(dailyGoal)} บาท`);
    setHTML('todayStatusIcon', '<span class="badge bg-warning">⏱️</span>');
    setText('todayAmount', formatNumber(todayAmount));
    todayStatus.style.display = 'block';
  } else if (dailyGoal > 0) {
    todayStatus.className = 'alert alert-info mb-2';
    setText('todayStatusText', 'ยังไม่ได้เก็บเงินวันนี้');
    setHTML('todayStatusIcon', '<span class="badge bg-secondary">-</span>');
    setText('todayAmount', '0');
    todayStatus.style.display = 'block';
  } else {
    todayStatus.style.display = 'none';
  }
}

function editRentEntry(id) {
  const entry = rentGoalData.history.find(h => h.id === id);
  if (!entry) return;
  
  const newAmount = prompt(`แก้ไขจำนวนเงิน (ปัจจุบัน: ${formatNumber(entry.amount)} บาท):`, entry.amount);
  if (newAmount === null) return;
  
  const amount = parseFloat(newAmount);
  if (isNaN(amount) || amount <= 0) {
    showFloatingNotification('กรุณาระบุจำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }
  
  const newNote = prompt(`แก้ไขหมายเหตุ (ปัจจุบัน: ${entry.note}):`, entry.note);
  if (newNote === null) return;
  
  const oldAmount = entry.amount;
  entry.amount = amount;
  entry.note = newNote;
  
  rentGoalData.saved = rentGoalData.saved - oldAmount + amount;
  
  saveRentGoal();
  renderRentGoalPage();
  showFloatingNotification('✓ แก้ไขรายการสำเร็จ', 'success');
}

function showDayDeposits(day, month, year) {
  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  
  const monthNames = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 
                      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  
  const dayEntries = rentGoalData.history.filter(entry => {
    const entryDate = entry.date.split('T')[0];
    return entryDate === dateStr;
  });
  const totalAmount = dayEntries.reduce((sum, entry) => sum + entry.amount, 0);
  
  const dateDisplay = `${day} ${monthNames[month]} ${year + 543}`;
  
  let message = `<div style="text-align: center;">
    <h5 style="color: #0d6efd; margin-bottom: 15px;">📅 ${dateDisplay}</h5>`;
  
  if (dayEntries.length === 0) {
    message += `<div style="padding: 20px;">
      <div style="font-size: 3rem; margin-bottom: 10px;">💰</div>
      <p style="color: #6c757d; margin: 0;">ยังไม่มีการฝากเงินในวันนี้</p>
    </div>`;
  } else {
    message += `<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 10px; margin-bottom: 15px;">
      <div style="color: white; font-size: 2rem; margin-bottom: 5px;">${formatNumber(totalAmount)}</div>
      <div style="color: rgba(255,255,255,0.9); font-size: 0.9rem;">บาท</div>
    </div>`;
    
    message += `<div style="text-align: left; max-height: 300px; overflow-y: auto;">
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f8f9fa; border-bottom: 2px solid #dee2e6;">
            <th style="padding: 10px; text-align: left;">เวลา</th>
            <th style="padding: 10px; text-align: left;">หมายเหตุ</th>
            <th style="padding: 10px; text-align: right;">จำนวนเงิน</th>
          </tr>
        </thead>
        <tbody>`;
    
    dayEntries.forEach((entry, index) => {
      const entryDate = new Date(entry.date);
      const time = entryDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      const bgColor = index % 2 === 0 ? '#ffffff' : '#f8f9fa';
      
      message += `<tr style="background: ${bgColor}; border-bottom: 1px solid #e9ecef;">
        <td style="padding: 10px;">${time}</td>
        <td style="padding: 10px;">${entry.note || '-'}</td>
        <td style="padding: 10px; text-align: right; color: #198754; font-weight: bold;">+${formatNumber(entry.amount)}</td>
      </tr>`;
    });
    
    message += `</tbody>
      </table>
    </div>`;
    
    message += `<div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #dee2e6;">
      <small style="color: #6c757d;">รวมทั้งหมด ${dayEntries.length} รายการ</small>
    </div>`;
  }
  
  message += `</div>`;
  
  showFloatingConfirm(message, null, null);
}

let financeChart = null;

function showFinanceChart(type) {
  const canvas = document.getElementById('financeChart');
  if (!canvas) {
    console.error('Canvas element not found');
    return;
  }
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    console.error('Could not get canvas context');
    return;
  }
  
  if (typeof Chart === 'undefined') {
    console.error('Chart.js is not loaded');
    showFloatingNotification('กราฟไม่สามารถโหลดได้ กรุณารีเฟรชหน้า', 'danger');
    return;
  }
  
  const chartInfo = document.getElementById('chartInfo');
  
  let data = [];
  let labels = [];
  let chartTitle = '';
  let chartColor = '';
  
  if (type === 'water') {
    chartTitle = '💧 เงินน้ำ';
    chartColor = 'rgba(23, 162, 184, 0.8)';
    const transactions = accounts.water.transactions || [];
    
    transactions.forEach((t, index) => {
      const date = new Date(t.timestamp);
      let dayLabel = 'วันนี้';
      if (!isNaN(date.getTime())) {
        dayLabel = `${date.getDate()}/${date.getMonth() + 1}`;
      }
      labels.push(dayLabel);
      const balanceValue = t.balanceAfter !== undefined ? t.balanceAfter : (t.balance || 0);
      data.push(balanceValue);
    });
    
    if (data.length === 0 || Math.max(...data) === 0) {
      labels = ['วันนี้'];
      data = [accounts.water.balance || 0];
    }
    
  } else if (type === 'shrimp') {
    chartTitle = '🦐 เงินกุ้ง';
    chartColor = 'rgba(255, 193, 7, 0.8)';
    const transactions = accounts.shrimp.transactions || [];
    
    transactions.forEach((t, index) => {
      const date = new Date(t.timestamp);
      let dayLabel = 'วันนี้';
      if (!isNaN(date.getTime())) {
        dayLabel = `${date.getDate()}/${date.getMonth() + 1}`;
      }
      labels.push(dayLabel);
      const balanceValue = t.balanceAfter !== undefined ? t.balanceAfter : (t.balance || 0);
      data.push(balanceValue);
    });
    
    if (data.length === 0 || Math.max(...data) === 0) {
      labels = ['วันนี้'];
      data = [accounts.shrimp.balance || 0];
    }
    
  } else if (type === 'rent') {
    chartTitle = '🏠 ค่าที่';
    chartColor = 'rgba(13, 110, 253, 0.8)';
    const history = rentGoalData.history || [];
    
    let cumulativeAmount = 0;
    history.forEach((entry, index) => {
      const date = new Date(entry.date);
      let dayLabel = 'วันนี้';
      if (!isNaN(date.getTime())) {
        dayLabel = `${date.getDate()}/${date.getMonth() + 1}`;
      }
      cumulativeAmount += entry.amount;
      labels.push(dayLabel);
      data.push(cumulativeAmount);
    });
    
    if (data.length === 0) {
      labels = ['วันนี้'];
      data = [rentGoalData.saved || 0];
    }
  }
  
  if (financeChart) {
    financeChart.destroy();
  }
  
  const maxValue = Math.max(...data, 5000);
  const suggestedMax = Math.ceil(maxValue / 1000) * 1000;
  
  financeChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: chartTitle,
        data: data,
        borderColor: chartColor,
        backgroundColor: chartColor.replace('0.8', '0.2'),
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: chartColor,
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            font: {
              family: 'Kanit',
              size: 14
            }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleFont: {
            family: 'Kanit',
            size: 14
          },
          bodyFont: {
            family: 'Kanit',
            size: 13
          },
          padding: 12,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return 'ยอดเงิน: ' + formatNumber(context.parsed.y) + ' บาท';
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: suggestedMax,
          ticks: {
            font: {
              family: 'Kanit',
              size: 12
            },
            callback: function(value) {
              return formatNumber(value);
            }
          },
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        x: {
          ticks: {
            font: {
              family: 'Kanit',
              size: 11
            },
            maxRotation: 45,
            minRotation: 0
          },
          grid: {
            display: false
          }
        }
      }
    }
  });
  
  const totalAmount = data.length > 0 ? data[data.length - 1] : 0;
  chartInfo.innerHTML = `<small>ยอดปัจจุบัน: <strong>${formatNumber(totalAmount)}</strong> บาท | ข้อมูลทั้งหมด: <strong>${data.length}</strong> รายการ</small>`;
}

function showShrimpStockInfo() {
  const shrimpAccount = accounts.shrimp || {};
  const stockItems = shrimpAccount.stockItems || [];
  
  let totalStockCapital = 0;
  let totalStockProfit = 0;
  let totalStockValue = 0;
  let remainingKg = 0;
  
  stockItems.forEach(stock => {
    const kgLeft = stock.kg - (stock.soldKg || 0);
    if (kgLeft > 0) {
      const capitalForRemaining = kgLeft * stock.costPerKg;
      const valueForRemaining = kgLeft * stock.pricePerKg;
      const profitForRemaining = valueForRemaining - capitalForRemaining;
      
      totalStockCapital += capitalForRemaining;
      totalStockValue += valueForRemaining;
      totalStockProfit += profitForRemaining;
      remainingKg += kgLeft;
    }
  });
  
  setText('modalStockTotal', formatNumber(totalStockValue));
  setText('modalStockCapital', formatNumber(totalStockCapital));
  setText('modalStockProfit', formatNumber(totalStockProfit));
  setText('modalStockKg', formatKg(remainingKg));
  
  const modal = getEl('shrimpStockInfoModal');
  if (modal) {
    modal.classList.add('show');
  }
}

function closeShrimpStockInfoModal() {
  const modal = getEl('shrimpStockInfoModal');
  if (modal) {
    modal.classList.remove('show');
  }
}
