// ==========================================
// FinFlow — Application Logic & Engine
// ==========================================

// --- App State & Configurations ---
let state = {
    transactions: [],
    activeView: 'dashboard',
    editingId: null,
    deletingId: null,
    theme: 'dark',
    filters: {
        search: '',
        type: 'all',
        category: 'all',
        sortBy: 'date-desc'
    }
};

// Category details with corresponding color tokens and icon mappings
const CATEGORIES = {
    income: {
        Salary: { icon: 'briefcase', class: 'icon-salary' },
        Investment: { icon: 'trending-up', class: 'icon-investment' },
        Freelance: { icon: 'laptop', class: 'icon-freelance' },
        Gift: { icon: 'gift', class: 'icon-gift' },
        Others: { icon: 'more-horizontal', class: 'icon-others' }
    },
    expense: {
        'Food & Dining': { icon: 'utensils', class: 'icon-food', budget: 400 },
        'Rent & Housing': { icon: 'home', class: 'icon-housing', budget: 1200 },
        'Utilities': { icon: 'zap', class: 'icon-utilities', budget: 250 },
        'Transport': { icon: 'car', class: 'icon-transport', budget: 150 },
        'Entertainment': { icon: 'tv', class: 'icon-entertainment', budget: 200 },
        'Shopping': { icon: 'shopping-bag', class: 'icon-shopping', budget: 300 },
        'Healthcare': { icon: 'heart-pulse', class: 'icon-healthcare', budget: 150 },
        'Education': { icon: 'book-open', class: 'icon-education', budget: 100 },
        'Others': { icon: 'more-horizontal', class: 'icon-others', budget: 150 }
    }
};

// List of all monthly budgets
const BUDGETS = {};
Object.keys(CATEGORIES.expense).forEach(cat => {
    BUDGETS[cat] = CATEGORIES.expense[cat].budget;
});

// Chart.js instance tracking variables
let categoryChartInstance = null;
let trendChartInstance = null;

// --- Demo Data Generator (to seed a beautiful dashboard at start) ---
const DEMO_TRANSACTIONS = [
    { id: 't1', description: 'Monthly Salary', amount: 4500.00, type: 'income', category: 'Salary', date: '2026-07-01' },
    { id: 't2', description: 'Apartment Rent', amount: 1100.00, type: 'expense', category: 'Rent & Housing', date: '2026-07-02' },
    { id: 't3', description: 'Whole Foods Grocery', amount: 142.50, type: 'expense', category: 'Food & Dining', date: '2026-07-04' },
    { id: 't4', description: 'Freelance UI Design', amount: 850.00, type: 'income', category: 'Freelance', date: '2026-07-08' },
    { id: 't5', description: 'Electricity & Gas Bill', amount: 168.20, type: 'expense', category: 'Utilities', date: '2026-07-10' },
    { id: 't6', description: 'Sushi Dinner with Friends', amount: 84.00, type: 'expense', category: 'Food & Dining', date: '2026-07-12' },
    { id: 't7', description: 'Gas Station Refill', amount: 45.00, type: 'expense', category: 'Transport', date: '2026-07-14' },
    { id: 't8', description: 'Nordstrom Shopping', amount: 189.90, type: 'expense', category: 'Shopping', date: '2026-07-15' },
    { id: 't9', description: 'Netflix & Spotify Subs', amount: 24.99, type: 'expense', category: 'Entertainment', date: '2026-07-16' },
    { id: 't10', description: 'Pharmacy Medicines', amount: 35.50, type: 'expense', category: 'Healthcare', date: '2026-07-17' },
];

// --- Initializing Application ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Configuration
    const savedTheme = localStorage.getItem('finflow_theme');
    if (savedTheme) {
        state.theme = savedTheme;
        applyTheme(savedTheme);
    } else {
        applyTheme(state.theme);
    }

    // 2. Load transactions or seed demo transactions
    const savedTransactions = localStorage.getItem('finflow_transactions');
    if (savedTransactions) {
        try {
            state.transactions = JSON.parse(savedTransactions);
        } catch (e) {
            state.transactions = [...DEMO_TRANSACTIONS];
        }
    } else {
        state.transactions = [...DEMO_TRANSACTIONS];
        localStorage.setItem('finflow_transactions', JSON.stringify(state.transactions));
    }

    // Set today's date in form default
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    
    // Set Header Date
    updateHeaderDate();

    // 3. Register Event Listeners
    setupEventHandlers();

    // 4. Initial Category Populate
    populateFormCategories();
    populateFilterCategories();

    // 5. Initial Render
    refreshUI();
});

