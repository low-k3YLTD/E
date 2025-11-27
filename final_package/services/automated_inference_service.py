import pika
import json
import os
import logging
import numpy as np
import pandas as pd
import joblib
import pickle
from datetime import datetime
from typing import Dict, Any, Tuple, Optional

# --- Configuration ---
LOG_FILE = 'inference_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
ENRICHED_QUEUE_NAME = 'enriched_feature_vectors'
PREDICTION_QUEUE_NAME = 'final_predictions'
MODEL_DIR = "models" # Models are now in the current directory's 'models' folder

# --- Logging Setup ---
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# --- Global Model Storage ---
models = {}
feature_columns = []
scaler = None

def load_models():
    """Load all ML models and feature columns from the 'models' directory."""
    global models, feature_columns, scaler
    
    try:
        # Load feature columns
        with open(os.path.join(MODEL_DIR, 'feature_columns.pkl'), 'rb') as f:
            feature_columns = pickle.load(f)
        logger.info(f"Loaded feature columns: {len(feature_columns)}")
        
        # Load scaler (needed for Logistic Regression)
        scaler = joblib.load(os.path.join(MODEL_DIR, 'scaler.pkl'))
        logger.info("Loaded feature scaler.")
        
        # Load all base models
        model_files = {
            'logistic_regression': 'logistic_regression_model.pkl',
            'random_forest': 'random_forest_model.pkl',
            'gradient_boosting': 'gradient_boosting_model.pkl',
            'xgboost': 'xgboost_model.pkl',
            'lightgbm': 'lightgbm_model.pkl'
        }
        
        for name, filename in model_files.items():
            try:
                models[name] = joblib.load(os.path.join(MODEL_DIR, filename))
                logger.info(f"Loaded model: {name}")
            except Exception as e:
                logger.warning(f"Could not load model {name}: {e}. Skipping.")
        
        if not models:
            logger.error("No models were loaded. Check 'models' directory.")
            return False
            
        logger.info(f"Successfully loaded {len(models)} models for ensemble.")
        return True
    except Exception as e:
        logger.error(f"Critical error loading models/preprocessing objects: {e}")
        return False

def get_rabbitmq_connection(queue_name):
    """Establishes and returns a RabbitMQ connection and channel."""
    try:
        connection = pika.BlockingConnection(
            pika.ConnectionParameters(host=RABBITMQ_HOST)
        )
        channel = connection.channel()
        channel.queue_declare(queue=queue_name, durable=True)
        return connection, channel
    except pika.exceptions.AMQPConnectionError as e:
        logger.error(f"Failed to connect to RabbitMQ for queue {queue_name}: {e}")
        return None, None

def make_ensemble_prediction(feature_vector: Dict[str, Any]) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Generates an ensemble prediction from the enriched feature vector.
    
    This function implements the ensemble logic (weighted averaging is recommended,
    but for simplicity and robustness, we will use simple averaging of probabilities
    from all loaded models).
    """
    try:
        # 1. Convert feature vector to DataFrame and align with expected feature columns
        df = pd.DataFrame([feature_vector])
        
        # Handle one-hot encoding for categorical features not present in the vector
        for col in feature_columns:
            if col not in df.columns:
                df[col] = 0
        
        # Select and reorder features to match training data
        X = df[feature_columns]
        
        # 2. Generate Predictions from all models
        predictions = {}
        probabilities = []
        
        for name, model in models.items():
            # Scale features for Logistic Regression, otherwise use raw features
            if name == 'logistic_regression' and scaler is not None:
                X_input = scaler.transform(X)
            else:
                X_input = X
            
            # Ensure the model has predict_proba (all classification models should)
            if hasattr(model, 'predict_proba'):
                proba = model.predict_proba(X_input)[:, 1][0]
                predictions[name] = float(proba)
                probabilities.append(proba)
            else:
                logger.warning(f"Model {name} does not have predict_proba. Skipping.")
        
        if not probabilities:
            return None, "No models were able to generate a probability score."
            
        # 3. Ensemble Prediction (Simple Averaging)
        ensemble_probability = np.mean(probabilities)
        
        # 4. Final Prediction Output
        prediction_result = {
            "race_id": feature_vector["race_id"],
            "horse_name": feature_vector["horse_name"],
            "ensemble_probability": float(ensemble_probability),
            "ensemble_prediction": int(ensemble_probability > 0.5), # Binary prediction for Top 3
            "individual_probabilities": predictions,
            "model_version": "Ensemble_v1.0",
            "prediction_timestamp": datetime.now().isoformat()
        }
        
        return prediction_result, None
        
    except Exception as e:
        logger.error(f"Error during ensemble prediction: {e}")
        return None, str(e)

def callback(ch, method, properties, body):
    """Callback function to process incoming enriched feature vectors."""
    try:
        feature_vector = json.loads(body)
        horse_name = feature_vector.get('horse_name', 'Unknown')
        race_id = feature_vector.get('race_id', 'Unknown')
        logger.info(f"Received enriched vector for: {horse_name} in {race_id}")
        
        # 1. Make Ensemble Prediction
        prediction_result, error = make_ensemble_prediction(feature_vector)
        
        if error:
            logger.error(f"Prediction failed for {horse_name}: {error}")
            ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False) # Reject message
            return
            
        # 2. Publish Final Prediction to the next queue
        connection_out, channel_out = get_rabbitmq_connection(PREDICTION_QUEUE_NAME)
        if connection_out:
            body_out = json.dumps(prediction_result)
            channel_out.basic_publish(
                exchange='',
                routing_key=PREDICTION_QUEUE_NAME,
                body=body_out,
                properties=pika.BasicProperties(delivery_mode=2)
            )
            logger.info(f"Published final prediction for: {horse_name} (Prob: {prediction_result['ensemble_probability']:.4f})")
            connection_out.close()
            
        # 3. Acknowledge message
        ch.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        logger.error(f"Error processing message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True) # Requeue on failure

def main():
    """Main function to run the automated inference service."""
    logger.info("Starting Automated Inference Service...")
    
    if not load_models():
        logger.error("Service cannot start without models.")
        return

    connection_in, channel_in = get_rabbitmq_connection(ENRICHED_QUEUE_NAME)
    if not connection_in:
        logger.error("Service cannot start without RabbitMQ connection.")
        return

    # Set up consumer
    channel_in.basic_qos(prefetch_count=1)
    channel_in.basic_consume(queue=ENRICHED_QUEUE_NAME, on_message_callback=callback)

    logger.info(f' [*] Waiting for messages in {ENRICHED_QUEUE_NAME}. To exit press CTRL+C')
    try:
        channel_in.start_consuming()
    except KeyboardInterrupt:
        logger.info("Service stopped by user.")
    finally:
        if connection_in and connection_in.is_open:
            connection_in.close()
            logger.info("RabbitMQ connection closed.")

if __name__ == "__main__":
    main()
