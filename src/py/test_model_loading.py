import os
import pickle
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

MODEL_DIR = "/home/ubuntu/project_equine_oracle/models"
MODEL_FILES = [
    "feature_columns.pkl",
    "lightgbm_model.pkl",
    "random_forest_model.pkl",
    "gradient_boosting_model.pkl",
    "logistic_regression_model.pkl",
    "scaler.pkl",
    "lightgbm_ranker_large.pkl",
    "ranking_model.pkl"
]

def test_load_models():
    for filename in MODEL_FILES:
        path = os.path.join(MODEL_DIR, filename)
        if not os.path.exists(path):
            logger.warning(f"File not found: {filename}")
            continue
        
        logger.info(f"Attempting to load: {filename}")
        try:
            with open(path, 'rb') as f:
                pickle.load(f)
            logger.info(f"SUCCESS: {filename} loaded successfully.")
        except Exception as e:
            logger.error(f"FAILURE: {filename} failed to load with error: {e}")

if __name__ == '__main__':
    test_load_models()
