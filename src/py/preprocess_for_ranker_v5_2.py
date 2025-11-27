import pandas as pd
import numpy as np
import os
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# --- Configuration ---
CONSOLIDATED_DATA_PATH = "/home/ubuntu/consolidated_race_data.csv"
OUTPUT_DATA_PATH = "/home/ubuntu/racebase_ranking_data.csv"
OUTPUT_GROUP_SIZES_PATH = "/home/ubuntu/ranking_group_sizes.npy"

# Column indices based on inspection of the headerless CSV (0-indexed)
COL_TRACK_NAME = 1
COL_DATE = 3
COL_RACE_NUMBER = 16
COL_POSITION = 17 # Horse's position in the race
# --- End Configuration ---

def preprocess_data():
    """
    Loads the consolidated data and transforms it into the format required by the LightGBM Ranker,
    with a focus on memory efficiency by limiting one-hot encoding.
    """
    logger.info(f"Loading consolidated data from: {CONSOLIDATED_DATA_PATH}")
    try:
        # Load without header, as the file is headerless
        df = pd.read_csv(CONSOLIDATED_DATA_PATH, header=None, low_memory=False)
    except FileNotFoundError:
        logger.error(f"Consolidated data file not found at {CONSOLIDATED_DATA_PATH}. Aborting preprocessing.")
        return

    logger.info(f"Initial records: {len(df)}")

    # --- 1. Assign Column Names and Create Race ID ---
    # Rename the columns we need to work with
    df = df.rename(columns={
        COL_TRACK_NAME: 'track_name',
        COL_DATE: 'date',
        COL_RACE_NUMBER: 'race_number',
        COL_POSITION: 'position_numeric'
    })
    
    # Create a unique race identifier (Group ID)
    df['race_id'] = df['date'].astype(str) + '_' + df['track_name'].astype(str) + '_' + df['race_number'].astype(str)
    
    # --- 2. Clean Position Data and Create Target (Relevance Score) ---
    df = df[pd.to_numeric(df['position_numeric'], errors='coerce').notna()]
    df['position_numeric'] = df['position_numeric'].astype(int)
    
    max_pos = df.groupby('race_id')['position_numeric'].transform('max')
    df['relevance_score'] = max_pos - df['position_numeric'] + 1
    
    # --- 3. Feature Selection and Cleaning (Memory Efficient) ---
    
    # Create a list of all columns we want to keep
    # We keep the newly created columns and the original columns (0-15)
    COLS_TO_KEEP = [
        'race_id', 'relevance_score', 'position_numeric', 'track_name', 'date', 'race_number'
    ] + [col for col in df.columns if isinstance(col, int) and col < 16]
    
    # Select the columns
    df = df[COLS_TO_KEEP].copy()
    
    # --- Memory Optimization: Limit One-Hot Encoding ---
    
    # Drop the original columns used for grouping/target creation
    df = df.drop(columns=['date', 'race_number', 'position_numeric'])
    
    # Identify all remaining object columns (which are the high-cardinality features)
    high_cardinality_cols = df.select_dtypes(include=['object']).columns.tolist()
    high_cardinality_cols.remove('race_id')
    high_cardinality_cols.remove('track_name') # We will encode this one
    
    # Drop high-cardinality columns to save memory
    df = df.drop(columns=high_cardinality_cols)
    
    # One-Hot Encode 'track_name'
    df = pd.get_dummies(df, columns=['track_name'], dummy_na=False)
    
    # Fill remaining NaNs with 0 (simple imputation for numeric features)
    df = df.fillna(0)
    
    # --- 4. Sort and Calculate Group Sizes ---
    df = df.sort_values(by='race_id').reset_index(drop=True)
    
    # Calculate group sizes for LightGBM
    group_sizes = df.groupby('race_id').size().values
    
    logger.info(f"Final records after cleaning: {len(df)}")
    logger.info(f"Number of unique races (groups): {len(group_sizes)}")
    logger.info(f"Final number of features: {len(df.columns) - 2}") # -2 for race_id and relevance_score

    # --- 5. Save Data ---
    df.to_csv(OUTPUT_DATA_PATH, index=False)
    logger.info(f"Processed data saved to {OUTPUT_DATA_PATH}")
    
    np.save(OUTPUT_GROUP_SIZES_PATH, group_sizes)
    logger.info(f"Group sizes saved to {OUTPUT_GROUP_SIZES_PATH}")

if __name__ == "__main__":
    preprocess_data()
