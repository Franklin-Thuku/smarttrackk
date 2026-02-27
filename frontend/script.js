let budget = 0;
let currentCurrency = "Ksh ";
let expenses = [];
let analysisChart = null;

function getUsers() {
    const raw = localStorage.getItem("users");
    return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
}

function setCurrentUser(email) {
    localStorage.setItem("currentUserEmail", email);
}

function getCurrentUserEmail() {
    return localStorage.getItem("currentUserEmail");
}

function getCurrentUser() {
    const email = getCurrentUserEmail();
    if (!email) return null;
    return getUsers().find((u) => u.email === email) || null;
}

function clearCurrentUser() {
    localStorage.removeItem("currentUserEmail");
}

// Per‑user key for budget/expenses/categories
function userKey(key) {
    const email = getCurrentUserEmail();
    return email ? `${key}_${email}` : key;
}

function loadUserData() {
    const b = localStorage.getItem(userKey("budget"));
    budget = b ? parseFloat(b) : 0;
    const e = localStorage.getItem(userKey("expenses"));
    expenses = e ? JSON.parse(e) : [];
}

function saveUserData() {
    localStorage.setItem(userKey("budget"), String(budget));
    localStorage.setItem(userKey("expenses"), JSON.stringify(expenses));
}

window.onload = function () {
    applyThemeFromStorage();
    wireAuthNavigation();
    wireEventHandlers();

    const currentUser = getCurrentUser();
    if (currentUser) {
        onLoginSuccess(currentUser);
    } else {
        showLogin();
    }

    updateUsersTable();
};

// ---------- view switching ----------
function showLogin() {
    document.getElementById("auth-wrapper").style.display = "flex";
    document.getElementById("login-page").style.display = "block";
    document.getElementById("register-page").style.display = "none";
    document.getElementById("app").style.display = "none";
}

function showRegister() {
    document.getElementById("auth-wrapper").style.display = "flex";
    document.getElementById("login-page").style.display = "none";
    document.getElementById("register-page").style.display = "block";
    document.getElementById("app").style.display = "none";
}

function showApp() {
    document.getElementById("auth-wrapper").style.display = "none";
    document.getElementById("app").style.display = "flex";
}

function wireAuthNavigation() {
    document.getElementById("link-to-register").onclick = (e) => {
        e.preventDefault();
        showRegister();
    };
    document.getElementById("link-to-login").onclick = (e) => {
        e.preventDefault();
        showLogin();
    };
}

// ---------- event handlers ----------
function wireEventHandlers() {
    document.getElementById("register-btn").addEventListener("click", handleRegister);
    document.getElementById("login-btn").addEventListener("click", handleLogin);

    document.getElementById("btn-logout").addEventListener("click", () => {
        clearCurrentUser();
        showLogin();
    });

    document.getElementById("btn-settings").addEventListener("click", openSettings);
    document.getElementById("btn-close-settings").addEventListener("click", closeSettings);
    document.getElementById("btn-reset-data").addEventListener("click", resetData);
    document.getElementById("currency-select").addEventListener("change", changeCurrency);
    document.getElementById("theme-select").addEventListener("change", changeTheme);

    document.getElementById("btn-set-budget").addEventListener("click", handleSetBudget);
    document.getElementById("btn-add-expense").addEventListener("click", handleAddExpense);
    document.getElementById("filter-category").addEventListener("change", renderExpenses);

    document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.target));
    });

    document.getElementById("btn-generate-report").addEventListener("click", generateReport);
    document.getElementById("btn-add-category").addEventListener("click", addCategory);
}

// ---------- register / login ----------
function handleRegister() {
    const username = document.getElementById("reg-username").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirm = document.getElementById("reg-confirm").value;

    ["register-empty", "register-password-error", "register-email-error"].forEach((id) => {
        document.getElementById(id).style.display = "none";
    });

    if (!username || !email || !password || !confirm) {
        document.getElementById("register-empty").style.display = "block";
        return;
    }
    if (password !== confirm) {
        document.getElementById("register-password-error").style.display = "block";
        return;
    }

    const users = getUsers();
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
        document.getElementById("register-email-error").style.display = "block";
        return;
    }

    users.push({ username, email, password, provider: "local" });
    saveUsers(users);
    updateUsersTable();
    alert("Registration successful. Please login.");
    showLogin();
}

function handleLogin() {
    const id = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    document.getElementById("login-empty").style.display = "none";
    document.getElementById("login-error").style.display = "none";

    if (!id || !password) {
        document.getElementById("login-empty").style.display = "block";
        return;
    }

    const users = getUsers();
    const user = users.find(
        (u) =>
            (u.username.toLowerCase() === id.toLowerCase() ||
                u.email.toLowerCase() === id.toLowerCase()) &&
            u.password === password
    );

    if (!user) {
        document.getElementById("login-error").style.display = "block";
        return;
    }

    onLoginSuccess(user);
}

