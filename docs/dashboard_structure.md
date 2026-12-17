# Dashboard Structure & Metric Specifications

This document defines every KPI, chart, and calculated field used in both the interactive web dashboard (`docs/index.html`) and the Looker Studio setup (`data/marketing_data_cleaned.csv`).

## 1. Calculated Fields

| Field | Formula | Notes |
|---|---|---|
| `Age` | `2014 - Year_Birth` | Reference year `2014` matches the dataset's `2012-07` to `2014-06` enrollment window. |
| `Total_Spend` | `MntWines + MntFruits + MntMeatProducts + MntFishProducts + MntSweetProducts + MntGoldProds` | Total monetary spend (`$1,356,988` across all 2,240 customers). |
| `Total_Purchases` | `NumDealsPurchases + NumWebPurchases + NumCatalogPurchases + NumStorePurchases` | Total orders across all channels (`33,291`). |
| `Total_Purchases_No_Deals` | `NumWebPurchases + NumCatalogPurchases + NumStorePurchases` | Non-discounted channel purchases (`28,083`). |
| `Total_Campaigns_Accepted` | `AcceptedCmp1 + AcceptedCmp2 + AcceptedCmp3 + AcceptedCmp4 + AcceptedCmp5` | Count of prior campaigns accepted (`0`–`5`). |
| `Marital_Status_Clean` | `Alone -> Single`, `YOLO/Absurd -> Other` | Consolidates 7 anomalous rows into clean categories. |
| `Is_Outlier` | `(Year_Birth < 1940) OR (Income > 200000)` | Flags 4 records (`ID` `11004`, `1150`, `7829`, `9432`) for optional exclusion. |

## 2. Dashboard Components

1. **Global Filters**: `Country`, `Education`, `Marital_Status_Clean`, `Campaign Response`, and `Exclude Outliers` toggle.
2. **KPI Scorecards**:
   - **Total Customers**: `COUNT_DISTINCT(ID)` (`2,240`) + Average Age.
   - **Total Spend**: `SUM(Total_Spend)` (`$1.36M`) + Average Spend (`$605.80`).
   - **Total Purchases**: `SUM(Total_Purchases)` (`33.3K`) + Average Purchases (`14.9`).
   - **Latest Campaign Response**: `AVG(Response)` (`14.9%`, `334` accepted).
   - **Complaint Rate**: `AVG(Complain)` (`0.94%`, `21` customers).
3. **Spend by Product Category**: Horizontal bar chart comparing `SUM(MntWines)`, `SUM(MntMeatProducts)`, `SUM(MntGoldProds)`, `SUM(MntFishProducts)`, `SUM(MntSweetProducts)`, `SUM(MntFruits)`.
4. **Campaign Acceptance Rates**: Column chart comparing `AcceptedCmp1`–`AcceptedCmp5` and `Response`.
5. **Education by Total Spend**: Donut chart (`SUM(Total_Spend)` by `Education`).
6. **Marital Status Distribution**: Donut chart (`COUNT(ID)` by `Marital_Status_Clean`).
7. **Purchases by Channel**: Horizontal bar chart comparing `Store`, `Web`, `Catalog`, and `Deals`.
8. **Cohort Purchases by Enrollment Month**: Line/area chart of `SUM(Total_Purchases)` grouped by `Enrollment_Year_Month` (`2012-07` to `2014-06`) or `Enrollment_Month` (`Jan`–`Dec`).
9. **Complaint Impact on Average Spend**: Column chart comparing `AVG(Total_Spend)` for `Complain = 0` (`$608`) vs `Complain = 1` (`$376`).
10. **Total Purchases by Country**: Horizontal bar chart (`SUM(Total_Purchases)` by `Country`).
11. **Customer Records Table**: Paginated table sorted by `Total_Spend DESC` by default, with live search and column sorting.
