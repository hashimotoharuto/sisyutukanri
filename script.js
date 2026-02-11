// 要素の取得
const dateInput = document.getElementById('date');
const categoryInput = document.getElementById('category');
const amountInput = document.getElementById('amount');
const addBtn = document.getElementById('add-btn');
const expenseList = document.getElementById('expense-list');
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthDisplay = document.getElementById('current-month-display');
const monthTotalDisplay = document.getElementById('month-total');
const prevMonthBtn = document.getElementById('prev-month-btn');
const nextMonthBtn = document.getElementById('next-month-btn');
const categoryListContainer = document.getElementById('category-list');

// タブ切り替えボタン
const tabBtns = document.querySelectorAll('.tab-btn');
const viewSections = document.querySelectorAll('.view-section');

// 今日の日付を初期値にセット
let currentDate = new Date(); 
dateInput.valueAsDate = new Date(); 

// データのロード
let expenses = JSON.parse(localStorage.getItem('darkExpenses')) || [];

// 初期描画
renderApp();

// --- タブ切り替え処理 ---
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // すべてのタブボタンからactiveを外す
        tabBtns.forEach(b => b.classList.remove('active'));
        // クリックされたボタンにactiveをつける
        btn.classList.add('active');

        // すべてのビューを隠す
        viewSections.forEach(section => section.classList.remove('active'));
        
        // 対象のビューを表示する
        const targetId = btn.getAttribute('data-target');
        document.getElementById(targetId).classList.add('active');
    });
});

// --- イベントリスナー ---
addBtn.addEventListener('click', () => {
    const date = dateInput.value;
    const category = categoryInput.value;
    const amount = parseInt(amountInput.value);

    if (!date || isNaN(amount) || amount <= 0) {
        alert('日付と金額を正しく入力してください');
        return;
    }

    const expense = {
        id: Date.now(),
        date: date,
        category: category,
        amount: amount
    };

    expenses.push(expense);
    saveData();
    renderApp();

    amountInput.value = '';
    // 入力後は日付はそのまま、フォーカスを金額に戻すなどの工夫
    amountInput.focus();
});

prevMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderApp();
});

nextMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderApp();
});

// --- メイン描画関数 ---
function renderApp() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // ヘッダー更新
    currentMonthDisplay.textContent = `${year}年 ${month + 1}月`;

    // 今月のデータを抽出
    const currentMonthExpenses = expenses.filter(expense => {
        const d = new Date(expense.date);
        return d.getFullYear() === year && d.getMonth() === month;
    });

    // 日付順（新しい順）にソート
    currentMonthExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 合計金額
    const total = currentMonthExpenses.reduce((sum, ex) => sum + ex.amount, 0);
    monthTotalDisplay.textContent = total.toLocaleString();

    // 各ビューの描画
    renderCalendar(year, month, currentMonthExpenses);
    renderList(currentMonthExpenses);
    renderCategoryAnalysis(currentMonthExpenses, total);
}

// --- カレンダー描画 ---
function renderCalendar(year, month, monthData) {
    calendarGrid.innerHTML = '';
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    // 日毎の合計計算
    const dailyTotals = {};
    monthData.forEach(ex => {
        const day = parseInt(ex.date.split('-')[2]);
        dailyTotals[day] = (dailyTotals[day] || 0) + ex.amount;
    });

    // 空白セル
    for (let i = 0; i < startDayOfWeek; i++) {
        const empty = document.createElement('div');
        empty.className = 'day-cell empty';
        empty.style.background = 'transparent'; // 空白は背景なし
        calendarGrid.appendChild(empty);
    }

    const todayStr = new Date().toISOString().split('T')[0];

    for (let day = 1; day <= daysInMonth; day++) {
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        
        // 今日の判定
        const checkDate = new Date(year, month, day);
        const yearStr = checkDate.getFullYear();
        const monthStr = String(checkDate.getMonth() + 1).padStart(2, '0');
        const dayStr = String(checkDate.getDate()).padStart(2, '0');
        const dateStr = `${yearStr}-${monthStr}-${dayStr}`;

        if (dateStr === todayStr) {
            cell.classList.add('today');
        }

        let html = `<div class="day-number">${day}</div>`;
        if (dailyTotals[day]) {
            html += `<div class="day-total">¥${dailyTotals[day].toLocaleString()}</div>`;
        }
        cell.innerHTML = html;
        calendarGrid.appendChild(cell);
    }
}

// --- 履歴リスト描画 ---
function renderList(listData) {
    expenseList.innerHTML = '';
    listData.forEach(expense => {
        const li = document.createElement('li');
        li.className = 'expense-item';
        li.innerHTML = `
            <div class="expense-info">
                <span class="expense-date">${expense.date}</span>
                <span class="expense-cat">${expense.category}</span>
            </div>
            <div>
                <span class="expense-amount">¥${expense.amount.toLocaleString()}</span>
                <button class="delete-btn" onclick="deleteExpense(${expense.id})">削除</button>
            </div>
        `;
        expenseList.appendChild(li);
    });
}

// --- カテゴリー分析描画 (新機能) ---
function renderCategoryAnalysis(monthData, totalAmount) {
    categoryListContainer.innerHTML = '';

    if (monthData.length === 0) {
        categoryListContainer.innerHTML = '<p style="color:#94a3b8; text-align:center;">データがありません</p>';
        return;
    }

    // カテゴリーごとの合計を集計
    const catTotals = {};
    monthData.forEach(ex => {
        catTotals[ex.category] = (catTotals[ex.category] || 0) + ex.amount;
    });

    // 配列に変換して金額順（高い順）にソート
    const sortedCats = Object.keys(catTotals).map(key => {
        return { name: key, value: catTotals[key] };
    }).sort((a, b) => b.value - a.value);

    // リスト生成
    sortedCats.forEach(cat => {
        // 割合バーの長さ計算 (最大100%)
        const percent = Math.round((cat.value / totalAmount) * 100);

        const row = document.createElement('div');
        row.className = 'category-row';
        row.innerHTML = `
            <div class="cat-name">${cat.name}</div>
            <div class="cat-bar-container">
                <div class="cat-bar" style="width: ${percent}%;"></div>
            </div>
            <div class="cat-amount">¥${cat.value.toLocaleString()}</div>
        `;
        categoryListContainer.appendChild(row);
    });
}

function saveData() {
    localStorage.setItem('darkExpenses', JSON.stringify(expenses));
}

window.deleteExpense = function(id) {
    if(confirm('削除しますか？')) {
        expenses = expenses.filter(e => e.id !== id);
        saveData();
        renderApp();
    }
};