import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
from sklearn.preprocessing import StandardScaler

def train_and_evaluate_models(file_path):
    """Loads processed data, trains multiple models, and evaluates their performance."""
    print(f"Loading processed data from {file_path}...")
    df = pd.read_csv(file_path)
    # Define features (X) and target (y)
    features = [col for col in df.columns if col not in ["horse_name", "date", "date_parsed", "position", "position_numeric", "details", "stakes", "is_winner"]]
    X = df[features]
    y = df["is_winner"]
    # Handle potential non-numeric columns that might have slipped through and ensure all are numeric
    X = X.select_dtypes(include=np.number)

    # Drop rows with any remaining NaN values in the feature set
    initial_rows = X.shape[0]
    X = X.dropna()
    rows_after_dropna = X.shape[0]
    if initial_rows > rows_after_dropna:
        print(f"Dropped {initial_rows - rows_after_dropna} rows with NaN values from features.")

    # Align target variable y with the cleaned X
    y = y.loc[X.index]

    # Split data into training and testing sets
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    # Scale numerical features (important for some models like Logistic Regression)
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Initialize models
    models = {
        "Logistic Regression": LogisticRegression(random_state=42, solver="liblinear"),
        "Random Forest": RandomForestClassifier(random_state=42),
        "Gradient Boosting": GradientBoostingClassifier(random_state=42)
    }

    results = {}

    for name, model in models.items():
        print(f"\nTraining {name}...")
        if name == "Logistic Regression": # Logistic Regression needs scaled data
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)
            y_proba = model.predict_proba(X_test_scaled)[:, 1]
        else:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test)[:, 1]

        # Evaluate model
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred)
        recall = recall_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred)
        roc_auc = roc_auc_score(y_test, y_proba)

        results[name] = {
            "Accuracy": accuracy,
            "Precision": precision,
            "Recall": recall,
            "F1-Score": f1,
            "ROC-AUC": roc_auc
        }
        print(f"{name} Performance:")
        for metric, value in results[name].items():
            print(f"  {metric}: {value:.4f}")

    # Save evaluation results to a text file
    with open("model_evaluation_results.txt", "w") as f:
        f.write("Machine Learning Model Evaluation Results:\n\n")
        for name, metrics in results.items():
            f.write(f"--- {name} ---\n")
            for metric, value in metrics.items():
                f.write(f"  {metric}: {value:.4f}\n")
            f.write("\n")
    print("Model evaluation results saved to model_evaluation_results.txt")

if __name__ == "__main__":
    processed_data_path = "racebase_processed_data.csv"
    train_and_evaluate_models(processed_data_path)

