import {
  renderDonut,
  renderHorizontalBars,
  renderLineArea,
  renderVerticalBars,
} from "./charts.js";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const state = {
  records: [],
  country: "ALL",
  education: "ALL",
  marital: "ALL",
  campaign: "ALL",
  excludeOutliers: false,
  timeMode: "yearMonth",
  search: "",
  sortKey: "Total_Spend",
  sortDir: "desc",
  page: 1,
  pageSize: 10,
};

const dom = {
  headerCount: document.getElementById("header-record-count"),
  filterCountry: document.getElementById("filter-country"),
  filterEducation: document.getElementById("filter-education"),
  filterMarital: document.getElementById("filter-marital"),
  filterCampaign: document.getElementById("filter-campaign"),
  toggleOutliers: document.getElementById("toggle-outliers"),
  resetBtn: document.getElementById("reset-filters"),
  filterSummary: document.getElementById("filter-summary"),
  kpiCustomers: document.getElementById("kpi-customers"),
  kpiCustomersMeta: document.getElementById("kpi-customers-meta"),
  kpiSpend: document.getElementById("kpi-spend"),
  kpiSpendMeta: document.getElementById("kpi-spend-meta"),
  kpiPurchases: document.getElementById("kpi-purchases"),
  kpiPurchasesMeta: document.getElementById("kpi-purchases-meta"),
  kpiResponse: document.getElementById("kpi-response"),
  kpiResponseMeta: document.getElementById("kpi-response-meta"),
  kpiComplain: document.getElementById("kpi-complain"),
  kpiComplainMeta: document.getElementById("kpi-complain-meta"),
  chartProductSpend: document.getElementById("chart-product-spend"),
  chartCampaigns: document.getElementById("chart-campaigns"),
  chartEducation: document.getElementById("chart-education"),
  chartMarital: document.getElementById("chart-marital"),
  chartChannels: document.getElementById("chart-channels"),
  chartTimeline: document.getElementById("chart-timeline"),
  chartComplain: document.getElementById("chart-complain"),
  chartCountry: document.getElementById("chart-country"),
  tableSearch: document.getElementById("table-search"),
  tableCount: document.getElementById("table-count"),
  tableBody: document.getElementById("customer-table-body"),
  prevBtn: document.getElementById("page-prev"),
  nextBtn: document.getElementById("page-next"),
  tooltip: document.getElementById("chart-tooltip"),
};

const fmtCurrency = (n) =>
  "$" + Math.round(n).toLocaleString("en-US");

const fmtCompactCurrency = (n) => {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return fmtCurrency(n);
};

const fmtCompactInt = (n) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString("en-US");
};

const fmtInt = (n) => Math.round(n).toLocaleString("en-US");

function populateSelect(selectEl, values) {
  for (const val of values) {
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = val;
    selectEl.appendChild(opt);
  }
}

function getFilteredRecords() {
  return state.records.filter((r) => {
    if (state.excludeOutliers && r.Is_Outlier) return false;
    if (state.country !== "ALL" && r.Country !== state.country) return false;
    if (state.education !== "ALL" && r.Education !== state.education) return false;
    if (state.marital !== "ALL" && r.Marital_Status_Clean !== state.marital) return false;
    if (state.campaign === "RESPONDED" && r.Response !== 1) return false;
    if (state.campaign === "ANY_CMP" && r.Total_Campaigns_Accepted === 0) return false;
    if (state.campaign === "NONE" && (r.Response !== 0 || r.Total_Campaigns_Accepted !== 0)) {
      return false;
    }
    return true;
  });
}

function groupSum(rows, keyFn, valFn) {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    map.set(k, (map.get(k) ?? 0) + valFn(r));
  }
  return [...map.entries()]
    .map(([key, value]) => ({ key, label: key, value }))
    .sort((a, b) => b.value - a.value);
}

function toggleCrossFilter(field, selectEl, value) {
  state[field] = state[field] === value ? "ALL" : value;
  selectEl.value = state[field];
  state.page = 1;
  renderAll();
}

