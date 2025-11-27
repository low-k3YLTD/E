import pika
import json
import os
import logging
from datetime import datetime
from typing import Dict, Any, List
import pandas as pd
import numpy as np

# --- Configuration ---
LOG_FILE = 'metrics_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
PREDICTION_QUEUE_NAME = 'final_predictions'
RESULTS_QUEUE_NAME = 'race_results'
METRICS_QUEUE_NAME = 'performance_metrics'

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

# --- Global Storage for Matching (Simulated Database) ---
# In a real system, this would be a database query
PREDICTIONS_TO_MATCH: Dict[str, List[Dict]] = {}
RESULTS_TO_MATCH: Dict[str, Dict] = {}

# --- Metrics Calculation Logic (Adapted from metrics_calculator.ts) ---

def normalize_horse_name(name: str) -> str:
    """Normalize horse name for matching."""
    return name.strip().upper()

def calculate_match(prediction: Dict, result: Dict) -> Dict:
    """Calculate if prediction matches result."""
    # Assuming prediction is for a single horse (the winner)
    pred_horse = normalize_horse_name(prediction.get('horse_name', ''))
    
    result_horses = [
        normalize_horse_name(result.get('winner', '')),
        normalize_horse_name(result.get('second', '')),
        normalize_horse_name(result.get('third', '')),
    ]
    
    return {
        'race_id': result['race_id'],
        'horse_name': prediction['horse_name'],
        'ensemble_probability': prediction['ensemble_probability'],
        'is_winner': pred_horse == result_horses[0],
        'is_place': pred_horse in result_horses[0:2],
        'is_show': pred_horse in result_horses[0:3],
        'result_winner': result_horses[0],
        'result_second': result_horses[1],
        'result_third': result_horses[2],
    }

# --- RabbitMQ Consumer Logic ---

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

def publish_metrics(metrics: Dict):
    """Publishes calculated metrics to the metrics queue."""
    connection, channel = get_rabbitmq_connection(METRICS_QUEUE_NAME)
    if connection:
        body = json.dumps(metrics)
        channel.basic_publish(
            exchange='',
            routing_key=METRICS_QUEUE_NAME,
            body=body,
            properties=pika.BasicProperties(delivery_mode=2)
        )
        connection.close()
        logger.info(f"Published performance metrics for race {metrics['race_id']}")

def process_match(race_id: str):
    """Attempts to match predictions and results for a given race_id."""
    if race_id in PREDICTIONS_TO_MATCH and race_id in RESULTS_TO_MATCH:
        results = RESULTS_TO_MATCH[race_id]
        predictions = PREDICTIONS_TO_MATCH[race_id]
        
        # Simple logic: assume the horse with the highest probability is the predicted winner
        # In a real system, we would match all horses in the race
        
        # For simplicity, we will match each prediction record to the result
        match_results = []
        for pred in predictions:
            match_results.append(calculate_match(pred, results))
            
        # Calculate aggregate metrics (e.g., Top 1 Accuracy for this race)
        total_predictions = len(match_results)
        top1_correct = sum(1 for m in match_results if m['is_winner'])
        
        metrics = {
            "race_id": race_id,
            "timestamp": datetime.now().isoformat(),
            "total_predictions": total_predictions,
            "top1_accuracy": top1_correct / total_predictions if total_predictions > 0 else 0,
            "match_details": match_results
        }
        
        publish_metrics(metrics)
        
        # Clean up storage
        del PREDICTIONS_TO_MATCH[race_id]
        del RESULTS_TO_MATCH[race_id]
        logger.info(f"Race {race_id} fully processed and metrics published.")

def prediction_callback(ch, method, properties, body):
    """Callback for final predictions queue."""
    try:
        prediction = json.loads(body)
        race_id = prediction.get('race_id')
        
        if race_id not in PREDICTIONS_TO_MATCH:
            PREDICTIONS_TO_MATCH[race_id] = []
            
        PREDICTIONS_TO_MATCH[race_id].append(prediction)
        logger.info(f"Stored prediction for {prediction.get('horse_name')} in {race_id}")
        
        process_match(race_id)
        ch.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        logger.error(f"Error processing prediction message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)

def results_callback(ch, method, properties, body):
    """Callback for race results queue."""
    try:
        result = json.loads(body)
        race_id = result.get('race_id')
        
        RESULTS_TO_MATCH[race_id] = result
        logger.info(f"Stored result for race {race_id}")
        
        process_match(race_id)
        ch.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        logger.error(f"Error processing result message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)

def main():
    """Main function to run the metrics calculation service."""
    logger.info("Starting Metrics Calculation Service...")
    
    connection_pred, channel_pred = get_rabbitmq_connection(PREDICTION_QUEUE_NAME)
    connection_res, channel_res = get_rabbitmq_connection(RESULTS_QUEUE_NAME)
    
    if not connection_pred or not connection_res:
        logger.error("Service cannot start without both RabbitMQ connections.")
        return

    # Set up consumers
    channel_pred.basic_qos(prefetch_count=1)
    channel_pred.basic_consume(queue=PREDICTION_QUEUE_NAME, on_message_callback=prediction_callback)
    
    channel_res.basic_qos(prefetch_count=1)
    channel_res.basic_consume(queue=RESULTS_QUEUE_NAME, on_message_callback=results_callback)

    logger.info(f' [*] Waiting for messages in {PREDICTION_QUEUE_NAME} and {RESULTS_QUEUE_NAME}.')
    try:
        # Start consuming on one connection (the other will be handled internally by pika)
        channel_pred.start_consuming()
    except KeyboardInterrupt:
        logger.info("Service stopped by user.")
    finally:
        if connection_pred and connection_pred.is_open:
            connection_pred.close()
        if connection_res and connection_res.is_open:
            connection_res.close()
        logger.info("RabbitMQ connections closed.")

if __name__ == "__main__":
    main()
