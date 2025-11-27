"""
Script to train models and save them for use by the prediction API.
This script trains the machine learning models on the processed data
and saves them along with the scaler and feature columns.
"""

import pandas as pd
import numpy as np
import joblib
import pickle
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score

def train_and_save_models(processed_data_path):
    """Load processed data, train models, and save them."""
    
    print(f"Loading processed data from {processed_data_path}...")
    df = pd.read_csv(processed_data_path)
    
    # Define features and target
    features = [col for col in df.columns if col not in [
        "horse_name", "date", "date_parsed", "position", "position_numeric",
        "details", "stakes", "is_winner"
    ]]
    
    X = df[features]
    y = df["is_winner"]
    
    # Handle non-numeric columns
    X = X.select_dtypes(include=np.number)
    
    # Drop rows with NaN values
    initial_rows = X.shape[0]
    X = X.dropna()
    rows_after_dropna = X.shape[0]
    print(f"Dropped {initial_rows - rows_after_dropna} rows with NaN values.")
    
    # Align target variable
    y = y.loc[X.index]
    
    # Save feature columns for later use
    feature_columns = X.columns.tolist()
    with open('feature_columns.pkl', 'wb') as f:
        pickle.dump(feature_columns, f)
    print(f"Saved {len(feature_columns)} feature columns.")
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # Scale data
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Save scaler
    joblib.dump(scaler, 'scaler.pkl')
    print("Saved scaler.")
    
    # Train models
    models = {
        'gradient_boosting': GradientBoostingClassifier(random_state=42),
        'random_forest': RandomForestClassifier(random_state=42),
        'logistic_regression': LogisticRegression(random_state=42, solver='liblinear')
    }
    
    print("\nTraining models...")
    for name, model in models.items():
        print(f"\nTraining {name}...")
        
        if name == 'logistic_regression':
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)
            y_proba = model.predict_proba(X_test_scaled)[:, 1]
        else:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test)[:, 1]
        
        # Evaluate
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred)
        recall = recall_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred)
        roc_auc = roc_auc_score(y_test, y_proba)
        
        print(f"  Accuracy: {accuracy:.4f}")
        print(f"  Precision: {precision:.4f}")
        print(f"  Recall: {recall:.4f}")
        print(f"  F1-Score: {f1:.4f}")
        print(f"  ROC-AUC: {roc_auc:.4f}")
        
        # Save model
        joblib.dump(model, f'{name}_model.pkl')
        print(f"  Saved {name}_model.pkl")
    
    print("\nAll models saved successfully!")

if __name__ == "__main__":
    train_and_save_models("racebase_processed_data.csv")

