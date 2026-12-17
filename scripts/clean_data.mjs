/**
 * Reproducible data cleaning and feature-engineering pipeline for marketing_data.csv.
 * Outputs:
 *   1. data/marketing_data_cleaned.csv (for Looker Studio, Google Sheets, and Pandas)
 *   2. docs/data/dashboard_data.json (for the interactive web dashboard)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const RAW_CSV_PATH = path.join(ROOT, "data", "marketing_data.csv");
const CLEAN_CSV_PATH = path.join(ROOT, "data", "marketing_data_cleaned.csv");
const DASHBOARD_JSON_PATH = path.join(ROOT, "docs", "data", "dashboard_data.json");

// Dataset enrollments span 2012-07-30 to 2014-06-29, so 2014 is the campaign reference year.
const REFERENCE_YEAR = 2014;

const PRODUCT_COLS = [
  "MntWines",
  "MntFruits",
  "MntMeatProducts",
  "MntFishProducts",
  "MntSweetProducts",
  "MntGoldProds",
];

const CHANNEL_COLS = [
  "NumDealsPurchases",
  "NumWebPurchases",
  "NumCatalogPurchases",
  "NumStorePurchases",
];

const CAMPAIGN_COLS = [
  "AcceptedCmp1",
  "AcceptedCmp2",
  "AcceptedCmp3",
  "AcceptedCmp4",
  "AcceptedCmp5",
];

const MARITAL_MAP = {
  Alone: "Single",
  YOLO: "Other",
  Absurd: "Other",
};

/**
 * Parse RFC-4180 CSV text into an array of row objects.
 * @param {string} text
 * @returns {{ headers: string[], rows: Record<string, string>[] }}
 */
export function parseCsv(text) {
  const records = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.length > 1 || row[0] !== "") records.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  const [headers, ...body] = records;
  const rows = body.map((cells) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h.trim()] = (cells[idx] ?? "").trim();
    });
    return obj;
  });
  return { headers: headers.map((h) => h.trim()), rows };
}

/**
 * Parse M/D/YY date string strictly to avoid locale-based DD/MM vs MM/DD swaps.
 * @param {string} rawDate
 */
