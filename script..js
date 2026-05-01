/* app.js - Expense Tracker
   Features:
   - Add / Edit / Delete
   - Filter by category
   - Search
   - Sort by date and amount
   - Persist to localStorage
   - Shows total amount
*/

(() => {
  // ---------- Config ----------
  const LS_KEY = 'expenses_v1';

  // ---------- Selectors ----------
  const form = document.getElementById('expense-info');
  const nameInput = document.querySelector('.expense-name');
  const amountInput = document.querySelector('.expense-amount');
  const categoryInput = document.getElementById('expense-category');
  const dateInput = document.querySelector('.expense-date');
  const expenseListTbody = document.getElementById('expense-list');
  const totalAmountSpan = document.getElementById('total-amount');
  const filterSelect = document.getElementById('category'); // filter dropdown

  // Optional controls (may not exist in simple HTML)
  const searchInput = document.getElementById('search');
  const sortDateBtn = document.getElementById('sort-date');
  const sortAmountBtn = document.getElementById('sort-amount');
  const clearAllBtn = document.getElementById('clear-all');

  // ---------- State ----------
  let expenses = []; // array of expense objects { id, name, amount, category, dateISO }
  let editId = null; // when editing, id of expense
  let sortState = { key: null, dir: 1 }; // dir: 1 ascending, -1 descending

  // ---------- Utilities ----------
  const moneyFmt = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  // If you'd prefer local currency: new Intl.NumberFormat('en-NG', { style:'currency', currency:'NGN' })

  function saveToStorage() {
    localStorage.setItem(LS_KEY, JSON.stringify(expenses));
  }

  function loadFromStorage() {
    const raw = localStorage.getItem(LS_KEY);
    try {
      expenses = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Could not parse expenses from localStorage', e);
      expenses = [];
    }
  }

  function uid() {
    // simple unique id
    return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  }

  function formatDateForDisplay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  }

  // ---------- Rendering ----------
  function calculateTotal(list) {
    // careful arithmetic: add as numbers
    return list.reduce((s, it) => s + Number(it.amount || 0), 0);
  }

  function applyFiltersAndSort(data) {
    let out = data.slice();

    // Filter by category
    const cat = filterSelect ? filterSelect.value : 'All';
    if (cat && cat !== 'All') {
      out = out.filter(e => e.category === cat);
    }

    // Search
    if (searchInput && searchInput.value.trim()) {
      const q = searchInput.value.trim().toLowerCase();
      out = out.filter(e =>
        (e.name || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortState.key) {
      out.sort((a, b) => {
        let A = a[sortState.key], B = b[sortState.key];
        if (sortState.key === 'amount') {
          A = Number(A); B = Number(B);
        } else if (sortState.key === 'dateISO') {
          A = new Date(A).getTime();
          B = new Date(B).getTime();
        } else {
          A = String(A || '').toLowerCase();
          B = String(B || '').toLowerCase();
        }
        if (A < B) return -1 * sortState.dir;
        if (A > B) return 1 * sortState.dir;
        return 0;
      });
    }

    return out;
  }

  function render() {
    // prepare data to display
    const visible = applyFiltersAndSort(expenses);

    // Render rows
    expenseListTbody.innerHTML = ''; // clear
    const frag = document.createDocumentFragment();
    visible.forEach(exp => {
      const tr = document.createElement('tr');

      const tdName = document.createElement('td');
      tdName.textContent = exp.name;
      tr.appendChild(tdName);

      const tdAmount = document.createElement('td');
      tdAmount.textContent = moneyFmt.format(Number(exp.amount || 0));
      tr.appendChild(tdAmount);

      const tdCategory = document.createElement('td');
      tdCategory.textContent = exp.category;
      tr.appendChild(tdCategory);

      const tdDate = document.createElement('td');
      tdDate.textContent = formatDateForDisplay(exp.dateISO);
      tr.appendChild(tdDate);

      const tdAction = document.createElement('td');
      // Edit button
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.id = exp.id;
      editBtn.classList.add('action-edit');
      // Delete button
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Delete';
      delBtn.dataset.action = 'delete';
      delBtn.dataset.id = exp.id;
      delBtn.classList.add('action-delete');

      tdAction.appendChild(editBtn);
      tdAction.appendChild(document.createTextNode(' '));
      tdAction.appendChild(delBtn);

      tr.appendChild(tdAction);
      frag.appendChild(tr);
    });
    expenseListTbody.appendChild(frag);

    // Render totals (use visible or overall? We'll show visible total)
    const total = calculateTotal(visible);
    totalAmountSpan.textContent = moneyFmt.format(total);
  }

  // ---------- CRUD ----------
  function addExpense({ name, amount, category, dateISO }) {
    const newExpense = {
      id: uid(),
      name: name.trim(),
      amount: Number(amount),
      category,
      dateISO
    };
    expenses.push(newExpense);
    saveToStorage();
    render();
  }

  function updateExpense(id, { name, amount, category, dateISO }) {
    const idx = expenses.findIndex(e => e.id === id);
    if (idx === -1) return;
    expenses[idx] = { ...expenses[idx], name: name.trim(), amount: Number(amount), category, dateISO };
    saveToStorage();
    render();
  }

  function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    saveToStorage();
    render();
  }

  function clearAllExpenses() {
    if (!confirm('Clear all expenses? This cannot be undone.')) return;
    expenses = [];
    saveToStorage();
    render();
  }

  // ---------- Handlers ----------
  function handleFormSubmit(e) {
    e.preventDefault();

    const name = nameInput.value.trim();
    const amount = amountInput.value;
    const category = categoryInput ? categoryInput.value : '';
    const dateISO = dateInput.value ? new Date(dateInput.value).toISOString() : '';

    // validation
    

    if (!name) {
      alert('Please enter an expense name.');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert('Please enter a valid amount greater than 0.');
      return;
    }
    console.log('Category selected:', category);
    if (!category) {
      alert('Please choose a category.');
      return;
    }
    if (!dateISO) {
      alert('Please choose a date.');
      return;
    }

    if (editId) {
      updateExpense(editId, { name, amount, category, dateISO });
      // reset edit state
      editId = null;
      form.querySelector('button[type="submit"]').textContent = 'Add Expense';
    } else {
      addExpense({ name, amount, category, dateISO });
    }

    form.reset();
  }

  function handleActionClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'edit') {
      const exp = expenses.find(x => x.id === id);
      if (!exp) return;
      // populate form with values
      nameInput.value = exp.name;
      amountInput.value = exp.amount;
      if (categoryInput) categoryInput.value = exp.category;
      if (dateInput) {
        // dateInput expects yyyy-mm-dd
        const d = new Date(exp.dateISO);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        dateInput.value = `${yyyy}-${mm}-${dd}`;
      }
      editId = id;
      form.querySelector('button[type="submit"]').textContent = 'Update Expense';
      // scroll to form in case user is editing from below
      nameInput.focus();
    } else if (action === 'delete') {
      if (confirm('Delete this expense?')) {
        deleteExpense(id);
      }
    }
  }

  // Filter & search & sorting handlers
  function handleFilterChange() {
    render();
  }
  function handleSearchInput() {
    render();
  }
  function toggleSort(key) {
    if (sortState.key === key) {
      sortState.dir *= -1;
    } else {
      sortState.key = key;
      sortState.dir = 1;
    }
    render();
  }

  // ---------- Initialization ----------
  function init() {
    loadFromStorage();
    render();

    // events
    if (form) form.addEventListener('submit', handleFormSubmit);
    if (expenseListTbody) expenseListTbody.addEventListener('click', handleActionClick);
    if (filterSelect) filterSelect.addEventListener('change', handleFilterChange);
    if (searchInput) searchInput.addEventListener('input', handleSearchInput);
    if (sortDateBtn) sortDateBtn.addEventListener('click', () => toggleSort('dateISO'));
    if (sortAmountBtn) sortAmountBtn.addEventListener('click', () => toggleSort('amount'));
    if (clearAllBtn) clearAllBtn.addEventListener('click', clearAllExpenses);
  }

  // run
  init();

})();
