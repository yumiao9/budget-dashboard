const STORAGE_KEY = "budget-dashboard-records";
const SETTINGS_KEY = "budget-dashboard-settings";
const CHALLENGE_KEY = "budget-dashboard-challenge";

const categories = {
  expense: ["餐饮", "交通", "购物", "住房", "学习", "娱乐", "医疗", "其他"],
  income: ["工资", "兼职", "奖金", "理财", "其他"],
};

const colors = ["#f28aa8", "#79ba9b", "#efbd60", "#a998d8", "#ea8177", "#75b7d8", "#d7a76f", "#9bc9ba"];
const challenges = [
  "今天试着记录每一笔小额消费。",
  "给一个非必要消费设置 24 小时冷静期。",
  "翻一条旧订单，判断它现在还值不值。",
  "今天只买清单上的东西。",
  "把一笔省下来的钱放进心愿储蓄。",
  "给本周最开心的一笔消费写一句备注。",
];

const entryForm = document.querySelector("#entryForm");
const typeInput = document.querySelector("#typeInput");
const categoryInput = document.querySelector("#categoryInput");
const amountInput = document.querySelector("#amountInput");
const dateInput = document.querySelector("#dateInput");
const noteInput = document.querySelector("#noteInput");
const moodInput = document.querySelector("#moodInput");
const monthFilter = document.querySelector("#monthFilter");
const typeFilter = document.querySelector("#typeFilter");
const categoryFilter = document.querySelector("#categoryFilter");
const searchFilter = document.querySelector("#searchFilter");
const recordsBody = document.querySelector("#recordsBody");
const emptyHint = document.querySelector("#emptyHint");
const seedBtn = document.querySelector("#seedBtn");
const exportBtn = document.querySelector("#exportBtn");
const budgetInput = document.querySelector("#budgetInput");
const wishNameInput = document.querySelector("#wishNameInput");
const wishTargetInput = document.querySelector("#wishTargetInput");
const wishSavedInput = document.querySelector("#wishSavedInput");
const saveGoalsBtn = document.querySelector("#saveGoalsBtn");
const budgetText = document.querySelector("#budgetText");
const budgetPercent = document.querySelector("#budgetPercent");
const budgetBar = document.querySelector("#budgetBar");
const wishText = document.querySelector("#wishText");
const wishPercent = document.querySelector("#wishPercent");
const wishBar = document.querySelector("#wishBar");
const challengeBtn = document.querySelector("#challengeBtn");
const challengeText = document.querySelector("#challengeText");
const insightList = document.querySelector("#insightList");
const moodCloud = document.querySelector("#moodCloud");

let records = loadJson(STORAGE_KEY, []);
let settings = loadJson(SETTINGS_KEY, {
  budget: 3000,
  wishName: "旅行基金",
  wishTarget: 5000,
  wishSaved: 1200,
});
let challengeIndex = Number(localStorage.getItem(CHALLENGE_KEY) || 0);

