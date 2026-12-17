# 🛍️ Marketing Campaigns Analytics Dashboard

An interactive marketing analytics project analyzing **2,240 customer records** from direct marketing campaigns across demographics, product categories, sales channels, and campaign conversion rates. Includes a reproducible data-cleaning pipeline, automated integrity tests, a cleaned dataset for BI tools (Looker Studio / Google Sheets), and an interactive web dashboard.

---

## 📊 Key Findings & Metrics

- **Customer Base**: `2,240` unique customers (`2,236` excluding `4` flagged age/income outliers)
- **Total Spend**: `$1,356,988` (average `$605.80` per customer)
- **Total Purchases**: `33,291` across all channels (average `14.9` per customer)
- **Top Product Categories**: Wines (`$680,816` · `50.2%`) and Meat Products (`$373,968` · `27.6%`)
- **Channel Mix**: In-Store (`39.0%`), Web (`27.5%`), Catalog (`17.9%`), and Discount Deals (`15.6%`)
- **Campaign Performance**: Latest campaign achieved a `14.9%` response rate (`334` customers), compared to `1.3%`–`7.5%` across Campaigns 1–5
- **Top Market**: Spain (`SP`) leads with `48.2%` of total purchases
- **Complaint Impact**: Customers who filed complaints (`n = 21`, `0.94%`) spent `$376` on average vs. `$608` for non-complaining customers (`n = 2,219`)

---

## 🖥️ Dashboard Features

- **Interactive Cross-Filtering**: Filter all KPIs, charts, and records by Country, Education, Marital Status, Campaign Response, or exclude flagged outliers.
- **KPI Scorecards**: Total Customers, Total Spend, Total Purchases, Latest Campaign Response Rate, and Complaint Rate.
- **Visualizations**:
  - Spend by Product Category
  - Campaign Acceptance Rates (Campaigns 1–5 & Latest Response)
  - Education by Total Spend & Marital Status Distribution
  - Purchases by Channel (In-Store, Web, Catalog, Deals)
  - Cohort Purchases by Enrollment Month (`2012–2014` & `Jan–Dec` views)
  - Complaint Impact on Average Spend
  - Total Purchases by Country
- **Customer Records Table**: Searchable, sortable, and paginated view ranked by `Total_Spend` (descending).

---

## 📁 Dataset & Pipeline

- **Raw Data**: [`data/marketing_data.csv`](data/marketing_data.csv) (`2,240` rows, `28` columns)
- **Cleaned Data**: [`data/marketing_data_cleaned.csv`](data/marketing_data_cleaned.csv) (`2,240` rows, `42` columns)
- **Transformations**:
  - Parses currency-formatted `Income` strings and imputes `24` missing values via Education-group medians (`Income_Imputed` flag).
  - Standardizes `Dt_Customer` (`M/D/YY`) to ISO `YYYY-MM-DD` and extracts `Enrollment_Year_Month`.
  - Consolidates `Marital_Status_Clean` (`Alone` → `Single`; `YOLO`/`Absurd` → `Other`).
  - Derives `Age` (reference year `2014`), `Total_Spend`, `Total_Purchases`, `Total_Campaigns_Accepted`, and `Is_Outlier`.
- Detailed metric definitions are documented in [`docs/dashboard_structure.md`](docs/dashboard_structure.md).

---

## 🗂️ Project Structure

```text
FUTURE_DS_2/
├── data/
│   ├── marketing_data.csv            # Raw marketing dataset
│   └── marketing_data_cleaned.csv    # Cleaned dataset for BI & analysis
├── docs/                             # Interactive static web dashboard
│   ├── index.html
│   ├── styles.css
│   ├── charts.js
│   ├── app.js
│   ├── dashboard_structure.md
│   └── data/dashboard_data.json
├── scripts/
│   ├── clean_data.mjs                # Node.js data-cleaning pipeline
│   ├── clean_data.py                 # Python (Pandas) cleaning pipeline
│   └── serve.mjs                     # Local static server
├── tests/
│   └── verify_data.mjs               # Data integrity & metric tests
├── assets/                           # Looker Studio report exports
└── package.json
```

---

## 🚀 Run Locally

Requires **Node.js 18+**:

```bash
# Regenerate cleaned CSV and dashboard JSON
npm run clean-data

# Run data integrity tests
npm test

# Start local dashboard server at http://127.0.0.1:4173
npm start
```

Optional Python preprocessing:

```bash
pip install pandas
python scripts/clean_data.py
```

---

## 🛠️ Tech Stack

- **Data Processing**: Node.js, Python (Pandas)
- **Visualization**: HTML, CSS, Vanilla JavaScript (SVG), Looker Studio
- **Testing**: Node.js Built-in Test Runner (`node --test`)
