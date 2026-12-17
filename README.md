# 🛍️ Marketing Campaigns Analytics Dashboard

An interactive **Marketing Campaigns Analytics Dashboard** and reproducible data-cleaning pipeline built on **2,240 direct marketing customer records**. This repository includes both a **live-deployable static web dashboard** (`docs/`) and a **cleaned CSV dataset** (`data/marketing_data_cleaned.csv`) ready for **Looker Studio** or **Google Sheets**.

---

## ✨ Key Improvements & Bug Fixes (v2.0)

1. **Reproducible Data Pipeline Added**:
   - Added [`scripts/clean_data.mjs`](scripts/clean_data.mjs) (zero-dependency Node.js) and [`scripts/clean_data.py`](scripts/clean_data.py) (Pandas) to generate [`data/marketing_data_cleaned.csv`](data/marketing_data_cleaned.csv) and [`docs/data/dashboard_data.json`](docs/data/dashboard_data.json).
   - Properly parses currency strings (`"$84,835.00 "` → `84835`), imputes the `24` missing `Income` values using Education-group medians (with an `Income_Imputed` flag), consolidates noisy `Marital_Status` values (`Alone` → `Single`; `YOLO`/`Absurd` → `Other`), and flags `4` extreme outliers (`Year_Birth < 1940` or `Income > $200,000`).
2. **Fixed "Spend by Product Category" Chart**:
   - Previously plotted arbitrary `Total_Spend` numbers on the Y-axis and hid `MntWines` behind legend pagination. Now accurately aggregates total spend across all 6 product lines (`Wines: $680,816` [50.2%], `Meat: $373,968` [27.6%], etc.).
3. **Fixed "Purchases Over Time" Date Parsing & Labeling**:
   - Strictly parses `M/D/YY` `Dt_Customer` dates into ISO `YYYY-MM-DD`, eliminating the Oct–Dec zero-drop bug caused by locale date swaps, and clearly labels the chart as **Cohort Purchases by Enrollment Month**.
4. **Added Missing Campaign & Channel Analytics**:
   - Added **Campaign Acceptance Rates** (`AcceptedCmp1`–`5` and `Response`: `6.4%`, `1.3%`, `7.3%`, `7.5%`, `7.3%`, `14.9%`).
   - Added **Purchases by Channel** (`Store: 12,970`, `Web: 9,150`, `Catalog: 5,963`, `Deals: 5,208`).
5. **Clarified Complaint Impact & Sorted Top Customers**:
   - Labeled **Complaint Impact** explicitly as **Average Spend (`AVG`)** (`$608` for `n=2,219` vs. `$376` for `n=21`) and sorted the Customer Records table by `Total_Spend` descending with search and cross-filtering.

---

## 📁 Project Structure

```text
FUTURE_DS_2/
├── data/
│   ├── marketing_data.csv              # Raw dataset (2,240 rows, 28 columns)
│   └── marketing_data_cleaned.csv      # Cleaned & enriched dataset (42 columns)
├── docs/                               # Interactive web dashboard (GitHub Pages ready)
│   ├── index.html
│   ├── styles.css
│   ├── charts.js
│   ├── app.js
│   ├── dashboard_structure.md          # Metric & chart specifications
│   └── data/dashboard_data.json
├── scripts/
│   ├── clean_data.mjs                  # Node.js data-cleaning pipeline
│   ├── clean_data.py                   # Pandas data-cleaning pipeline
│   └── serve.mjs                       # Local preview server
├── tests/
│   └── verify_data.mjs                 # Automated data & metric integrity tests
├── assets/                             # Legacy Looker Studio exports for reference
├── package.json
└── README.md
```

---

## 🚀 Run Locally

Requires **Node.js 18+** (zero external npm packages needed):

```bash
# 1. Regenerate cleaned CSV and dashboard JSON from raw data
npm run clean-data

# 2. Run automated data integrity tests
npm test

# 3. Start the interactive dashboard locally
npm start
```

Then open `http://127.0.0.1:4173` in your browser.

*(Optional Python workflow)*:
```bash
pip install pandas
python scripts/clean_data.py
```

---

## 🌐 Live Site Deployment Options

Because the dashboard in `docs/` is 100% static HTML/CSS/JS with pre-generated JSON, you can deploy it for free in under 1 minute:

### Option 1: GitHub Pages (Recommended — Zero External Accounts)
1. Push this updated repository to GitHub (`dishagarg26/FUTURE_DS_2`).
2. Open your repository on GitHub → **Settings** → **Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose branch **`main`** and folder **`/docs`**, then click **Save**.
5. Your live dashboard will be available at:
   `https://dishagarg26.github.io/FUTURE_DS_2/`

### Option 2: Vercel / Netlify / Cloudflare Pages
- **Vercel**: Import `dishagarg26/FUTURE_DS_2`, set **Output Directory** to `docs`, and deploy (no build command needed).
- **Netlify**: Drag-and-drop the `docs/` folder or connect the repo with publish directory `docs`.
- **Cloudflare Pages**: Connect the repo with build output directory `docs`.

### Option 3: Looker Studio (BI Integration)
1. Upload [`data/marketing_data_cleaned.csv`](data/marketing_data_cleaned.csv) to Google Sheets.
2. Connect Looker Studio to that sheet and build charts using [`docs/dashboard_structure.md`](docs/dashboard_structure.md).

---

## 📊 Verified Dataset Highlights

- **Total Customers**: `2,240` (`2,236` excluding 4 flagged age/income outliers)
- **Total Spend**: `$1,356,988` (Avg: `$605.80`)
- **Total Purchases**: `33,291` (`Store`: 39.0%, `Web`: 27.5%, `Catalog`: 17.9%, `Deals`: 15.6%)
- **Top Product Categories**: Wines (`50.2%`), Meat Products (`27.6%`), Gold (`7.3%`)
- **Latest Campaign Response Rate**: `14.9%` (`334` customers); `Campaign 2` had the lowest uptake (`1.3%`).
- **Top Market**: Spain (`SP`) accounts for `48.2%` of all purchases.
