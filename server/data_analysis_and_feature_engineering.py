import pandas as pd
import sys
import numpy as np
import re

def load_and_explore_data(file_path):
    """Loads the data, performs initial exploration, and saves findings."""
    print(f"Loading data from {file_path}...")
    df = pd.read_csv(file_path)
    
    print("\nInitial Data Overview:")
    print(df.head())
    print("\nData Info:")
    print(df.info())
    print("\nMissing Values:")
    print(df.isnull().sum())
    print("\nUnique values in key categorical columns:")
    for col in ["track", "race_type", "position"]:
        if col in df.columns:
            print(f"{col}: {df[col].nunique()} unique values")
            print(df[col].value_counts().head())

    # Save initial findings to a text file
    with open("data_exploration_findings.txt", "w") as f:
        f.write("Initial Data Overview:\n")
        f.write(df.head().to_string())
        f.write("\n\nData Info:\n")
        df.info(buf=f)
        f.write("\n\nMissing Values:\n")
        f.write(df.isnull().sum().to_string())
        f.write("\n\nUnique values in key categorical columns:\n")
        for col in ["track", "race_type", "position"]:
            if col in df.columns:
                f.write(f"{col}: {df[col].nunique()} unique values\n")
                f.write(df[col].value_counts().head().to_string())
                f.write("\n\n")
    print("Initial data exploration findings saved to data_exploration_findings.txt")
    return df