// --- UI Navigation & Rendering ---

function updateHeaderDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('en-US', options);
    document.getElementById('currentDate').textContent = dateStr;
}

// Switch between dashboard, transactions, and analytics views
function switchView(viewName) {
    state.activeView = viewName;
    
    // Update sidebar navigation elements
    document.querySelectorAll('.nav-item').forEach(item => {
        if (item.getAttribute('data-view') === viewName) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Update mobile navigation elements
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
        if (item.getAttribute('data-view') === viewName) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Update section display
    document.querySelectorAll('.view-section').forEach(section => {
        if (section.id === `${viewName}View`) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });

    // Sync title based on view
    const titleMap = {
        'dashboard': 'Overview',
        'transactions': 'Transaction Ledger',
        'analytics': 'Financial Analytics'
    };
    document.querySelector('.welcome-title').textContent = titleMap[viewName];

    // Trigger charts rendering/rebuilding if entering analytics
    if (viewName === 'analytics') {
        renderCharts();
    }
}

// Render dynamic elements
function refreshUI() {
    calculateSummaryStats();
    renderRecentTransactions();
    renderBudgetProgress();
    renderTransactionsTable();
    
    if (state.activeView === 'analytics') {
        renderCharts();
    }
    
    // Process icons
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Math calculation for total income, expenses, and savings metrics
function calculateSummaryStats() {
    let incomeSum = 0;
    let expenseSum = 0;

    state.transactions.forEach(t => {
        if (t.type === 'income') {
            incomeSum += parseFloat(t.amount);
        } else if (t.type === 'expense') {
            expenseSum += parseFloat(t.amount);
        }
    });

    const totalBalance = incomeSum - expenseSum;
    const savingsRatio = incomeSum > 0 ? ((incomeSum - expenseSum) / incomeSum) * 100 : 0;
    const savingsProgressVal = incomeSum > 0 ? Math.max(0, Math.min(100, savingsRatio)) : 0;

    // Format utility
    const formatCurrency = (val) => {
        const absVal = Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (val < 0 ? '-' : '') + '$' + absVal;
    };

    // Update summary labels
    document.getElementById('totalIncome').textContent = formatCurrency(incomeSum);
    document.getElementById('totalExpenses').textContent = formatCurrency(expenseSum);
    
    const balanceEl = document.getElementById('totalBalance');
    balanceEl.textContent = formatCurrency(totalBalance);
    
    // Adjust colors/text for positive/negative balance
    const balanceRatioEl = document.getElementById('balanceRatio');
    if (totalBalance >= 0) {
        balanceEl.className = 'card-value';
        balanceRatioEl.parentElement.className = 'card-meta success-text';
        balanceRatioEl.parentElement.innerHTML = `<i data-lucide="trending-up"></i> <span>${savingsRatio.toFixed(0)}% savings rate</span>`;
    } else {
        balanceEl.className = 'card-value text-danger';
        balanceRatioEl.parentElement.className = 'card-meta text-danger';
        balanceRatioEl.parentElement.innerHTML = `<i data-lucide="trending-down"></i> <span>Deficit budget</span>`;
    }

    // Update Savings & Progress Bar
    document.getElementById('netSavings').textContent = formatCurrency(totalBalance);
    const savingsProgressEl = document.getElementById('savingsProgress');
    savingsProgressEl.style.width = `${savingsProgressVal}%`;
    
    // Change progress color based on rate
    if (savingsProgressVal < 20) {
        savingsProgressEl.style.background = 'linear-gradient(to right, var(--danger), var(--warning))';
    } else if (savingsProgressVal < 40) {
        savingsProgressEl.style.background = 'linear-gradient(to right, var(--warning), var(--primary-accent))';
    } else {
        savingsProgressEl.style.background = 'linear-gradient(to right, var(--info), var(--primary-accent))';
    }
}

// Render recent 5 transactions on dashboard
function renderRecentTransactions() {
    const listEl = document.getElementById('recentTransactionList');
    listEl.innerHTML = '';

    // Sort by date newest first, take 5
    const recent = [...state.transactions]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    if (recent.length === 0) {
        listEl.innerHTML = '<li class="empty-state-text">No transactions recorded yet. Click "Add Transaction" to start.</li>';
        return;
    }

    recent.forEach(t => {
        const catConfig = CATEGORIES[t.type][t.category] || { icon: 'help-circle', class: 'icon-others' };
        const amountSign = t.type === 'income' ? '+' : '-';
        const amountClass = t.type === 'income' ? 'success-text' : 'text-danger';
        const formattedDate = new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        const li = document.createElement('li');
        li.className = 'transaction-item';
        li.innerHTML = `
            <div class="t-item-left">
                <div class="t-item-icon ${catConfig.class}">
                    <i data-lucide="${catConfig.icon}"></i>
                </div>
                <div class="t-item-details">
                    <span class="t-item-desc">${escapeHTML(t.description)}</span>
                    <span class="t-item-date-category">${formattedDate} &bull; ${t.category}</span>
                </div>
            </div>
            <span class="t-item-amount ${amountClass}">${amountSign}$${parseFloat(t.amount).toFixed(2)}</span>
        `;
        listEl.appendChild(li);
    });
}

// Render dynamic budgets and category trackers on dashboard
function renderBudgetProgress() {
    const container = document.getElementById('budgetProgressList');
    container.innerHTML = '';

    // Calculate sum of expenses per category
    const categoryExpenses = {};
    Object.keys(CATEGORIES.expense).forEach(cat => {
        categoryExpenses[cat] = 0;
    });

    state.transactions.forEach(t => {
        if (t.type === 'expense' && categoryExpenses[t.category] !== undefined) {
            categoryExpenses[t.category] += parseFloat(t.amount);
        }
    });

    // Render category status with progress bars
    Object.keys(CATEGORIES.expense).forEach(cat => {
        const spent = categoryExpenses[cat];
        const budget = BUDGETS[cat];
        const percentage = Math.min(100, (spent / budget) * 100);
        const catConfig = CATEGORIES.expense[cat];

        let progressClass = 'progress-fill';
        if (percentage >= 100) {
            progressClass += ' fill-danger';
        } else if (percentage >= 85) {
            progressClass += ' fill-warning';
        } else {
            // Map custom CSS classes based on category names
            const mapClass = {
                'Food & Dining': 'fill-food',
                'Rent & Housing': 'fill-housing',
                'Utilities': 'fill-utilities',
                'Entertainment': 'fill-entertainment',
                'Shopping': 'fill-shopping'
            };
            progressClass += ` ${mapClass[cat] || 'fill-others'}`;
        }

        const item = document.createElement('div');
        item.className = 'budget-item';
        item.innerHTML = `
            <div class="budget-label-row">
                <span>${cat}</span>
                <span class="budget-spend">$${spent.toFixed(0)} / $${budget}</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill ${progressClass}" style="width: ${percentage}%"></div>
            </div>
        `;
        container.appendChild(item);
    });
}

// Render all transactions table with sorting, searching, and filters
function renderTransactionsTable() {
    const tableBody = document.getElementById('transactionsTableBody');
    const emptyState = document.getElementById('tableEmptyState');
    tableBody.innerHTML = '';

    let filtered = [...state.transactions];

    // Search filter
    if (state.filters.search) {
        const query = state.filters.search.toLowerCase();
        filtered = filtered.filter(t => 
            t.description.toLowerCase().includes(query) ||
            t.category.toLowerCase().includes(query)
        );
    }

    // Type filter
    if (state.filters.type !== 'all') {
        filtered = filtered.filter(t => t.type === state.filters.type);
    }

    // Category filter
    if (state.filters.category !== 'all') {
        filtered = filtered.filter(t => t.category === state.filters.category);
    }

    // Sort operations
    filtered.sort((a, b) => {
        if (state.filters.sortBy === 'date-desc') {
            return new Date(b.date) - new Date(a.date);
        } else if (state.filters.sortBy === 'date-asc') {
            return new Date(a.date) - new Date(b.date);
        } else if (state.filters.sortBy === 'amount-desc') {
            return parseFloat(b.amount) - parseFloat(a.amount);
        } else if (state.filters.sortBy === 'amount-asc') {
            return parseFloat(a.amount) - parseFloat(b.amount);
        }
        return 0;
    });

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }

    filtered.forEach(t => {
        const formattedDate = new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${formattedDate}</td>
            <td><strong>${escapeHTML(t.description)}</strong></td>
            <td><span class="badge badge-category">${t.category}</span></td>
            <td>
                <span class="badge badge-${t.type === 'income' ? 'income' : 'expense'}">
                    ${t.type}
                </span>
            </td>
            <td class="${t.type === 'income' ? 'success-text' : 'text-danger'} font-weight-700">
                ${t.type === 'income' ? '+' : '-'}$${parseFloat(t.amount).toFixed(2)}
            </td>
            <td class="actions-column">
                <div class="actions-cell">
                    <button class="btn-icon btn-icon-edit" onclick="initiateEdit('${t.id}')" title="Edit">
                        <i data-lucide="edit-3"></i>
                    </button>
                    <button class="btn-icon btn-icon-delete" onclick="initiateDelete('${t.id}')" title="Delete">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });

    if (window.lucide) {
        lucide.createIcons();
    }
}

// Populate categories dropdown list inside Form
function populateFormCategories() {
    const categoryEl = document.getElementById('category');
    categoryEl.innerHTML = '';

    const selectedType = document.querySelector('input[name="transactionType"]:checked').value;
    const catList = Object.keys(CATEGORIES[selectedType]);

    catList.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryEl.appendChild(option);
    });
}