function today() {
  return formatDate(new Date());
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function currentMonth() {
  return today().slice(0, 7);
}

function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function formatMoney(value) {
  return `¥${Number(value || 0).toFixed(2)}`;
}

function clampPercent(value) {
  return Math.max(0, Math.min(value, 100));
}

function sumByType(list, type) {
  return list.filter((record) => record.type === type).reduce((sum, record) => sum + record.amount, 0);
}

function updateCategoryOptions() {
  categoryInput.innerHTML = categories[typeInput.value]
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("");
}

function updateCategoryFilter() {
  const allCategories = [...new Set(Object.values(categories).flat())];
  categoryFilter.innerHTML = `<option value="all">全部分类</option>${allCategories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("")}`;
}

function getFilteredRecords() {
  const month = monthFilter.value;
  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;
  const keyword = searchFilter.value.trim().toLowerCase();

  return records.filter((record) => {
    const matchMonth = !month || record.date.startsWith(month);
    const matchType = selectedType === "all" || record.type === selectedType;
    const matchCategory = selectedCategory === "all" || record.category === selectedCategory;
    const matchKeyword = !keyword || record.note.toLowerCase().includes(keyword);
    return matchMonth && matchType && matchCategory && matchKeyword;
  });
}

function updateSummary(filteredRecords) {
  const totalIncome = sumByType(filteredRecords, "income");
  const totalExpense = sumByType(filteredRecords, "expense");

  document.querySelector("#totalIncome").textContent = formatMoney(totalIncome);
  document.querySelector("#totalExpense").textContent = formatMoney(totalExpense);
  document.querySelector("#balance").textContent = formatMoney(totalIncome - totalExpense);
  document.querySelector("#recordCount").textContent = String(filteredRecords.length);
}

function renderRecords(filteredRecords) {
  emptyHint.textContent = filteredRecords.length ? `${filteredRecords.length} 条记录` : "暂无记录";

  recordsBody.innerHTML = [...filteredRecords]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((record) => {
      const typeName = record.type === "income" ? "收入" : "支出";
      const sign = record.type === "income" ? "+" : "-";
      return `
        <tr>
          <td>${record.date}</td>
          <td><span class="type-pill ${record.type}">${typeName}</span></td>
          <td>${record.category}</td>
          <td><span class="mood-pill">${record.mood || "普通"}</span></td>
          <td>${record.note || "-"}</td>
          <td class="amount ${record.type}">${sign}${formatMoney(record.amount)}</td>
          <td><button class="delete-btn" type="button" data-id="${record.id}">删除</button></td>
        </tr>
      `;
    })
    .join("");
}

function renderDonut(filteredRecords) {
  const expenseRecords = filteredRecords.filter((record) => record.type === "expense");
  const grouped = categories.expense
    .map((category) => ({
      category,
      total: expenseRecords
        .filter((record) => record.category === category)
        .reduce((sum, record) => sum + record.amount, 0),
    }))
    .filter((item) => item.total > 0);

  const total = grouped.reduce((sum, item) => sum + item.total, 0);
  const donut = document.querySelector("#categoryDonut");
  const legend = document.querySelector("#categoryLegend");

  if (!total) {
    donut.style.background = "conic-gradient(var(--surface-soft) 0 100%)";
    legend.innerHTML = `<p class="subtitle">当前筛选条件下没有支出数据。</p>`;
    return;
  }

  let start = 0;
  const gradientParts = grouped.map((item, index) => {
    const percent = (item.total / total) * 100;
    const end = start + percent;
    const part = `${colors[index % colors.length]} ${start}% ${end}%`;
    start = end;
    return part;
  });

  donut.style.background = `conic-gradient(${gradientParts.join(", ")})`;
  legend.innerHTML = grouped
    .map((item, index) => {
      const percent = ((item.total / total) * 100).toFixed(1);
      return `
        <div class="legend-item">
          <span class="swatch" style="background:${colors[index % colors.length]}"></span>
          <span>${item.category}</span>
          <strong>${percent}%</strong>
        </div>
      `;
    })
    .join("");
}

function getRecentMonths() {
  const months = [];
  const current = new Date();
  for (let index = 5; index >= 0; index -= 1) {
    const date = new Date(current.getFullYear(), current.getMonth() - index, 1);
    months.push(formatDate(date).slice(0, 7));
  }
  return months;
}

function renderTrend() {
  const months = getRecentMonths();
  const data = months.map((month) => {
    const monthRecords = records.filter((record) => record.date.startsWith(month));
    return {
      month,
      income: sumByType(monthRecords, "income"),
      expense: sumByType(monthRecords, "expense"),
    };
  });

  const max = Math.max(...data.flatMap((item) => [item.income, item.expense]), 1);
  document.querySelector("#trendChart").innerHTML = data
    .map((item) => {
      const incomeHeight = Math.max((item.income / max) * 100, item.income ? 4 : 0);
      const expenseHeight = Math.max((item.expense / max) * 100, item.expense ? 4 : 0);
      return `
        <div class="month-group" title="${item.month} 收入 ${formatMoney(item.income)}，支出 ${formatMoney(item.expense)}">
          <div class="bars">
            <div class="bar income" style="height:${incomeHeight}%"></div>
            <div class="bar expense" style="height:${expenseHeight}%"></div>
          </div>
          <div class="month-label">${item.month.slice(5)}月</div>
        </div>
      `;
    })
    .join("");
}

function renderGoals() {
  const monthRecords = records.filter((record) => record.date.startsWith(currentMonth()));
  const monthExpense = sumByType(monthRecords, "expense");
  const budget = Number(settings.budget || 0);
  const budgetProgress = budget ? clampPercent((monthExpense / budget) * 100) : 0;
  const wishTarget = Number(settings.wishTarget || 0);
  const wishSaved = Number(settings.wishSaved || 0);
  const wishProgress = wishTarget ? clampPercent((wishSaved / wishTarget) * 100) : 0;

  budgetInput.value = settings.budget || "";
  wishNameInput.value = settings.wishName || "";
  wishTargetInput.value = settings.wishTarget || "";
  wishSavedInput.value = settings.wishSaved || "";

  budgetText.textContent = budget
    ? `本月已花 ${formatMoney(monthExpense)} / 预算 ${formatMoney(budget)}`
    : "本月预算未设置";
  budgetPercent.textContent = `${Math.round(budgetProgress)}%`;
  budgetBar.style.width = `${budgetProgress}%`;

  wishText.textContent = wishTarget
    ? `${settings.wishName || "心愿"} 已存 ${formatMoney(wishSaved)} / ${formatMoney(wishTarget)}`
    : "心愿储蓄未设置";
  wishPercent.textContent = `${Math.round(wishProgress)}%`;
  wishBar.style.width = `${wishProgress}%`;
}

function renderChallenge() {
  challengeText.textContent = challenges[challengeIndex % challenges.length];
}

function renderInsights() {
  const monthRecords = records.filter((record) => record.date.startsWith(currentMonth()));
  const expenseRecords = monthRecords.filter((record) => record.type === "expense");
  const moodCounts = expenseRecords.reduce((counts, record) => {
    const mood = record.mood || "普通";
    counts[mood] = (counts[mood] || 0) + 1;
    return counts;
  }, {});
  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];
  const grouped = categories.expense
    .map((category) => ({
      category,
      total: expenseRecords
        .filter((record) => record.category === category)
        .reduce((sum, record) => sum + record.amount, 0),
    }))
    .sort((a, b) => b.total - a.total);
  const topCategory = grouped.find((item) => item.total > 0);
  const impulseTotal = expenseRecords
    .filter((record) => ["冲动", "后悔"].includes(record.mood))
    .reduce((sum, record) => sum + record.amount, 0);

  const insights = [
    topCategory
      ? `本月花得最多的是「${topCategory.category}」，共 ${formatMoney(topCategory.total)}。`
      : "本月还没有支出记录，先从今天第一笔开始吧。",
    topMood ? `支出时最常见的心情是「${topMood[0]}」，出现 ${topMood[1]} 次。` : "添加心情标签后，这里会生成消费情绪洞察。",
    impulseTotal
      ? `冲动或后悔消费合计 ${formatMoney(impulseTotal)}，下次可以先放进冷静清单。`
      : "目前没有冲动或后悔消费记录，保持这个节奏。",
  ];

  const moodItems = ["开心", "满足", "普通", "冲动", "后悔"].map((mood) => ({
    mood,
    count: moodCounts[mood] || 0,
  }));

  moodCloud.innerHTML = moodItems
    .map((item, index) => {
      const size = 58 + Math.min(item.count, 4) * 12;
      return `<span style="--size:${size}px; --delay:-${index * 0.4}s">${item.mood}<small>${item.count}</small></span>`;
    })
    .join("");

  insightList.innerHTML = insights.map((item) => `<p>${item}</p>`).join("");
}