def feature_engineer_data(df):
    """Performs feature engineering on the DataFrame."""
    print("\nStarting Feature Engineering...")

    # Convert 'date' to datetime objects
    def parse_date(date_str):
        try:
            day, month_abbr, year_short = date_str.split()
            year = int(year_short)
            if 0 <= year <= 24: # Assuming 2000-2024
                full_year = 2000 + year
            else: # Assuming 1997-1999
                full_year = 1900 + year
            return pd.to_datetime(f"{day} {month_abbr} {full_year}", format='%d %b %Y')
        except ValueError:
            return pd.NaT

    df["date_parsed"] = df["date"].apply(parse_date)
    df = df.dropna(subset=["date_parsed"])
    df["year"] = df["date_parsed"].dt.year
    df["month"] = df["date_parsed"].dt.month
    df["day"] = df["date_parsed"].dt.day
    df["day_of_week"] = df["date_parsed"].dt.dayofweek # Monday=0, Sunday=6
    df["week_of_year"] = df["date_parsed"].dt.isocalendar().week.astype(int)

    # Convert distance to numerical (assuming it's in meters, remove 'm' if present)
    df["distance_numeric"] = df["distance"].astype(str).str.replace('m', '', regex=False).astype(float)

    # Simplify position to numerical (1st, 2nd, 3rd, etc. -> 1, 2, 3, etc. and others to a high number)
    def clean_position(pos_str):
        if isinstance(pos_str, str):
            match = re.match(r'(\d+)(st|nd|rd|th)', pos_str.lower())
            if match:
                return int(match.group(1))
            elif pos_str.lower() == 'fell':
                return 999 # Assign a high number for 'fell'
            elif pos_str.lower() == 'pulled up':
                return 998 # Assign a high number for 'pulled up'
            elif pos_str.lower() == 'disqualified':
                return 997 # Assign a high number for 'disqualified'
        return np.nan

    df["position_numeric"] = df["position"].apply(clean_position)
    df["is_winner"] = (df["position_numeric"] == 1).astype(int)
    df["is_top3"] = (df["position_numeric"] <= 3).astype(int)

    # Feature: Days since last race for each horse
    df = df.sort_values(by=["horse_name", "date_parsed"])
    df["days_since_last_race"] = df.groupby("horse_name")["date_parsed"].diff().dt.days

    # Feature: Horse winning streak (shifted to prevent data leakage)
    df["winning_streak"] = df.groupby("horse_name")["is_winner"].shift(1).fillna(0).transform(lambda x:
        x.groupby((x == 0).cumsum()).cumsum().where(x == 1, 0)
    )

    # Feature: Horse losing streak (shifted to prevent data leakage)
    df["losing_streak"] = df.groupby("horse_name")["is_winner"].shift(1).fillna(0).transform(lambda x:
        x.groupby((x == 1).cumsum()).cumcount().where(x == 0, 0)
    )

    # --- New Sequential and Market Features (from Oracle Engine Proposal) ---
    
    # 1. Sequential Performance Features (PREV_RACE_WON and WIN_STREAK are already calculated as 'is_winner' and 'winning_streak' in the original script. We will rename them for consistency with the proposal.)
    df = df.rename(columns={'is_winner': 'PREV_RACE_WON', 'winning_streak': 'WIN_STREAK'})
    
    # Recalculate WIN_STREAK to match the logic from the global analysis for robustness
    df_horse_sorted = df.sort_values(by=['horse_name', 'date_parsed']).reset_index(drop=True)
    df_horse_sorted['PREV_RACE_WON'] = (
        df_horse_sorted.groupby('horse_name')['PREV_RACE_WON'].shift(1)
    ).fillna(0).astype(int)
    df_horse_sorted['WIN_STREAK'] = df_horse_sorted.groupby('horse_name')['PREV_RACE_WON'].transform(
        lambda x: x.groupby((x.diff() != 0).cumsum()).cumsum()
    )
    df = df.merge(
        df_horse_sorted[['horse_name', 'date_parsed', 'PREV_RACE_WON', 'WIN_STREAK']],
        on=['horse_name', 'date_parsed'],
        how='left',
        suffixes=('_old', '_new')
    ).fillna(0)
    df['PREV_RACE_WON'] = df['PREV_RACE_WON_new']
    df['WIN_STREAK'] = df['WIN_STREAK_new']
    df = df.drop(columns=['PREV_RACE_WON_old', 'WIN_STREAK_old', 'PREV_RACE_WON_new', 'WIN_STREAK_new'], errors='ignore')
    
    # 2. Market Efficiency Features
    
    # IMPLIED_PROBABILITY
    # Assuming 'odds' column exists in the raw data
    if 'odds' in df.columns:
        df['IMPLIED_PROBABILITY'] = 1 / df['odds']
    else:
        df['IMPLIED_PROBABILITY'] = 0.0 # Placeholder if odds is missing
    
    # NORMALIZED_VOLUME
    # Assuming 'volume_matched' column exists in the raw data
    if 'volume_matched' in df.columns:
        df['race_key'] = df['date_parsed'].astype(str) + '_' + df['track']
        df['NORMALIZED_VOLUME'] = df.groupby('race_key')['volume_matched'].transform(lambda x: x / x.sum())
        df = df.drop(columns=['race_key'])
    else:
        df['NORMALIZED_VOLUME'] = 0.0 # Placeholder if volume is missing
        
    # MARKET_ACTIVITY_WINDOW_HOURS
    # Since the raw data from the original project does not contain 'latest_taken' and 'first_taken',
    # we will use a placeholder and document the need for this data.
    df['MARKET_ACTIVITY_WINDOW_HOURS'] = 0.0 

    # One-hot encode categorical features (track, race_type)
    df = pd.get_dummies(df, columns=["track", "race_type"], prefix=["track", "race_type"])

    # Impute missing numerical values (e.g., from days_since_last_race, winning_streak, losing_streak)
    # For simplicity, using mean imputation for now. More sophisticated methods can be explored later.
    # Only impute columns that are expected to be numeric and might have NaNs introduced by feature engineering
    numeric_cols_to_impute = ["days_since_last_race", "winning_streak", "losing_streak", "distance_numeric", "position_numeric", "year", "month", "day", "day_of_week", "week_of_year"]
    for col in numeric_cols_to_impute:
        if col in df.columns and df[col].isnull().any():
            df[col] = df[col].fillna(df[col].mean())

    print("Feature Engineering Complete. New features added and missing numerical values imputed.")
    print("\nDataFrame after Feature Engineering:")
    print(df.head())
    print("\nNew Data Info:")
    print(df.info())
    
    # Save the processed data
    df.to_csv(output_path, index=False)
    print(f"Processed data saved to {output_path}")
    return df

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        file_path = sys.argv[1]
    else:
        print("Error: Please provide the path to the historical data file as the first argument.")
        sys.exit(1)
    
    if len(sys.argv) > 2:
        output_path = sys.argv[2]
    else:
        output_path = "racebase_processed_data.csv"
    df_raw = load_and_explore_data(file_path)
    if not df_raw.empty:
        df_processed = feature_engineer_data(df_raw)
    else:
        print("No data to process.")

