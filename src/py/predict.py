#!/usr/bin/env python3
"""
Prediction Script - Loads the trained LightGBM Ranker model and generates predictions
This script is called by the Node.js backend via child_process
"""

import sys
import json
import numpy as np
import joblib
from pathlib import Path

def load_model():
    """Load the trained LightGBM Ranker model"""
    try:
        model_path = Path(__file__).parent / 'ranking_model.pkl'
        
        if not model_path.exists():
            raise FileNotFoundError(f"Model not found at {model_path}")
        
        model = joblib.load(model_path)
        return model
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

def predict(model, features, horse_names):
    """
    Generate predictions using the loaded model
    
    Args:
        model: Loaded LightGBM Ranker model
        features: List of feature vectors for each horse
        horse_names: List of horse names corresponding to features
        
    Returns:
        List of predictions with scores
    """
    try:
        # Convert features to numpy array
        X = np.array(features, dtype=np.float32)
        
        # Generate predictions
        predictions = model.predict(X)
        
        # Get prediction scores (for ranking)
        if hasattr(model, 'predict_proba'):
            scores = model.predict_proba(X)
            if scores.ndim == 2:
                scores = scores[:, 1]  # Get probability of positive class
        else:
            scores = predictions
        
        # Format output
        results = []
        for i, (horse_name, score) in enumerate(zip(horse_names, scores)):
            results.append({
                "horse_name": horse_name,
                "predicted_score": float(score),
                "confidence": float(abs(score - 0.5) * 2) if 0 <= score <= 1 else 0.5
            })
        
        return results
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    try:
        # Read input from stdin
        input_data = json.loads(sys.stdin.read())
        
        features = input_data.get('features', [])
        horse_names = input_data.get('horse_names', [])
        
        if not features or not horse_names:
            raise ValueError("Missing features or horse_names in input")
        
        if len(features) != len(horse_names):
            raise ValueError("Number of features must match number of horse names")
        
        # Load model
        model = load_model()
        
        # Generate predictions
        predictions = predict(model, features, horse_names)
        
        # Output results as JSON
        print(json.dumps(predictions))
        
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)
