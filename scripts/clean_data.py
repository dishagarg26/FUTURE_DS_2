"""Reproducible Pandas data-cleaning script for marketing_data.csv.

Produces data/marketing_data_cleaned.csv with identical transformations to
scripts/clean_data.mjs for Looker Studio, Google Sheets, and Python workflows.
"""

from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "data" / "marketing_data.csv"
CLEAN_CSV = ROOT / "data" / "marketing_data_cleaned.csv"

REFERENCE_YEAR = 2014
PRODUCT_COLS = [
    "MntWines",
    "MntFruits",
    "MntMeatProducts",
    "MntFishProducts",
    "MntSweetProducts",
    "MntGoldProds",
]
CHANNEL_COLS = [
    "NumDealsPurchases",
    "NumWebPurchases",
    "NumCatalogPurchases",
    "NumStorePurchases",
]
CAMPAIGN_COLS = [
    "AcceptedCmp1",
    "AcceptedCmp2",
    "AcceptedCmp3",
    "AcceptedCmp4",
    "AcceptedCmp5",
]
MARITAL_MAP = {"Alone": "Single", "YOLO": "Other", "Absurd": "Other"}


def clean_marketing_data(df: pd.DataFrame) -> pd.DataFrame:
    """Clean raw marketing dataset and derive analytics features."""
    df = df.copy()
    df.columns = [c.strip() for c in df.columns]

    # Parse Income currency strings ("$84,835.00 ") into numeric floats.
    raw_income = (
        df["Income"]
        .astype(str)
        .str.replace(r"[$,\s]", "", regex=True)
        .replace({"": None, "nan": None, "None": None})
    )
    df["Income"] = pd.to_numeric(raw_income, errors="coerce")
    df["Income_Imputed"] = df["Income"].isna()

    # Impute missing incomes using Education-group median (excluding extreme outliers).
    valid_mask = df["Income"].notna() & (df["Income"] <= 200_000)
    edu_medians = df.loc[valid_mask].groupby("Education")["Income"].median()
    global_median = df.loc[valid_mask, "Income"].median()
    df.loc[df["Income_Imputed"], "Income"] = (
        df.loc[df["Income_Imputed"], "Education"].map(edu_medians).fillna(global_median)
    )

    # Parse M/D/YY enrollment dates explicitly to avoid DD/MM vs MM/DD swaps.
    dt = pd.to_datetime(df["Dt_Customer"].str.strip(), format="%m/%d/%y")
    df["Dt_Customer"] = dt.dt.strftime("%Y-%m-%d")
    df["Enrollment_Year"] = dt.dt.year
    df["Enrollment_Month"] = dt.dt.month
    df["Enrollment_Year_Month"] = dt.dt.strftime("%Y-%m")

    # Demographics & derived features.
    df["Age"] = REFERENCE_YEAR - df["Year_Birth"]
    df["Marital_Status_Clean"] = df["Marital_Status"].replace(MARITAL_MAP)
    df["Total_Dependents"] = df["Kidhome"] + df["Teenhome"]

    # Spend, purchases, and campaign metrics.
    df["Total_Spend"] = df[PRODUCT_COLS].sum(axis=1)
    df["Total_Purchases"] = df[CHANNEL_COLS].sum(axis=1)
    df["Total_Purchases_No_Deals"] = df[
        ["NumWebPurchases", "NumCatalogPurchases", "NumStorePurchases"]
    ].sum(axis=1)
    df["Total_Campaigns_Accepted"] = df[CAMPAIGN_COLS].sum(axis=1)

    # Outlier flags (non-destructive so analysts can toggle filtering).
    df["Is_Age_Outlier"] = df["Year_Birth"] < 1940
    df["Is_Income_Outlier"] = df["Income"] > 200_000
    df["Is_Outlier"] = df["Is_Age_Outlier"] | df["Is_Income_Outlier"]
    return df


def main() -> None:
    raw_df = pd.read_csv(RAW_CSV)
    cleaned_df = clean_marketing_data(raw_df)
    cleaned_df.to_csv(CLEAN_CSV, index=False)
    print(
        f"Cleaned {len(cleaned_df)} rows -> {CLEAN_CSV} "
        f"(imputed={int(cleaned_df['Income_Imputed'].sum())}, "
        f"outliers={int(cleaned_df['Is_Outlier'].sum())})"
    )


if __name__ == "__main__":
    main()