function updateKpis(rows) {
  const n = rows.length;
  const totalSpend = rows.reduce((s, r) => s + r.Total_Spend, 0);
  const totalPurchases = rows.reduce((s, r) => s + r.Total_Purchases, 0);
  const avgAge = n ? rows.reduce((s, r) => s + r.Age, 0) / n : 0;
  const responded = rows.reduce((s, r) => s + r.Response, 0);
  const complained = rows.reduce((s, r) => s + r.Complain, 0);

  dom.headerCount.textContent = fmtInt(n);
  dom.filterSummary.textContent =
    n === state.records.length
      ? `Showing all ${fmtInt(n)} records`
      : `Filtered: ${fmtInt(n)} of ${fmtInt(state.records.length)} records`;

  dom.kpiCustomers.textContent = fmtInt(n);
  dom.kpiCustomersMeta.textContent = n ? `Avg Age (2014): ${avgAge.toFixed(1)} yrs` : "No records";

  dom.kpiSpend.textContent = fmtCompactCurrency(totalSpend);
  dom.kpiSpendMeta.textContent = n
    ? `Avg: $${(totalSpend / n).toFixed(2)} · Exact: ${fmtCurrency(totalSpend)}`
    : "$0";

  dom.kpiPurchases.textContent = fmtCompactInt(totalPurchases);
  dom.kpiPurchasesMeta.textContent = n
    ? `Avg: ${(totalPurchases / n).toFixed(1)} / customer · Exact: ${fmtInt(totalPurchases)}`
    : "0";

  const respRate = n ? (responded * 100) / n : 0;
  dom.kpiResponse.textContent = `${respRate.toFixed(1)}%`;
  dom.kpiResponseMeta.textContent = `${fmtInt(responded)} accepted latest campaign`;

  const compRate = n ? (complained * 100) / n : 0;
  dom.kpiComplain.textContent = `${compRate.toFixed(2)}%`;
  dom.kpiComplainMeta.textContent = `${fmtInt(complained)} customer${complained === 1 ? "" : "s"} complained`;
}

