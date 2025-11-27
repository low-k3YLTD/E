#!/usr/bin/env python3
"""
ML Service for Equine Oracle
Loads trained ML models and exposes prediction endpoints via Flask API.
"""

import os
import json
import pickle
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Model paths
MODEL_DIR = "/home/ubuntu/project_equine_oracle/models"
FEATURE_COLUMNS_PATH = os.path.join(MODEL_DIR, "feature_columns.pkl")
LIGHTGBM_MODEL_PATH = os.path.join(MODEL_DIR, "lightgbm_model.pkl")
RANDOM_FOREST_MODEL_PATH = os.path.join(MODEL_DIR, "random_forest_model.pkl")
GRADIENT_BOOSTING_MODEL_PATH = os.path.join(MODEL_DIR, "gradient_boosting_model.pkl")
LOGISTIC_REGRESSION_MODEL_PATH = os.path.join(MODEL_DIR, "logistic_regression_model.pkl")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")

# Global model storage
models = {}
feature_columns = []
scaler = None

def load_models():
    """Load all ML models and feature columns."""
    global models, feature_columns, scaler
    
    try:
        # Load feature columns
        with open(FEATURE_COLUMNS_PATH, 'rb') as f:
            feature_columns = pickle.load(f)
        logger.info(f"Loaded feature columns: {feature_columns}")
        
        # Load models
        if os.path.exists(LIGHTGBM_MODEL_PATH):
            with open(LIGHTGBM_MODEL_PATH, 'rb') as f:
                models['lightgbm'] = pickle.load(f)
            logger.info("Loaded LightGBM model")
        
        if os.path.exists(LIGHTGBM_MODEL_PATH):
            with open(RANDOM_FOREST_MODEL_PATH, 'rb') as f:
                models['random_forest'] = pickle.load(f)
            logger.info("Loaded Random Forest model")
        
        if os.path.exists(LIGHTGBM_MODEL_PATH):
            with open(GRADIENT_BOOSTING_MODEL_PATH, 'rb') as f:
                models['gradient_boosting'] = pickle.load(f)
            logger.info("Loaded Gradient Boosting model")
        
        if os.path.exists(LOGISTIC_REGRESSION_MODEL_PATH):
            with open(LOGISTIC_REGRESSION_MODEL_PATH, 'rb') as f:
                models['logistic_regression'] = pickle.load(f)
            logger.info("Loaded Logistic Regression model")
        
        # Load scaler
        if os.path.exists(SCALER_PATH):
            with open(SCALER_PATH, 'rb') as f:
                scaler = pickle.load(f)
            logger.info("Loaded feature scaler")
        
        logger.info(f"Successfully loaded {len(models)} models")
        return True
    except Exception as e:
        logger.error(f"Error loading models: {e}")
        return False

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({
        'status': 'ok',
        'models_loaded': len(models),
        'feature_columns_count': len(feature_columns)
    })

@app.route('/predict', methods=['POST'])
def predict():
    """
    Make a prediction using the ensemble of models.
    
    Expected JSON input:
    {
        "features": [list of feature values in the same order as feature_columns],
        "model": "lightgbm" (optional, defaults to ensemble)
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'features' not in data:
            return jsonify({'error': 'Missing features in request'}), 400
        
        features = np.array(data['features']).reshape(1, -1)
        
        if len(features[0]) != len(feature_columns):
            return jsonify({
                'error': f'Expected {len(feature_columns)} features, got {len(features[0])}'
            }), 400
        
        # Scale features if scaler is available
        if scaler is not None:
            features = scaler.transform(features)
        
        predictions = {}
        
        # Get predictions from each model
        if 'lightgbm' in models:
            try:
                pred = models['lightgbm'].predict(features)[0]
                predictions['lightgbm'] = float(pred)
            except Exception as e:
                logger.warning(f"LightGBM prediction error: {e}")
        
        if 'random_forest' in models:
            try:
                pred = models['random_forest'].predict(features)[0]
                predictions['random_forest'] = float(pred)
            except Exception as e:
                logger.warning(f"Random Forest prediction error: {e}")
        
        if 'gradient_boosting' in models:
            try:
                pred = models['gradient_boosting'].predict(features)[0]
                predictions['gradient_boosting'] = float(pred)
            except Exception as e:
                logger.warning(f"Gradient Boosting prediction error: {e}")
        
        if 'logistic_regression' in models:
            try:
                pred = models['logistic_regression'].predict(features)[0]
                predictions['logistic_regression'] = float(pred)
            except Exception as e:
                logger.warning(f"Logistic Regression prediction error: {e}")
        
        # Calculate ensemble prediction (average of all models)
        if predictions:
            ensemble_pred = np.mean(list(predictions.values()))
            predictions['ensemble'] = float(ensemble_pred)
        else:
            return jsonify({'error': 'No models available for prediction'}), 500
        
        return jsonify({
            'predictions': predictions,
            'feature_count': len(features[0]),
            'models_used': list(predictions.keys())
        })
    
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/features', methods=['GET'])
def get_features():
    """Get the list of expected feature columns."""
    return jsonify({
        'feature_columns': feature_columns,
        'count': len(feature_columns)
    })

if __name__ == '__main__':
    logger.info("Starting Equine Oracle ML Service...")
    
    if load_models():
        logger.info("Models loaded successfully. Starting Flask server...")
        app.run(host='0.0.0.0', port=5000, debug=False)
    else:
        logger.error("Failed to load models. Exiting.")
        exit(1)