function render() {
  const filteredRecords = getFilteredRecords();
  updateSummary(filteredRecords);
  renderRecords(filteredRecords);
  renderDonut(filteredRecords);
  renderTrend();
  renderGoals();
  renderChallenge();
  renderInsights();
}

function addRecord(event) {
  event.preventDefault();

  records.push({
    id: createId(),
    type: typeInput.value,
    category: categoryInput.value,
    amount: Number(amountInput.value),
    date: dateInput.value,
    note: noteInput.value.trim(),
    mood: moodInput.value,
  });

  saveRecords();
  entryForm.reset();
  typeInput.value = "expense";
  moodInput.value = "开心";
  dateInput.value = today();
  updateCategoryOptions();
  render();
}

function deleteRecord(id) {
  records = records.filter((record) => record.id !== id);
  saveRecords();
  render();
}

function saveGoalSettings() {
  settings = {
    budget: Number(budgetInput.value || 0),
    wishName: wishNameInput.value.trim() || "心愿基金",
    wishTarget: Number(wishTargetInput.value || 0),
    wishSaved: Number(wishSavedInput.value || 0),
  };
  saveSettings();
  render();
}

function nextChallenge() {
  challengeIndex = (challengeIndex + 1) % challenges.length;
  localStorage.setItem(CHALLENGE_KEY, String(challengeIndex));
  renderChallenge();
}