function updateCharts(rows) {
  // 1. Spend by Product Category (fixed to sum each category column).
  const productItems = [
    { key: "MntWines", label: "Wines", value: rows.reduce((s, r) => s + r.MntWines, 0) },
    { key: "MntMeatProducts", label: "Meat Products", value: rows.reduce((s, r) => s + r.MntMeatProducts, 0) },
    { key: "MntGoldProds", label: "Gold Products", value: rows.reduce((s, r) => s + r.MntGoldProds, 0) },
    { key: "MntFishProducts", label: "Fish Products", value: rows.reduce((s, r) => s + r.MntFishProducts, 0) },
    { key: "MntSweetProducts", label: "Sweet Products", value: rows.reduce((s, r) => s + r.MntSweetProducts, 0) },
    { key: "MntFruits", label: "Fruits", value: rows.reduce((s, r) => s + r.MntFruits, 0) },
  ].sort((a, b) => b.value - a.value);

  renderHorizontalBars(dom.chartProductSpend, productItems, {
    tooltipEl: dom.tooltip,
    formatValue: fmtCurrency,
  });

  // 2. Campaign Acceptance Rates.
  const n = rows.length || 1;
  const campaigns = [
    { key: "AcceptedCmp1", label: "Cmp 1" },
    { key: "AcceptedCmp2", label: "Cmp 2" },
    { key: "AcceptedCmp3", label: "Cmp 3" },
    { key: "AcceptedCmp4", label: "Cmp 4" },
    { key: "AcceptedCmp5", label: "Cmp 5" },
    { key: "Response", label: "Latest", color: "#0f766e" },
  ].map((c) => {
    const count = rows.reduce((s, r) => s + r[c.key], 0);
    return {
      label: c.label,
      value: Number(((count * 100) / n).toFixed(2)),
      color: c.color,
      extra: `${fmtInt(count)} of ${fmtInt(rows.length)} customers`,
    };
  });

  renderVerticalBars(dom.chartCampaigns, rows.length ? campaigns : [], {
    tooltipEl: dom.tooltip,
    formatValue: (v) => `${v.toFixed(1)}%`,
    ySuffix: "%",
  });

  // 3. Education by Total Spend.
  renderDonut(
    dom.chartEducation,
    groupSum(rows, (r) => r.Education, (r) => r.Total_Spend),
    {
      tooltipEl: dom.tooltip,
      formatValue: fmtCompactCurrency,
      activeKey: state.education,
      onClick: (val) => toggleCrossFilter("education", dom.filterEducation, val),
    }
  );

  // 4. Marital Status by Record Count.
  renderDonut(
    dom.chartMarital,
    groupSum(rows, (r) => r.Marital_Status_Clean, () => 1),
    {
      tooltipEl: dom.tooltip,
      formatValue: fmtInt,
      activeKey: state.marital,
      onClick: (val) => toggleCrossFilter("marital", dom.filterMarital, val),
    }
  );

  // 5. Purchases by Channel.
  const channelItems = [
    { key: "NumStorePurchases", label: "In-Store", value: rows.reduce((s, r) => s + r.NumStorePurchases, 0) },
    { key: "NumWebPurchases", label: "Web", value: rows.reduce((s, r) => s + r.NumWebPurchases, 0) },
    { key: "NumCatalogPurchases", label: "Catalog", value: rows.reduce((s, r) => s + r.NumCatalogPurchases, 0) },
    { key: "NumDealsPurchases", label: "Deals", value: rows.reduce((s, r) => s + r.NumDealsPurchases, 0) },
  ].sort((a, b) => b.value - a.value);

  renderHorizontalBars(dom.chartChannels, channelItems, {
    tooltipEl: dom.tooltip,
    formatValue: fmtInt,
  });

  // 6. Cohort Purchases by Enrollment Month (fixed date parsing across all months).
  const timelineMap = new Map();
  if (state.timeMode === "calendarMonth") {
    for (let m = 1; m <= 12; m++) {
      timelineMap.set(m, { label: MONTH_NAMES[m - 1], value: 0, customers: 0 });
    }
    for (const r of rows) {
      const entry = timelineMap.get(r.Enrollment_Month);
      entry.value += r.Total_Purchases;
      entry.customers += 1;
    }
    renderLineArea(dom.chartTimeline, rows.length ? [...timelineMap.values()] : [], {
      tooltipEl: dom.tooltip,
      formatValue: fmtInt,
    });
  } else {
    for (const r of rows) {
      const prev = timelineMap.get(r.Enrollment_Year_Month) ?? {
        label: r.Enrollment_Year_Month,
        value: 0,
        customers: 0,
      };
      prev.value += r.Total_Purchases;
      prev.customers += 1;
      timelineMap.set(r.Enrollment_Year_Month, prev);
    }
    const sortedSeries = [...timelineMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => val);
    renderLineArea(dom.chartTimeline, sortedSeries, {
      tooltipEl: dom.tooltip,
      formatValue: fmtInt,
    });
  }

  // 7. Complaint Impact on Average Spend.
  const noComp = rows.filter((r) => r.Complain === 0);
  const yesComp = rows.filter((r) => r.Complain === 1);
  const complainBars = [];
  if (noComp.length) {
    const avg0 = noComp.reduce((s, r) => s + r.Total_Spend, 0) / noComp.length;
    complainBars.push({
      label: `No Complaint (n=${noComp.length})`,
      value: avg0,
      color: "#0d9488",
      extra: "Average monetary spend",
    });
  }
  if (yesComp.length) {
    const avg1 = yesComp.reduce((s, r) => s + r.Total_Spend, 0) / yesComp.length;
    complainBars.push({
      label: `Complained (n=${yesComp.length})`,
      value: avg1,
      color: "#d97706",
      extra: "Average monetary spend",
    });
  }
  renderVerticalBars(dom.chartComplain, complainBars, {
    tooltipEl: dom.tooltip,
    formatValue: fmtCurrency,
  });

  // 8. Total Purchases by Country.
  renderHorizontalBars(
    dom.chartCountry,
    groupSum(rows, (r) => r.Country, (r) => r.Total_Purchases),
    {
      tooltipEl: dom.tooltip,
      formatValue: fmtInt,
      activeKey: state.country,
      onClick: (val) => toggleCrossFilter("country", dom.filterCountry, val),
    }
  );
}

