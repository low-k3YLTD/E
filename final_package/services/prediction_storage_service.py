import pika
import json
import os
import logging
from datetime import datetime
from typing import Dict, Any

# --- Configuration ---
LOG_FILE = 'storage_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
PREDICTION_QUEUE_NAME = 'final_predictions'
# In a real scenario, this would be a connection string to PostgreSQL/InfluxDB
DATABASE_CONNECTION_STRING = "postgres://user:pass@host:port/db"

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

# --- Simulated Database Storage ---
PREDICTION_LOG = []

def store_prediction(prediction_data: Dict[str, Any]) -> bool:
    """
    Simulates storing the final prediction data into a permanent database.
    In a real system, this would involve a database ORM (e.g., SQLAlchemy, Drizzle).
    """
    try:
        # Extract key fields for indexing/querying
        race_id = prediction_data.get('race_id')
        horse_name = prediction_data.get('horse_name')
        probability = prediction_data.get('ensemble_probability')
        timestamp = prediction_data.get('prediction_timestamp')
        
        # Log to the in-memory log (simulated database)
        PREDICTION_LOG.append({
            "race_id": race_id,
            "horse_name": horse_name,
            "probability": probability,
            "timestamp": timestamp,
            "full_data": prediction_data
        })
        
        logger.info(f"Successfully stored prediction for {horse_name} (Prob: {probability:.4f})")
        return True
    except Exception as e:
        logger.error(f"Failed to store prediction data: {e}")
        return False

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

def callback(ch, method, properties, body):
    """Callback function to process incoming final prediction data."""
    try:
        prediction_data = json.loads(body)
        
        # Store the prediction permanently
        if store_prediction(prediction_data):
            # Acknowledge message only upon successful storage
            ch.basic_ack(delivery_tag=method.delivery_tag)
        else:
            # Reject and requeue if storage failed (e.g., database connection error)
            ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
            
    except Exception as e:
        logger.error(f"Error processing message: {e}")
        # Requeue on unexpected error
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)

def main():
    """Main function to run the prediction storage service."""
    logger.info("Starting Prediction Storage Service...")
    
    connection_in, channel_in = get_rabbitmq_connection(PREDICTION_QUEUE_NAME)
    if not connection_in:
        logger.error("Service cannot start without RabbitMQ connection.")
        return

    # Set up consumer
    channel_in.basic_qos(prefetch_count=1)
    channel_in.basic_consume(queue=PREDICTION_QUEUE_NAME, on_message_callback=callback)

    logger.info(f' [*] Waiting for messages in {PREDICTION_QUEUE_NAME}. To exit press CTRL+C')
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