// Populate filters list categories dynamically based on selected type in filter panel
function populateFilterCategories() {
    const categoryFilter = document.getElementById('categoryFilter');
    const selectedType = state.filters.type;
    categoryFilter.innerHTML = '<option value="all">All Categories</option>';

    let list = [];
    if (selectedType === 'all') {
        list = [...Object.keys(CATEGORIES.income), ...Object.keys(CATEGORIES.expense)];
    } else {
        list = Object.keys(CATEGORIES[selectedType]);
    }

    // Deduplicate lists
    list = [...new Set(list)];

    list.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        if (state.filters.category === cat) {
            option.selected = true;
        }
        categoryFilter.appendChild(option);
    });
}

// --- Dynamic Charts Rendering ---

function renderCharts() {
    // Determine canvas settings based on theme
    const isDark = state.theme === 'dark';
    const textThemeColor = isDark ? '#94a3b8' : '#475569';
    const gridThemeColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';

    // 1. Doughnut Chart: Expenses breakdown
    const categoryExpenses = {};
    state.transactions.forEach(t => {
        if (t.type === 'expense') {
            categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + parseFloat(t.amount);
        }
    });

    const doughnutLabels = Object.keys(categoryExpenses);
    const doughnutData = Object.values(categoryExpenses);

    // Chart.js Color mapping for categories
    const categoryColors = {
        'Food & Dining': '#f97316',
        'Rent & Housing': '#8b5cf6',
        'Utilities': '#0ea5e9',
        'Transport': '#eab308',
        'Entertainment': '#ec4899',
        'Shopping': '#a855f7',
        'Healthcare': '#ef4444',
        'Education': '#3b82f6',
        'Others': '#64748b'
    };
    const doughnutColors = doughnutLabels.map(label => categoryColors[label] || '#64748b');

    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }

    const ctx1 = document.getElementById('categoryChart').getContext('2d');
    
    if (doughnutData.length === 0) {
        // Render simple chart replacement text
        ctx1.clearRect(0, 0, ctx1.canvas.width, ctx1.canvas.height);
        ctx1.fillStyle = textThemeColor;
        ctx1.font = '14px Plus Jakarta Sans';
        ctx1.textAlign = 'center';
        ctx1.fillText('No expenses found to chart.', ctx1.canvas.width / 2, ctx1.canvas.height / 2);
    } else {
        categoryChartInstance = new Chart(ctx1, {
            type: 'doughnut',
            data: {
                labels: doughnutLabels,
                datasets: [{
                    data: doughnutData,
                    backgroundColor: doughnutColors,
                    borderWidth: isDark ? 2 : 1,
                    borderColor: isDark ? '#141b2d' : '#ffffff',
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: textThemeColor,
                            font: { family: 'Plus Jakarta Sans', size: 12, weight: '500' },
                            boxWidth: 12
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return ` ${context.label}: $${context.raw.toFixed(2)}`;
                            }
                        }
                    }
                },
                cutout: '70%'
            }
        });
    }

    // 2. Bar Chart: Income vs Expenses trend by month
    // Map dates to Month index strings (e.g., '2026-07')
    const monthlySummary = {};
    
    // Sort transactions chronologically
    const sorted = [...state.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sorted.forEach(t => {
        const monthLabel = new Date(t.date).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        if (!monthlySummary[monthLabel]) {
            monthlySummary[monthLabel] = { income: 0, expense: 0 };
        }
        monthlySummary[monthLabel][t.type] += parseFloat(t.amount);
    });

    const barLabels = Object.keys(monthlySummary);
    const barIncomeData = barLabels.map(lbl => monthlySummary[lbl].income);
    const barExpenseData = barLabels.map(lbl => monthlySummary[lbl].expense);

    if (trendChartInstance) {
        trendChartInstance.destroy();
    }

    const ctx2 = document.getElementById('trendChart').getContext('2d');
    
    if (barLabels.length === 0) {
        ctx2.clearRect(0, 0, ctx2.canvas.width, ctx2.canvas.height);
        ctx2.fillStyle = textThemeColor;
        ctx2.font = '14px Plus Jakarta Sans';
        ctx2.textAlign = 'center';
        ctx2.fillText('No transaction trend data found.', ctx2.canvas.width / 2, ctx2.canvas.height / 2);
    } else {
        trendChartInstance = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: barLabels,
                datasets: [
                    {
                        label: 'Income',
                        data: barIncomeData,
                        backgroundColor: 'rgba(16, 185, 129, 0.85)',
                        borderRadius: 6
                    },
                    {
                        label: 'Expenses',
                        data: barExpenseData,
                        backgroundColor: 'rgba(244, 63, 94, 0.85)',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: textThemeColor,
                            font: { family: 'Plus Jakarta Sans', weight: '600' }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: textThemeColor, font: { family: 'Plus Jakarta Sans' } }
                    },
                    y: {
                        grid: { color: gridThemeColor },
                        ticks: { color: textThemeColor, font: { family: 'Plus Jakarta Sans' } }
                    }
                }
            }
        });
    }

    // 3. Render AI Insights
    generateAIInsights();
}

