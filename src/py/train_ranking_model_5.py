import numpy as np
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import ndcg_score
import joblib
import logging
import os

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def train_and_evaluate_ranker(data_path, group_sizes_path):
    """
    Trains a LightGBM Ranker model and evaluates its performance.
    """
    logger.info("Starting LightGBM Ranker training and evaluation...")

    # --- 1. Load Data ---
    try:
        df = pd.read_csv(data_path)
        group_sizes = np.load(group_sizes_path)
    except FileNotFoundError as e:
        logger.error(f"File not found: {e}. Exiting.")
        return

    # --- 2. Prepare Features and Target ---
    TARGET_COL = 'relevance_score'
    GROUP_COL = 'race_id'
    
    # Features: Exclude target, group, intermediate, and non-numeric columns
    feature_cols = [col for col in df.columns if col not in [TARGET_COL, GROUP_COL, 'position_numeric', 'group_id', 'horse_name']]
    
    X = df[feature_cols]
    y = df[TARGET_COL]
    
    # --- 3. Split Data (Time-Series Split) ---
    # Since the data is already sorted by race_id (which is based on date), 
    # we can use a simple split based on index for a time-series-like split.
    
    # Find the cumulative sum of group sizes to determine split point
    cum_groups = np.cumsum(group_sizes)
    
    # Split point: 80% for training, 20% for testing (based on number of races/groups)
    split_race_index = int(len(group_sizes) * 0.8)
    
    # The split row is the cumulative sum up to the split_race_index
    split_row = cum_groups[split_race_index - 1] if split_race_index > 0 else 0
    
    X_train, X_test = X.iloc[:split_row], X.iloc[split_row:]
    y_train, y_test = y.iloc[:split_row], y.iloc[split_row:]
    
    # Split group sizes
    group_train = group_sizes[:split_race_index]
    group_test = group_sizes[split_race_index:]
    
    logger.info(f"Training set size: {len(X_train)} rows, {len(group_train)} races")
    logger.info(f"Test set size: {len(X_test)} rows, {len(group_test)} races")

    # --- 4. Train LightGBM Ranker ---
    lgb_params = {
        'objective': 'lambdarank',
        'metric': 'ndcg',
        'ndcg_eval_at': [1, 2, 3, 4], # Evaluate for Trifecta (Top 3) and First Four (Top 4)
        'boosting_type': 'gbdt',
        'n_estimators': 500,
        'learning_rate': 0.05,
        'num_leaves': 31,
        'verbose': -1,
        'n_jobs': -1,
        'seed': 42
    }
    
    ranker = lgb.LGBMRanker(**lgb_params)
    
    # LightGBM requires the group sizes for training
    ranker.fit(X_train, y_train, group=group_train)
    
    # --- 5. Evaluate ---
    y_pred = ranker.predict(X_test)
    
    # Calculate NDCG@k for the test set
    ndcg_results = {}
    
    # Group test data by race_id
    test_races = df.iloc[split_row:].copy()
    test_races['predicted_score'] = y_pred
    
    # Calculate NDCG for each race and average
    for k in [1, 2, 3, 4]:
        ndcg_list = []
        for race_id, group in test_races.groupby(GROUP_COL):
            # True relevance scores (y_true)
            y_true = group[TARGET_COL].values
            # Predicted scores (y_pred)
            y_score = group['predicted_score'].values
            
            # Ensure there are at least 2 items to calculate NDCG (as required by sklearn)
            if len(y_true) > 1:
                # ndcg_score expects y_true and y_score to be 2D arrays