function onLoginSuccess(user) {
    setCurrentUser(user.email);
    loadUserData();
    showApp();

    document.getElementById("header-username").textContent = user.username;
    document.getElementById("header-email").textContent = user.email;

    initCategories();
    updateStats();
    updateQuickOverview();
    renderExpenses();
    updateAnalysis();
}

// ---------- tabs ----------
function switchTab(target) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.target === target);
    });
    document.querySelectorAll(".tab-section").forEach((sec) => {
        sec.style.display = sec.id === `tab-${target}` ? "block" : "none";
    });

    if (target === "analysis") updateAnalysis();
    if (target === "reports") generateReport();
    if (target === "users") updateUsersTable();
}

// ---------- settings ----------
function openSettings() {
    if (!getCurrentUserEmail()) return;
    document.getElementById("overlay").style.display = "block";
    document.getElementById("settings-modal").style.display = "flex";
    document.getElementById("currency-select").value = currentCurrency;
    document.getElementById("theme-select").value = document.body.classList.contains("dark-mode")
        ? "dark"
        : "light";
}

function closeSettings() {
    document.getElementById("settings-modal").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

function changeCurrency() {
    currentCurrency = document.getElementById("currency-select").value;
    localStorage.setItem("currency", currentCurrency);
    updateStats();
    renderExpenses();
    updateQuickOverview();
    updateAnalysis();
}

function changeTheme() {
    const theme = document.getElementById("theme-select").value;
    if (theme === "dark") document.body.classList.add("dark-mode");
    else document.body.classList.remove("dark-mode");
    localStorage.setItem("theme", theme);
    updateAnalysis();
}

function applyThemeFromStorage() {
    const theme = localStorage.getItem("theme") || "light";
    if (theme === "dark") document.body.classList.add("dark-mode");
}

function resetData() {
    if (!confirm("Reset this user's budget and expenses?")) return;
    budget = 0;
    expenses = [];
    saveUserData();
    updateStats();
    renderExpenses();
    updateQuickOverview();
    updateAnalysis();
    closeSettings();
}

// ---------- dashboard logic ----------
function handleSetBudget() {
    const value = Number(document.getElementById("budget-input").value);
    document.getElementById("budget-error").style.display = "none";

    if (!value || value <= 0) {
        document.getElementById("budget-error").style.display = "block";
        return;
    }

    // ADD to existing budget instead of replacing it
    budget += value;
    document.getElementById("budget-input").value = "";
    saveUserData();
    updateStats();
    updateQuickOverview();
}

function handleAddExpense() {
    const title = document.getElementById("exp-title").value.trim();
    const category = document.getElementById("exp-category").value;
    const amount = Number(document.getElementById("exp-amount").value);

    document.getElementById("expense-error").style.display = "none";

    if (!title || !category || !amount || amount <= 0) {
        document.getElementById("expense-error").style.display = "block";
        return;
    }

    const exp = {
        id: Date.now(),
        title,
        category,
        amount,
        date: new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        })
    };

    expenses.unshift(exp);

    document.getElementById("exp-title").value = "";
    document.getElementById("exp-category").value = category;
    document.getElementById("exp-amount").value = "";

    saveUserData();
    updateStats();
    updateQuickOverview();
    renderExpenses();
    updateAnalysis();
}

function updateStats() {
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const balance = budget - totalExpenses;

    document.getElementById("stat-budget").textContent = currentCurrency + budget.toFixed(2);
    document.getElementById("stat-expenses").textContent = currentCurrency + totalExpenses.toFixed(2);
    document.getElementById("stat-balance").textContent = currentCurrency + balance.toFixed(2);
}