function exportCsv() {
  const rows = getFilteredRecords().map((record) => [
    record.date,
    record.type === "income" ? "收入" : "支出",
    record.category,
    record.mood || "普通",
    record.amount,
    record.note,
  ]);
  const header = ["日期", "类型", "分类", "心情", "金额", "备注"];
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "budget-records.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function seedRecords() {
  records = [
    { id: createId(), type: "income", category: "工资", amount: 8200, date: "2026-01-05", note: "一月工资", mood: "满足" },
    { id: createId(), type: "expense", category: "餐饮", amount: 1260, date: "2026-01-20", note: "日常餐饮", mood: "开心" },
    { id: createId(), type: "expense", category: "交通", amount: 320, date: "2026-02-11", note: "地铁打车", mood: "普通" },
    { id: createId(), type: "income", category: "兼职", amount: 1600, date: "2026-03-12", note: "周末兼职", mood: "满足" },
    { id: createId(), type: "expense", category: "学习", amount: 499, date: "2026-03-18", note: "课程会员", mood: "满足" },
    { id: createId(), type: "expense", category: "住房", amount: 2400, date: "2026-04-01", note: "房租", mood: "普通" },
    { id: createId(), type: "expense", category: "购物", amount: 880, date: "2026-05-08", note: "衣物和生活用品", mood: "冲动" },
    { id: createId(), type: "income", category: "奖金", amount: 1200, date: "2026-06-10", note: "项目奖金", mood: "开心" },
    { id: createId(), type: "expense", category: "娱乐", amount: 260, date: "2026-06-12", note: "电影聚餐", mood: "开心" },
    { id: createId(), type: "expense", category: "购物", amount: 520, date: "2026-06-13", note: "临时买的小物", mood: "后悔" },
  ];
  saveRecords();
  render();
}

typeInput.addEventListener("change", updateCategoryOptions);
entryForm.addEventListener("submit", addRecord);
monthFilter.addEventListener("input", render);
typeFilter.addEventListener("change", render);
categoryFilter.addEventListener("change", render);
searchFilter.addEventListener("input", render);
seedBtn.addEventListener("click", seedRecords);
exportBtn.addEventListener("click", exportCsv);
saveGoalsBtn.addEventListener("click", saveGoalSettings);
challengeBtn.addEventListener("click", nextChallenge);
recordsBody.addEventListener("click", (event) => {
  if (event.target.matches(".delete-btn")) {
    deleteRecord(event.target.dataset.id);
  }
});

dateInput.value = today();
updateCategoryOptions();
updateCategoryFilter();
render();
