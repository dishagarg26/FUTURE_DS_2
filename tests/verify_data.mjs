import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseCsv, parseEnrollmentDate, parseIncome, runPipeline } from "../scripts/clean_data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("pipeline produces cleaned CSV and dashboard JSON with exact totals", () => {
  const meta = runPipeline();
  assert.equal(meta.recordCount, 2240);
  assert.equal(meta.missingIncomeImputed, 24);
  assert.equal(meta.outlierCount, 4);

  const jsonPayload = JSON.parse(
    fs.readFileSync(path.join(ROOT, "docs", "data", "dashboard_data.json"), "utf8")
  );
  const rows = jsonPayload.records;
  assert.equal(rows.length, 2240);

  const totalSpend = rows.reduce((s, r) => s + r.Total_Spend, 0);
  const totalPurchases = rows.reduce((s, r) => s + r.Total_Purchases, 0);
  assert.equal(totalSpend, 1356988);
  assert.equal(totalPurchases, 33291);

  // Verify product totals (MntWines must be #1 at 680,816).
  const wines = rows.reduce((s, r) => s + r.MntWines, 0);
  const meat = rows.reduce((s, r) => s + r.MntMeatProducts, 0);
  assert.equal(wines, 680816);
  assert.equal(meat, 373968);

  // Verify enrollment dates parsed properly across all 12 calendar months (Oct-Dec non-zero).
  const monthPurchases = new Map();
  for (const r of rows) {
    monthPurchases.set(
      r.Enrollment_Month,
      (monthPurchases.get(r.Enrollment_Month) ?? 0) + r.Total_Purchases
    );
  }
  assert.equal(monthPurchases.get(10), 3302);
  assert.equal(monthPurchases.get(11), 3116);
  assert.equal(monthPurchases.get(12), 2359);

  // Verify Marital_Status_Clean removes Alone/YOLO/Absurd noise.
  const cleanStatuses = new Set(rows.map((r) => r.Marital_Status_Clean));
  assert.deepEqual(
    [...cleanStatuses].sort(),
    ["Divorced", "Married", "Other", "Single", "Together", "Widow"]
  );

  // Verify cleaned CSV parses back cleanly with no missing numeric incomes.
  const cleanedCsvText = fs.readFileSync(
    path.join(ROOT, "data", "marketing_data_cleaned.csv"),
    "utf8"
  );
  const parsedClean = parseCsv(cleanedCsvText);
  assert.equal(parsedClean.rows.length, 2240);
  assert.ok(parsedClean.rows.every((r) => Number.isFinite(Number(r.Income))));
});

test("helpers handle currency formatting and M/D/YY dates strictly", () => {
  assert.equal(parseIncome("$84,835.00 "), 84835);
  assert.equal(parseIncome("  "), null);
  assert.deepEqual(parseEnrollmentDate("6/16/14"), {
    iso: "2014-06-16",
    year: 2014,
    month: 6,
    yearMonth: "2014-06",
  });
  assert.deepEqual(parseEnrollmentDate("10/5/12"), {
    iso: "2012-10-05",
    year: 2012,
    month: 10,
    yearMonth: "2012-10",
  });
});
