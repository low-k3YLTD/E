import pika
import json
import os
import logging
from datetime import datetime, timedelta
import time

# --- Configuration ---
LOG_FILE = 'results_publisher.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
RESULTS_QUEUE_NAME = 'race_results'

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

# --- Simulated Race Results (Ground Truth) ---
# This simulates the output of the race_results_fetcher.py script
SIMULATED_RESULTS = [
    {
        "race_id": "NZ-R1-20251118",
        "race_date": "2025-11-18 12:00:00",
        "winner": "Fast Pacer",
        "second": "Long Shot",
        "third": "Equine Oracle",
        "fourth": "Other Horse A",
        "winning_odds": 3.5,
        "second_odds": 5.0,
        "third_odds": 8.0,
        "fourth_odds": 12.0,
    },
    {
        "race_id": "NZ-R2-20251118",
        "race_date": "2025-11-18 12:30:00",
        "winner": "Trotter Queen",
        "second": "Harness King",
        "third": "Other Horse B",
        "fourth": "Other Horse C",
        "winning_odds": 2.1,
        "second_odds": 4.5,
        "third_odds": 7.0,
        "fourth_odds": 10.0,
    }
]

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

def publish_results():
    """Publishes simulated race results to the results queue."""
    logger.info("Starting race results publishing cycle...")
    
    connection, channel = get_rabbitmq_connection(RESULTS_QUEUE_NAME)
    if not connection:
        return

    for result in SIMULATED_RESULTS:
        body = json.dumps(result)
        channel.basic_publish(
            exchange='',
            routing_key=RESULTS_QUEUE_NAME,
            body=body,
            properties=pika.BasicProperties(delivery_mode=2)
        )
        logger.info(f"Published result for Race ID: {result['race_id']}")

    connection.close()
    logger.info("Race results publishing cycle complete.")

def main():
    """Main function to run the race results publisher."""
    logger.info("Starting Race Results Publisher Service...")
    
    # Run once for the test
    publish_results()

if __name__ == "__main__":
    main()