function updateQuickOverview() {
    const now = new Date();
    const label = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    let monthTotal = 0;
    const categoryTotals = {};

    expenses.forEach((e) => {
        const d = new Date(e.date);
        if (!isNaN(d) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
            monthTotal += e.amount;
        }
        categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    document.getElementById("chip-this-month").querySelector(".chip-label").textContent = label;
    document.getElementById("chip-month-expenses").textContent = currentCurrency + monthTotal.toFixed(2);

    const topEntry = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];
    document.getElementById("chip-top-cat").textContent = topEntry
        ? `${topEntry[0]} (${currentCurrency}${topEntry[1].toFixed(2)})`
        : "–";

    document.getElementById("chip-count").textContent = String(expenses.length);
}

// ---------- categories ----------
function getCategories() {
    const raw = localStorage.getItem(userKey("categories"));
    if (raw) return JSON.parse(raw);
    return ["Food", "Transport", "Utilities", "Shopping", "Entertainment", "Other"];
}

function saveCategories(cats) {
    localStorage.setItem(userKey("categories"), JSON.stringify(cats));
}

function initCategories() {
    const cats = getCategories();
    const expSelect = document.getElementById("exp-category");
    const filterSelect = document.getElementById("filter-category");
    const list = document.getElementById("category-list");

    expSelect.innerHTML = "";
    filterSelect.innerHTML = "";
    list.innerHTML = "";

    cats.forEach((c) => {
        const o1 = document.createElement("option");
        o1.value = c;
        o1.textContent = c;
        expSelect.appendChild(o1);

        const o2 = document.createElement("option");
        o2.value = c;
        o2.textContent = c;
        filterSelect.appendChild(o2);

        const li = document.createElement("li");
        li.textContent = c;
        list.appendChild(li);
    });

    const all = document.createElement("option");
    all.value = "all";
    all.textContent = "All";
    filterSelect.insertBefore(all, filterSelect.firstChild);
    filterSelect.value = "all";
}

function addCategory() {
    const input = document.getElementById("new-category-name");
    const name = input.value.trim();
    if (!name) return;
    let cats = getCategories();
    if (!cats.includes(name)) {
        cats.push(name);
        saveCategories(cats);
        initCategories();
    }
    input.value = "";
}

// ---------- expense list ----------
function renderExpenses() {
    const tbody = document.querySelector("#table-expenses tbody");
    const filter = document.getElementById("filter-category").value;
    tbody.innerHTML = "";

    const filtered = expenses.filter((e) => (filter === "all" ? true : e.category === filter));

    document.getElementById("no-expenses").style.display = filtered.length ? "none" : "block";

    filtered.forEach((e) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${e.date}</td>
            <td>${e.title}</td>
            <td>${e.category}</td>
            <td class="right">${currentCurrency}${e.amount.toFixed(2)}</td>
            <td class="right"><button class="icon-btn" onclick="deleteExpense(${e.id})">✕</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function deleteExpense(id) {
    expenses = expenses.filter((e) => e.id !== id);
    saveUserData();
    renderExpenses();
    updateStats();
    updateQuickOverview();
    updateAnalysis();
}

// ---------- analysis ----------
function updateAnalysis() {
    updateAnalysisTable();
    updateAnalysisChart();
}

function updateAnalysisTable() {
    const tbody = document.querySelector("#table-analysis tbody");
    tbody.innerHTML = "";

    const totals = {};
    const totalSpent = expenses.reduce((sum, e) => {
        totals[e.category] = (totals[e.category] || 0) + e.amount;
        return sum + e.amount;
    }, 0);

    if (!totalSpent) {
        document.getElementById("analysis-empty").style.display = "block";
        return;
    }

    document.getElementById("analysis-empty").style.display = "none";

    Object.keys(totals).forEach((cat) => {
        const amount = totals[cat];
        const pct = (amount / totalSpent) * 100;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${cat}</td>
            <td class="right">${currentCurrency}${amount.toFixed(2)}</td>
            <td class="right">${pct.toFixed(1)}%</td>
        `;
        tbody.appendChild(tr);
    });
}

function updateAnalysisChart() {
    const ctx = document.getElementById("analysis-chart");
    if (!ctx) return;

    const totals = {};
    expenses.forEach((e) => {
        totals[e.category] = (totals[e.category] || 0) + e.amount;
    });

    const labels = Object.keys(totals);
    const data = Object.values(totals);

    if (analysisChart) analysisChart.destroy();

    if (!labels.length) {
        document.getElementById("analysis-empty").style.display = "block";
        return;
    }

    const isDark = document.body.classList.contains("dark-mode");
    const textColor = isDark ? "#e5e7eb" : "#111827";

    analysisChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    label: "Amount",
                    data,
                    backgroundColor: isDark ? "#3b82f6" : "#2563eb"
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { ticks: { color: textColor } },
                y: { ticks: { color: textColor } }
            }
        }
    });
}

// ---------- reports ----------
function generateReport() {
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totals = {};
    expenses.forEach((e) => {
        totals[e.category] = (totals[e.category] || 0) + e.amount;
    });

    let lines = [];
    lines.push("SmartTrack Report");
    lines.push("=================");
    lines.push(`Budget: ${currentCurrency}${budget.toFixed(2)}`);
    lines.push(`Total expenses: ${currentCurrency}${totalExpenses.toFixed(2)}`);
    lines.push(`Balance: ${currentCurrency}${(budget - totalExpenses).toFixed(2)}`);
    lines.push("");
    lines.push("Spending by category:");

    if (Object.keys(totals).length === 0) {
        lines.push("(no expenses recorded)");
    } else {
        Object.keys(totals).forEach((cat) => {
            lines.push(`- ${cat}: ${currentCurrency}${totals[cat].toFixed(2)}`);
        });
    }

    document.getElementById("report-output").value = lines.join("\n");
}

// ---------- users tab ----------
function updateUsersTable() {
    const users = getUsers();
    const tbody = document.querySelector("#table-users tbody");
    document.getElementById("user-count").textContent = String(users.length);
    if (!tbody) return;
    tbody.innerHTML = "";

    users.forEach((u, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${i + 1}</td>
            <td>${u.username}</td>
            <td>${u.email}</td>
        `;
        tbody.appendChild(tr);
    });
}