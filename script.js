'use strict';

// ============================================================================
// Constants & State
// ============================================================================
const STORAGE_KEYS = {
  TRANSACTIONS: 'expense_tracker_transactions_v1',
  THEME: 'expense_tracker_theme_v1',
  CURRENCY: 'expense_tracker_currency_v1',
};

const EXCHANGE_API_URL = 'https://open.er-api.com/v6/latest/USD';

let transactions = [];
let editingId = null;
let exchangeRates = null;

// ============================================================================
// DOM Elements
// ============================================================================
const form = document.getElementById('transaction-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');

const totalIncomeEl = document.getElementById('total-income');
const totalExpensesEl = document.getElementById('total-expenses');
const netBalanceEl = document.getElementById('net-balance');
const convertedBalanceEl = document.getElementById('converted-balance');

const transactionListEl = document.getElementById('transaction-list');
const emptyStateEl = document.getElementById('empty-state');
const transactionCountEl = document.getElementById('transaction-count');

const searchInput = document.getElementById('search-input');
const filterTypeSelect = document.getElementById('filter-type');
const filterCategorySelect = document.getElementById('filter-category');

const categoryChartEl = document.getElementById('category-chart');
const breakdownTotalEl = document.getElementById('breakdown-total');

const themeToggleBtn = document.getElementById('theme-toggle-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const targetCurrencySelect = document.getElementById('target-currency');

// ============================================================================
// Formatting & Utility Helpers
// ============================================================================
const formatCurrency = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const getTodayISO = () => new Date().toISOString().split('T')[0];

const generateId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

// ============================================================================
// Persistence (localStorage)
// ============================================================================
const loadTransactions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveTransactions = (items) => {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(items));
};

// ============================================================================
// Theme Management
// ============================================================================
const applyTheme = (theme) => {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  themeToggleBtn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  themeToggleBtn.setAttribute('aria-pressed', String(isDark));
};

const toggleTheme = () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem(STORAGE_KEYS.THEME, next);
  applyTheme(next);
};

// ============================================================================
// Currency Exchange Rate (fetch + async/await)
// ============================================================================
const fetchExchangeRates = async () => {
  try {
    const response = await fetch(EXCHANGE_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (data && data.rates) {
      exchangeRates = data.rates;
      updateConvertedBalance();
    }
  } catch {
    convertedBalanceEl.textContent = 'Rate unavailable';
  }
};

const calculateTotals = (items) =>
  items.reduce(
    (acc, { type, amount }) => {
      if (type === 'income') {
        acc.income += amount;
      } else {
        acc.expense += amount;
      }
      return acc;
    },
    { income: 0, expense: 0 }
  );

const updateConvertedBalance = () => {
  const { income, expense } = calculateTotals(transactions);
  const balance = income - expense;
  const targetCurrency = targetCurrencySelect.value;

  if (!exchangeRates || !exchangeRates[targetCurrency]) {
    convertedBalanceEl.textContent = 'Rate unavailable';
    return;
  }

  const converted = balance * exchangeRates[targetCurrency];
  convertedBalanceEl.textContent = `≈ ${formatCurrency(converted, targetCurrency)}`;
};

// ============================================================================
// Validation
// ============================================================================
const setFieldError = (inputEl, errorId, message) => {
  const errorEl = document.getElementById(errorId);
  errorEl.textContent = message;
  inputEl.classList.toggle('input-invalid', Boolean(message));
};

const clearAllErrors = () => {
  setFieldError(descriptionInput, 'description-error', '');
  setFieldError(amountInput, 'amount-error', '');
  setFieldError(typeInput, 'type-error', '');
  setFieldError(categoryInput, 'category-error', '');
  setFieldError(dateInput, 'date-error', '');
};

const validateForm = () => {
  clearAllErrors();
  let isValid = true;

  const description = descriptionInput.value.trim();
  const amount = Number.parseFloat(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description) {
    setFieldError(descriptionInput, 'description-error', 'Please enter a description.');
    isValid = false;
  }

  if (Number.isNaN(amount) || amount <= 0) {
    setFieldError(amountInput, 'amount-error', 'Amount must be a positive number.');
    isValid = false;
  }

  if (type !== 'income' && type !== 'expense') {
    setFieldError(typeInput, 'type-error', 'Please select a valid type.');
    isValid = false;
  }

  if (!category) {
    setFieldError(categoryInput, 'category-error', 'Please select a category.');
    isValid = false;
  }

  if (!date) {
    setFieldError(dateInput, 'date-error', 'Please choose a date.');
    isValid = false;
  }

  return isValid
    ? { description, amount: Math.round(amount * 100) / 100, type, category, date }
    : null;
};

// ============================================================================
// Rendering Functions
// ============================================================================
const renderSummary = () => {
  const { income, expense } = calculateTotals(transactions);
  const balance = income - expense;

  totalIncomeEl.textContent = formatCurrency(income);
  totalExpensesEl.textContent = formatCurrency(expense);
  netBalanceEl.textContent = formatCurrency(balance);
  updateConvertedBalance();
};

const populateCategoryFilter = () => {
  const previousValue = filterCategorySelect.value;
  const categories = [...new Set(transactions.map((tx) => tx.category))].sort();

  filterCategorySelect.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach((cat) => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    filterCategorySelect.appendChild(option);
  });

  if (categories.includes(previousValue)) {
    filterCategorySelect.value = previousValue;
  }
};