function updateTable(rows) {
  const q = state.search.trim().toLowerCase();
  const searched = q
    ? rows.filter(
        (r) =>
          String(r.ID).includes(q) ||
          r.Country.toLowerCase().includes(q) ||
          r.Education.toLowerCase().includes(q) ||
          r.Marital_Status_Clean.toLowerCase().includes(q)
      )
    : rows;

  const sorted = [...searched].sort((a, b) => {
    const av = a[state.sortKey];
    const bv = b[state.sortKey];
    const cmp =
      typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv));
    return state.sortDir === "asc" ? cmp : -cmp;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / state.pageSize));
  if (state.page > totalPages) state.page = totalPages;

  const start = (state.page - 1) * state.pageSize;
  const pageRows = sorted.slice(start, start + state.pageSize);

  dom.tableCount.textContent = sorted.length
    ? `${start + 1} – ${start + pageRows.length} of ${fmtInt(sorted.length)}`
    : "0 records";
  dom.prevBtn.disabled = state.page <= 1;
  dom.nextBtn.disabled = state.page >= totalPages;

  if (!pageRows.length) {
    dom.tableBody.innerHTML =
      '<tr><td colspan="10" class="empty-state">No customer records match your filters.</td></tr>';
    return;
  }

  dom.tableBody.innerHTML = pageRows
    .map(
      (r) => `
      <tr>
        <td>${r.ID}${r.Is_Outlier ? '<span class="outlier-tag" title="Flagged outlier">★</span>' : ""}</td>
        <td>${r.Age}</td>
        <td>${r.Education}</td>
        <td>${r.Marital_Status_Clean}</td>
        <td>${fmtCurrency(r.Income)}${r.Income_Imputed ? '<span class="outlier-tag" title="Median imputed">~</span>' : ""}</td>
        <td>${r.Country}</td>
        <td><strong>${fmtCurrency(r.Total_Spend)}</strong></td>
        <td>${r.Total_Purchases}</td>
        <td>${r.Total_Campaigns_Accepted}</td>
        <td>${r.Response ? '<span class="pill-yes">Yes</span>' : '<span class="pill-no">No</span>'}</td>
      </tr>`
    )
    .join("");
}

function renderAll() {
  const filtered = getFilteredRecords();
  updateKpis(filtered);
  updateCharts(filtered);
  updateTable(filtered);
}

function wireEvents() {
  dom.filterCountry.addEventListener("change", (e) => {
    state.country = e.target.value;
    state.page = 1;
    renderAll();
  });
  dom.filterEducation.addEventListener("change", (e) => {
    state.education = e.target.value;
    state.page = 1;
    renderAll();
  });
  dom.filterMarital.addEventListener("change", (e) => {
    state.marital = e.target.value;
    state.page = 1;
    renderAll();
  });
  dom.filterCampaign.addEventListener("change", (e) => {
    state.campaign = e.target.value;
    state.page = 1;
    renderAll();
  });
  dom.toggleOutliers.addEventListener("change", (e) => {
    state.excludeOutliers = e.target.checked;
    state.page = 1;
    renderAll();
  });
  dom.resetBtn.addEventListener("click", () => {
    state.country = "ALL";
    state.education = "ALL";
    state.marital = "ALL";
    state.campaign = "ALL";
    state.excludeOutliers = false;
    state.search = "";
    state.page = 1;
    dom.filterCountry.value = "ALL";
    dom.filterEducation.value = "ALL";
    dom.filterMarital.value = "ALL";
    dom.filterCampaign.value = "ALL";
    dom.toggleOutliers.checked = false;
    dom.tableSearch.value = "";
    renderAll();
  });

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.timeMode = btn.dataset.timeMode;
      renderAll();
    });
  });

  dom.tableSearch.addEventListener("input", (e) => {
    state.search = e.target.value;
    state.page = 1;
    updateTable(getFilteredRecords());
  });

  dom.prevBtn.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      updateTable(getFilteredRecords());
    }
  });

  dom.nextBtn.addEventListener("click", () => {
    state.page += 1;
    updateTable(getFilteredRecords());
  });

  document.querySelectorAll("thead th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
      } else {
        state.sortKey = key;
        state.sortDir = "desc";
      }
      document.querySelectorAll("thead th").forEach((h) => h.classList.remove("sort-asc", "sort-desc"));
      th.classList.add(state.sortDir === "asc" ? "sort-asc" : "sort-desc");
      state.page = 1;
      updateTable(getFilteredRecords());
    });
  });
}

async function init() {
  const res = await fetch("./data/dashboard_data.json");
  if (!res.ok) {
    throw new Error(`Failed to load dashboard_data.json (${res.status})`);
  }
  const payload = await res.json();
  state.records = payload.records;

  populateSelect(
    dom.filterCountry,
    [...new Set(state.records.map((r) => r.Country))].sort()
  );
  populateSelect(
    dom.filterEducation,
    [...new Set(state.records.map((r) => r.Education))].sort()
  );
  populateSelect(
    dom.filterMarital,
    [...new Set(state.records.map((r) => r.Marital_Status_Clean))].sort()
  );

  wireEvents();
  renderAll();
}

init().catch((err) => {
  console.error(err);
  document.querySelector("main").innerHTML =
    `<div class="card"><div class="empty-state">Unable to load dashboard data: ${err.message}</div></div>`;
});
