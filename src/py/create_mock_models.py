import pickle
import os
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import numpy as np

MODEL_DIR = "/home/ubuntu/project_equine_oracle/models"

# 1. Create a mock feature_columns.pkl
feature_columns = ['distance', 'year', 'month', 'day', 'day_of_week', 'week_of_year', 'distance_numeric', 'days_since_last_race', 'PREV_RACE_WON', 'WIN_STREAK', 'IMPLIED_PROBABILITY', 'NORMALIZED_VOLUME', 'MARKET_ACTIVITY_WINDOW_HOURS']
with open(os.path.join(MODEL_DIR, "feature_columns.pkl"), 'wb') as f:
    pickle.dump(feature_columns, f)

# 2. Create a mock scaler.pkl
scaler = StandardScaler()
# Fit with dummy data to make it a valid object
dummy_data = np.random.rand(10, len(feature_columns))
scaler.fit(dummy_data)
with open(os.path.join(MODEL_DIR, "scaler.pkl"), 'wb') as f:
    pickle.dump(scaler, f)

# 3. Create a mock Logistic Regression model (to replace one of the corrupted files)
mock_model = LogisticRegression()
# Fit with dummy data
mock_model.fit(dummy_data, np.random.randint(0, 2, 10))
with open(os.path.join(MODEL_DIR, "mock_logistic_regression_model.pkl"), 'wb') as f:
    pickle.dump(mock_model, f)

print("Mock feature_columns.pkl, scaler.pkl, and mock_logistic_regression_model.pkl created successfully.")