const renderCategoryChart = () => {
  const expenses = transactions.filter(({ type }) => type === 'expense');
  categoryChartEl.innerHTML = '';

  if (expenses.length === 0) {
    breakdownTotalEl.textContent = '';
    const msg = document.createElement('p');
    msg.className = 'empty-chart-msg';
    msg.textContent = 'Add an expense to see category distribution.';
    categoryChartEl.appendChild(msg);
    return;
  }

  const totalExpense = expenses.reduce((sum, { amount }) => sum + amount, 0);
  breakdownTotalEl.textContent = `Total: ${formatCurrency(totalExpense)}`;

  const byCategory = expenses.reduce((acc, { category, amount }) => {
    acc[category] = (acc[category] || 0) + amount;
    return acc;
  }, {});

  const sortedCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  sortedCategories.forEach(([category, amount]) => {
    const percentage = Math.round((amount / totalExpense) * 100);

    const row = document.createElement('div');
    row.className = 'chart-row';

    const meta = document.createElement('div');
    meta.className = 'chart-meta';

    const label = document.createElement('span');
    label.className = 'chart-category';
    label.textContent = `${category} (${percentage}%)`;

    const value = document.createElement('span');
    value.className = 'chart-amount';
    value.textContent = formatCurrency(amount);

    const track = document.createElement('div');
    track.className = 'chart-track';

    const fill = document.createElement('div');
    fill.className = 'chart-fill';
    fill.style.width = `${percentage}%`;

    meta.append(label, value);
    track.appendChild(fill);
    row.append(meta, track);
    categoryChartEl.appendChild(row);
  });
};

