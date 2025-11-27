#!/usr/bin/env python3
"""
Model Service: Loads and uses the trained LightGBM ranking model for predictions.
This service is called from the Node.js backend via subprocess.
"""

import sys
import json
import pickle
import numpy as np
import pandas as pd
from pathlib import Path

# Load the model
MODEL_PATH = Path(__file__).parent / "models" / "ranking_model.pkl"

def load_model():
    """Load the trained LightGBM ranking model."""
    try:
        with open(MODEL_PATH, 'rb') as f:
            model = pickle.load(f)
        return model
    except FileNotFoundError:
        print(f"Error: Model file not found at {MODEL_PATH}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error loading model: {e}", file=sys.stderr)
        sys.exit(1)

def predict(horses_data):
    """
    Generate predictions using the LightGBM ranking model.
    
    Args:
        horses_data: List of dictionaries containing horse features
        
    Returns:
        List of predictions with ranks and confidence scores
    """
    model = load_model()
    
    # Extract feature columns (all except horseName)
    feature_columns = [
        'distanceNumeric', 'daysSinceLastRace', 'horseRankRollingMean',
        'horseRankRollingStd', 'horseTop3RateRollingMean', 'horseTop3RateRollingStd',
        'horseNameDecayForm', 'horsePerfAvgRollingMean', 'horsePerfAvgRollingStd',
        'prevPerfIndex', 'trackDistAvgPos', 'raceClassScore'
    ]
    
    # Prepare data for prediction
    horse_names = []
    X = []
    
    for horse in horses_data:
        horse_names.append(horse['horseName'])
        features = [horse.get(col, 0) for col in feature_columns]
        X.append(features)
    
    X = np.array(X)
    
    # Generate predictions
    try:
        scores = model.predict(X)
    except Exception as e:
        print(f"Error during prediction: {e}", file=sys.stderr)
        sys.exit(1)
    
    # Rank horses by score (higher score = better rank)
    ranked_indices = np.argsort(-scores)[:4]  # Top 4
    
    predictions = []
    for rank, idx in enumerate(ranked_indices, 1):
        # Normalize score to 0-100 confidence percentage
        confidence = float((scores[idx] / np.max(scores)) * 100) if np.max(scores) > 0 else 0
        
        predictions.append({
            'horseName': horse_names[idx],
            'predictedRank': rank,
            'confidenceScore': f"{confidence:.2f}"
        })
    
    return predictions

def main():
    """Main entry point for the service."""
    try:
        # Read input from stdin
        input_data = json.loads(sys.stdin.read())
        horses = input_data.get('horses', [])
        
        if not horses:
            print(json.dumps({'error': 'No horses provided'}), file=sys.stderr)
            sys.exit(1)
        
        # Generate predictions
        predictions = predict(horses)
        
        # Output results as JSON
        print(json.dumps({'predictions': predictions}))
        
    except json.JSONDecodeError as e:
        print(f"Error parsing input JSON: {e}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Unexpected error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