// Generate dynamic AI Insights based on transactions array
function generateAIInsights() {
    const container = document.getElementById('insightsContent');
    container.innerHTML = '';

    const list = document.createElement('ul');

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryTotals = {};

    state.transactions.forEach(t => {
        if (t.type === 'income') {
            totalIncome += parseFloat(t.amount);
        } else if (t.type === 'expense') {
            totalExpense += parseFloat(t.amount);
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
        }
    });

    const balance = totalIncome - totalExpense;

    // Guard state
    if (state.transactions.length === 0) {
        container.innerHTML = '<p class="text-muted">Generate more transactions to activate insights engine.</p>';
        return;
    }

    // Insight 1: Net flow summary
    const flowItem = document.createElement('li');
    if (balance > 0) {
        flowItem.innerHTML = `<i data-lucide="check-circle-2" class="insight-item-positive"></i>
            <span>Your cash flow is healthy and <strong>positive</strong>. You saved <strong>$${balance.toFixed(2)}</strong> this period. Keep it up!</span>`;
    } else if (balance < 0) {
        flowItem.innerHTML = `<i data-lucide="alert-circle" class="insight-item-warning"></i>
            <span>Your cash flow is in a <strong>deficit of $${Math.abs(balance).toFixed(2)}</strong>. Review discretionary expenses immediately to close the gap.</span>`;
    } else {
        flowItem.innerHTML = `<i data-lucide="info" class="insight-item-neutral"></i>
            <span>Your income perfectly matches your expenses. Build a savings cushion to safeguard against unexpected situations.</span>`;
    }
    list.appendChild(flowItem);

    // Insight 2: Biggest expense category
    let maxCatName = '';
    let maxCatVal = 0;
    Object.keys(categoryTotals).forEach(cat => {
        if (categoryTotals[cat] > maxCatVal) {
            maxCatVal = categoryTotals[cat];
            maxCatName = cat;
        }
    });

    if (maxCatName) {
        const ratio = totalExpense > 0 ? (maxCatVal / totalExpense) * 100 : 0;
        const catItem = document.createElement('li');
        catItem.innerHTML = `<i data-lucide="trending-up" class="insight-item-neutral"></i>
            <span><strong>${maxCatName}</strong> is your primary expenditure, draining <strong>$${maxCatVal.toFixed(2)}</strong> (${ratio.toFixed(0)}% of total expenses).</span>`;
        list.appendChild(catItem);
    }

    // Insight 3: Budget Overruns
    let overruns = [];
    Object.keys(categoryTotals).forEach(cat => {
        const budget = BUDGETS[cat];
        if (budget && categoryTotals[cat] > budget) {
            overruns.push({ cat, overrun: categoryTotals[cat] - budget });
        }
    });

    if (overruns.length > 0) {
        overruns.forEach(o => {
            const overrunItem = document.createElement('li');
            overrunItem.innerHTML = `<i data-lucide="slash" class="insight-item-warning"></i>
                <span>Budget Overrun: You spent <strong>$${o.overrun.toFixed(0)} more</strong> than your target limit for <strong>${o.cat}</strong>.</span>`;
            list.appendChild(overrunItem);
        });
    } else if (totalExpense > 0) {
        const safetyItem = document.createElement('li');
        safetyItem.innerHTML = `<i data-lucide="shield-check" class="insight-item-positive"></i>
            <span>Excellent budget discipline! <strong>All categories</strong> remain below their predefined caps.</span>`;
        list.appendChild(safetyItem);
    }

    container.appendChild(list);
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

// --- CRUD Actions ---

// Form selector switch event
function toggleFormMode(type) {
    const expenseBtn = document.getElementById('typeExpenseBtn');
    const incomeBtn = document.getElementById('typeIncomeBtn');
    
    if (type === 'expense') {
        expenseBtn.classList.add('active');
        incomeBtn.classList.remove('active');
        document.querySelector('input[name="transactionType"][value="expense"]').checked = true;
    } else {
        incomeBtn.classList.add('active');
        expenseBtn.classList.remove('active');
        document.querySelector('input[name="transactionType"][value="income"]').checked = true;
    }

    populateFormCategories();
}

// Add/Edit Form submit logic
function saveTransaction(e) {
    e.preventDefault();

    const idInput = document.getElementById('transactionId').value;
    const amountInput = document.getElementById('amount');
    const categoryInput = document.getElementById('category');
    const dateInput = document.getElementById('date');
    const descriptionInput = document.getElementById('description');

    let isValid = true;

    // Reset error styling
    document.querySelectorAll('.form-group').forEach(grp => grp.classList.remove('invalid'));

    // Validate Amount
    const amountVal = parseFloat(amountInput.value);
    if (isNaN(amountVal) || amountVal <= 0) {
        document.getElementById('amount').parentElement.parentElement.classList.add('invalid');
        isValid = false;
    }

    // Validate Category
    if (!categoryInput.value) {
        categoryInput.parentElement.classList.add('invalid');
        isValid = false;
    }

    // Validate Date
    if (!dateInput.value) {
        dateInput.parentElement.classList.add('invalid');
        isValid = false;
    }

    // Validate Description
    if (!descriptionInput.value.trim()) {
        descriptionInput.parentElement.classList.add('invalid');
        isValid = false;
    }

    if (!isValid) return;

    const transactionType = document.querySelector('input[name="transactionType"]:checked').value;

    const payload = {
        description: descriptionInput.value.trim(),
        amount: amountVal,
        type: transactionType,
        category: categoryInput.value,
        date: dateInput.value
    };

    if (idInput) {
        // Editing Mode
        const index = state.transactions.findIndex(t => t.id === idInput);
        if (index !== -1) {
            state.transactions[index] = { ...state.transactions[index], ...payload };
            showToast('Transaction updated successfully', 'success');
        }
    } else {
        // Insertion Mode
        payload.id = '_' + Math.random().toString(36).substr(2, 9);
        state.transactions.push(payload);
        showToast('Transaction added successfully', 'success');
    }

    // Save and UI rebuild
    localStorage.setItem('finflow_transactions', JSON.stringify(state.transactions));
    closeModal();
    refreshUI();
}

// Prepare and open Modal loaded with target ID data
window.initiateEdit = function(id) {
    const item = state.transactions.find(t => t.id === id);
    if (!item) return;

    state.editingId = id;
    
    // Set Fields
    document.getElementById('transactionId').value = item.id;
    document.getElementById('amount').value = item.amount;
    document.getElementById('date').value = item.date;
    document.getElementById('description').value = item.description;

    // Handle Type Selection switch
    toggleFormMode(item.type);
    
    // Explicitly set the category in the newly populated select dropdown
    document.getElementById('category').value = item.category;

    // Change Modal Header text
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
    
    // Display Modal
    document.getElementById('transactionModal').classList.add('open');
};

// Queue confirmation modal for transaction deletion
window.initiateDelete = function(id) {
    state.deletingId = id;
    document.getElementById('deleteConfirmModal').classList.add('open');
};

// Process deletion confirmation
function executeDelete() {
    if (!state.deletingId) return;

    state.transactions = state.transactions.filter(t => t.id !== state.deletingId);
    localStorage.setItem('finflow_transactions', JSON.stringify(state.transactions));

    showToast('Transaction removed', 'danger');
    
    document.getElementById('deleteConfirmModal').classList.remove('open');
    state.deletingId = null;

    refreshUI();
}

// Reset form elements and lock modal
function closeModal() {
    document.getElementById('transactionModal').classList.remove('open');
    document.getElementById('transactionForm').reset();
    document.getElementById('transactionId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Transaction';
    
    // Default form setup resets
    toggleFormMode('expense');
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    document.querySelectorAll('.form-group').forEach(grp => grp.classList.remove('invalid'));

    state.editingId = null;
}

// --- Toast alert mechanisms ---

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'danger') iconName = 'trash-2';
    if (type === 'warning') iconName = 'alert-triangle';

    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <span class="toast-message">${escapeHTML(message)}</span>
    `;

    container.appendChild(toast);
    
    if (window.lucide) {
        lucide.createIcons();
    }

    // Force reflow and slide in
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    // Fade out and cleanup
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}

// --- Theme Controls ---

function applyTheme(themeName) {
    const body = document.body;
    const btnText = document.querySelector('#themeToggle span');
    
    if (themeName === 'light') {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
        if (btnText) btnText.textContent = 'Dark Mode';
    } else {
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
        if (btnText) btnText.textContent = 'Light Mode';
    }

    // Rebuild charts if they exist to match theme color settings
    if (state.activeView === 'analytics') {
        renderCharts();
    }
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('finflow_theme', state.theme);
    applyTheme(state.theme);
}

// --- Event Handlers Registry ---

function setupEventHandlers() {
    // 1. Sidebar Nav handlers
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            switchView(item.getAttribute('data-view'));
        });
    });

    // 2. Mobile Nav handlers
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
        item.addEventListener('click', () => {
            switchView(item.getAttribute('data-view'));
        });
    });

    // 3. Theme switch handler
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // 4. Modal Triggers
    document.getElementById('openAddModalBtn').addEventListener('click', () => {
        document.getElementById('transactionModal').classList.add('open');
    });
    
    document.getElementById('mobileAddBtn').addEventListener('click', () => {
        document.getElementById('transactionModal').classList.add('open');
    });

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    document.getElementById('cancelFormBtn').addEventListener('click', closeModal);
    
    // Close modal clicking outside
    document.getElementById('transactionModal').addEventListener('click', (e) => {
        if (e.target.id === 'transactionModal') {
            closeModal();
        }
    });

    // Form switches: Type selectors
    document.getElementById('typeExpenseBtn').addEventListener('click', () => toggleFormMode('expense'));
    document.getElementById('typeIncomeBtn').addEventListener('click', () => toggleFormMode('income'));

    // Form Submit
    document.getElementById('transactionForm').addEventListener('submit', saveTransaction);

    // Delete Modals Handlers
    document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
        document.getElementById('deleteConfirmModal').classList.remove('open');
        state.deletingId = null;
    });

    document.getElementById('confirmDeleteBtn').addEventListener('click', executeDelete);
    
    document.getElementById('deleteConfirmModal').addEventListener('click', (e) => {
        if (e.target.id === 'deleteConfirmModal') {
            document.getElementById('deleteConfirmModal').classList.remove('open');
            state.deletingId = null;
        }
    });

    // Dashboard View All redirector
    document.getElementById('viewAllTransactionsBtn').addEventListener('click', () => {
        switchView('transactions');
    });

    // 5. Filters listeners in Transaction ledger view
    document.getElementById('searchInput').addEventListener('input', (e) => {
        state.filters.search = e.target.value;
        renderTransactionsTable();
    });

    document.getElementById('typeFilter').addEventListener('change', (e) => {
        state.filters.type = e.target.value;
        state.filters.category = 'all'; // reset category on type change to prevent illegal selection
        populateFilterCategories();
        renderTransactionsTable();
    });

    document.getElementById('categoryFilter').addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        renderTransactionsTable();
    });

    document.getElementById('sortBy').addEventListener('change', (e) => {
        state.filters.sortBy = e.target.value;
        renderTransactionsTable();
    });
}

// --- Escape HTML to prevent XSS ---
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