export function parseEnrollmentDate(rawDate) {
  const parts = rawDate.split("/");
  if (parts.length !== 3) {
    throw new Error(`Unexpected Dt_Customer format: "${rawDate}"`);
  }
  const month = Number(parts[0]);
  const day = Number(parts[1]);
  const yearTwo = Number(parts[2]);
  const year = yearTwo >= 70 ? 1900 + yearTwo : 2000 + yearTwo;

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Out-of-range Dt_Customer date: "${rawDate}"`);
  }

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return {
    iso: `${year}-${mm}-${dd}`,
    year,
    month,
    yearMonth: `${year}-${mm}`,
  };
}

/**
 * Parse currency string like "$84,835.00 " into a number or null if empty.
 * @param {string} rawIncome
 * @returns {number | null}
 */
export function parseIncome(rawIncome) {
  const cleaned = rawIncome.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function cleanDataset(rawCsvText) {
  const { rows } = parseCsv(rawCsvText);

  // First pass: parse incomes to compute group medians by Education for imputation.
  const incomesByEdu = new Map();
  const allValidIncomes = [];
  for (const r of rows) {
    const inc = parseIncome(r.Income);
    if (inc !== null && inc <= 200000) {
      allValidIncomes.push(inc);
      const list = incomesByEdu.get(r.Education) ?? [];
      list.push(inc);
      incomesByEdu.set(r.Education, list);
    }
  }
  const globalMedianIncome = median(allValidIncomes);
  const eduMedianIncome = new Map(
    [...incomesByEdu.entries()].map(([edu, vals]) => [edu, median(vals)])
  );

  const cleanedRows = rows.map((r) => {
    const yearBirth = Number(r.Year_Birth);
    const age = REFERENCE_YEAR - yearBirth;
    const isAgeOutlier = yearBirth < 1940;

    const rawIncomeNum = parseIncome(r.Income);
    const incomeMissing = rawIncomeNum === null;
    const income = incomeMissing
      ? eduMedianIncome.get(r.Education) ?? globalMedianIncome
      : rawIncomeNum;
    const isIncomeOutlier = income > 200000;

    const dt = parseEnrollmentDate(r.Dt_Customer);

    const nums = {};
    for (const col of [
      ...PRODUCT_COLS,
      ...CHANNEL_COLS,
      ...CAMPAIGN_COLS,
      "Kidhome",
      "Teenhome",
      "Recency",
      "NumWebVisitsMonth",
      "Response",
      "Complain",
    ]) {
      nums[col] = Number(r[col]);
    }

    const totalSpend = PRODUCT_COLS.reduce((sum, c) => sum + nums[c], 0);
    const totalPurchases = CHANNEL_COLS.reduce((sum, c) => sum + nums[c], 0);
    const totalPurchasesNoDeals =
      nums.NumWebPurchases + nums.NumCatalogPurchases + nums.NumStorePurchases;
    const totalCampaignsAccepted = CAMPAIGN_COLS.reduce((sum, c) => sum + nums[c], 0);

    return {
      ID: Number(r.ID),
      Year_Birth: yearBirth,
      Age: age,
      Education: r.Education,
      Marital_Status: r.Marital_Status,
      Marital_Status_Clean: MARITAL_MAP[r.Marital_Status] ?? r.Marital_Status,
      Income: income,
      Income_Imputed: incomeMissing,
      Kidhome: nums.Kidhome,
      Teenhome: nums.Teenhome,
      Total_Dependents: nums.Kidhome + nums.Teenhome,
      Dt_Customer: dt.iso,
      Enrollment_Year: dt.year,
      Enrollment_Month: dt.month,
      Enrollment_Year_Month: dt.yearMonth,
      Recency: nums.Recency,
      MntWines: nums.MntWines,
      MntFruits: nums.MntFruits,
      MntMeatProducts: nums.MntMeatProducts,
      MntFishProducts: nums.MntFishProducts,
      MntSweetProducts: nums.MntSweetProducts,
      MntGoldProds: nums.MntGoldProds,
      NumDealsPurchases: nums.NumDealsPurchases,
      NumWebPurchases: nums.NumWebPurchases,
      NumCatalogPurchases: nums.NumCatalogPurchases,
      NumStorePurchases: nums.NumStorePurchases,
      NumWebVisitsMonth: nums.NumWebVisitsMonth,
      AcceptedCmp1: nums.AcceptedCmp1,
      AcceptedCmp2: nums.AcceptedCmp2,
      AcceptedCmp3: nums.AcceptedCmp3,
      AcceptedCmp4: nums.AcceptedCmp4,
      AcceptedCmp5: nums.AcceptedCmp5,
      Response: nums.Response,
      Complain: nums.Complain,
      Country: r.Country,
      Total_Spend: totalSpend,
      Total_Purchases: totalPurchases,
      Total_Purchases_No_Deals: totalPurchasesNoDeals,
      Total_Campaigns_Accepted: totalCampaignsAccepted,
      Is_Age_Outlier: isAgeOutlier,
      Is_Income_Outlier: isIncomeOutlier,
      Is_Outlier: isAgeOutlier || isIncomeOutlier,
    };
  });

  return cleanedRows;
}

export function runPipeline() {
  const rawCsv = fs.readFileSync(RAW_CSV_PATH, "utf8");
  const cleanedRows = cleanDataset(rawCsv);

  const headers = Object.keys(cleanedRows[0]);
  const csvLines = [
    headers.join(","),
    ...cleanedRows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(",")),
  ];
  fs.writeFileSync(CLEAN_CSV_PATH, csvLines.join("\n") + "\n", "utf8");

  const payload = {
    metadata: {
      generatedAt: new Date().toISOString(),
      referenceYear: REFERENCE_YEAR,
      recordCount: cleanedRows.length,
      missingIncomeImputed: cleanedRows.filter((r) => r.Income_Imputed).length,
      outlierCount: cleanedRows.filter((r) => r.Is_Outlier).length,
    },
    records: cleanedRows,
  };
  fs.mkdirSync(path.dirname(DASHBOARD_JSON_PATH), { recursive: true });
  fs.writeFileSync(DASHBOARD_JSON_PATH, JSON.stringify(payload), "utf8");

  return payload.metadata;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const meta = runPipeline();
  console.log(
    `Cleaned ${meta.recordCount} records (${meta.missingIncomeImputed} imputed incomes, ${meta.outlierCount} outlier flags).`
  );
  console.log(`Wrote ${CLEAN_CSV_PATH}`);
  console.log(`Wrote ${DASHBOARD_JSON_PATH}`);
}
