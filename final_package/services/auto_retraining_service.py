import pika
import json
import os
import logging
from datetime import datetime
import time
import subprocess

# --- Configuration ---
LOG_FILE = 'retraining_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
METRICS_QUEUE_NAME = 'performance_metrics'
RETRAIN_THRESHOLD = 0.60 # If Top 1 Accuracy drops below this, trigger retraining
MODEL_TRAINING_SCRIPT = 'model_training_enhanced.py' # The script to run for retraining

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

# --- Retraining Logic ---
def trigger_model_retraining(reason: str):
    """
    Executes the model training script in a separate process.
    In a real system, this would trigger a dedicated MLOps pipeline (e.g., Kubeflow, Airflow).
    """
    logger.warning(f"!!! RETRAINING TRIGGERED !!! Reason: {reason}")
    
    try:
        # Execute the training script in the background
        command = f"python3.11 {MODEL_TRAINING_SCRIPT} --retrain-all"
        
        # Using subprocess.Popen to run in the background and not block the service
        process = subprocess.Popen(
            command,
            shell=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        
        logger.info(f"Retraining process started with PID: {process.pid}")
        logger.info(f"Command: {command}")
        
        # NOTE: In a real system, we would monitor this process and deploy the new model
        # upon successful completion. For this simulation, we just log the start.
        
    except Exception as e:
        logger.error(f"Failed to start retraining process: {e}")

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

def metrics_callback(ch, method, properties, body):
    """Callback for performance metrics queue."""
    try:
        metrics = json.loads(body)
        top1_accuracy = metrics.get('top1_accuracy', 0.0)
        race_id = metrics.get('race_id', 'Unknown')
        
        logger.info(f"Received metrics for {race_id}. Top 1 Accuracy: {top1_accuracy:.4f}")
        
        # Check for performance degradation
        if top1_accuracy < RETRAIN_THRESHOLD:
            trigger_model_retraining(f"Performance drop to {top1_accuracy:.4f} for race {race_id} (Threshold: {RETRAIN_THRESHOLD})")
        else:
            logger.info("Performance is above retraining threshold. No action needed.")
            
        ch.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        logger.error(f"Error processing metrics message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)

def main():
    """Main function to run the auto retraining service."""
    logger.info("Starting Auto Retraining Service...")
    
    connection, channel = get_rabbitmq_connection(METRICS_QUEUE_NAME)
    if not connection:
        logger.error("Service cannot start without RabbitMQ connection.")
        return

    # Set up consumer
    channel.basic_qos(prefetch_count=1)
    channel.basic_consume(queue=METRICS_QUEUE_NAME, on_message_callback=metrics_callback)

    logger.info(f' [*] Waiting for messages in {METRICS_QUEUE_NAME}. To exit press CTRL+C')
    try:
        channel.start_consuming()
    except KeyboardInterrupt:
        logger.info("Service stopped by user.")
    finally:
        if connection and connection.is_open:
            connection.close()
            logger.info("RabbitMQ connection closed.")

if __name__ == "__main__":
    main()