const getFilteredTransactions = () => {
  const query = searchInput.value.trim().toLowerCase();
  const typeFilter = filterTypeSelect.value;
  const categoryFilter = filterCategorySelect.value;

  return transactions
    .filter(({ description, type, category }) => {
      const matchesQuery = !query || description.toLowerCase().includes(query);
      const matchesType = typeFilter === 'all' || type === typeFilter;
      const matchesCategory = categoryFilter === 'all' || category === categoryFilter;
      return matchesQuery && matchesType && matchesCategory;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};

const createTransactionElement = ({ id, description, amount, type, category, date }) => {
  const li = document.createElement('li');
  li.className = `transaction-item ${type === 'income' ? 'is-income' : 'is-expense'}`;

  const mainDiv = document.createElement('div');
  mainDiv.className = 'tx-main';

  const titleEl = document.createElement('span');
  titleEl.className = 'tx-title';
  titleEl.textContent = description;

  const detailsEl = document.createElement('div');
  detailsEl.className = 'tx-details';

  const catBadge = document.createElement('span');
  catBadge.className = 'tx-badge';
  catBadge.textContent = category;

  const dateEl = document.createElement('time');
  dateEl.dateTime = date;
  dateEl.textContent = date;

  detailsEl.append(catBadge, dateEl);
  mainDiv.append(titleEl, detailsEl);

  const rightDiv = document.createElement('div');
  rightDiv.className = 'tx-right';

  const amountEl = document.createElement('span');
  amountEl.className = `tx-amount ${type}`;
  const sign = type === 'income' ? '+' : '-';
  amountEl.textContent = `${sign}${formatCurrency(amount)}`;

  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'tx-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn-icon';
  editBtn.textContent = 'Edit';
  editBtn.setAttribute('aria-label', `Edit ${description}`);
  editBtn.addEventListener('click', () => startEditTransaction(id));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-icon delete';
  deleteBtn.textContent = 'Delete';
  deleteBtn.setAttribute('aria-label', `Delete ${description}`);
  deleteBtn.addEventListener('click', () => deleteTransaction(id));

  actionsDiv.append(editBtn, deleteBtn);
  rightDiv.append(amountEl, actionsDiv);
  li.append(mainDiv, rightDiv);

  return li;
};

const renderTransactions = () => {
  const filtered = getFilteredTransactions();
  transactionListEl.innerHTML = '';

  const totalCount = transactions.length;
  transactionCountEl.textContent =
    filtered.length === totalCount
      ? `${totalCount} ${totalCount === 1 ? 'entry' : 'entries'}`
      : `${filtered.length} of ${totalCount} entries`;

  if (filtered.length === 0) {
    emptyStateEl.classList.remove('hidden');
    const titleEl = emptyStateEl.querySelector('.empty-title');
    const subtitleEl = emptyStateEl.querySelector('.empty-subtitle');

    if (totalCount === 0) {
      titleEl.textContent = 'No transactions yet';
      subtitleEl.textContent = 'Use the form to record your first income or expense entry.';
    } else {
      titleEl.textContent = 'No matching transactions';
      subtitleEl.textContent = 'Try adjusting your search or filter criteria.';
    }
    return;
  }

  emptyStateEl.classList.add('hidden');
  const fragment = document.createDocumentFragment();
  filtered.forEach((tx) => fragment.appendChild(createTransactionElement(tx)));
  transactionListEl.appendChild(fragment);
};

const renderApp = () => {
  renderSummary();
  populateCategoryFilter();
  renderCategoryChart();
  renderTransactions();
};

// ============================================================================
// CRUD Actions
// ============================================================================
const resetFormState = () => {
  editingId = null;
  form.reset();
  dateInput.value = getTodayISO();
  formHeading.textContent = 'Add Transaction';
  submitBtn.textContent = 'Add Transaction';
  cancelEditBtn.classList.add('hidden');
  clearAllErrors();
};

const startEditTransaction = (id) => {
  const target = transactions.find((tx) => tx.id === id);
  if (!target) return;

  editingId = id;
  descriptionInput.value = target.description;
  amountInput.value = target.amount;
  typeInput.value = target.type;
  categoryInput.value = target.category;
  dateInput.value = target.date;

  formHeading.textContent = 'Edit Transaction';
  submitBtn.textContent = 'Save Changes';
  cancelEditBtn.classList.remove('hidden');
  clearAllErrors();
  descriptionInput.focus();
};

const deleteTransaction = (id) => {
  transactions = transactions.filter((tx) => tx.id !== id);
  if (editingId === id) {
    resetFormState();
  }
  saveTransactions(transactions);
  renderApp();
};

const handleFormSubmit = (event) => {
  event.preventDefault();
  const validated = validateForm();
  if (!validated) return;

  if (editingId) {
    transactions = transactions.map((tx) =>
      tx.id === editingId ? { ...tx, ...validated } : tx
    );
  } else {
    transactions = [{ id: generateId(), ...validated }, ...transactions];
  }

  saveTransactions(transactions);
  resetFormState();
  renderApp();
};

// ============================================================================
// CSV Export
// ============================================================================
const escapeCsvValue = (value) => {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const exportToCsv = () => {
  if (transactions.length === 0) {
    alert('There are no transactions to export.');
    return;
  }

  const headers = ['Date', 'Description', 'Type', 'Category', 'Amount (USD)'];
  const rows = transactions.map(({ date, description, type, category, amount }) =>
    [date, description, type, category, amount.toFixed(2)].map(escapeCsvValue).join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `transactions_${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ============================================================================
// Initialization
// ============================================================================
const init = () => {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  applyTheme(savedTheme);

  const savedCurrency = localStorage.getItem(STORAGE_KEYS.CURRENCY);
  if (savedCurrency) {
    targetCurrencySelect.value = savedCurrency;
  }

  transactions = loadTransactions();
  dateInput.value = getTodayISO();

  form.addEventListener('submit', handleFormSubmit);
  cancelEditBtn.addEventListener('click', resetFormState);

  searchInput.addEventListener('input', renderTransactions);
  filterTypeSelect.addEventListener('change', renderTransactions);
  filterCategorySelect.addEventListener('change', renderTransactions);

  themeToggleBtn.addEventListener('click', toggleTheme);
  exportCsvBtn.addEventListener('click', exportToCsv);

  targetCurrencySelect.addEventListener('change', () => {
    localStorage.setItem(STORAGE_KEYS.CURRENCY, targetCurrencySelect.value);
    updateConvertedBalance();
  });

  renderApp();
  fetchExchangeRates();
};

init();
