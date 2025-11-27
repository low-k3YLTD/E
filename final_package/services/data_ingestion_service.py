import requests
import json
import time
import os
import logging
import schedule
import pika
from datetime import datetime

# --- Configuration ---
LOG_FILE = 'ingestion_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
TAB_NZ_API_URL = os.environ.get('TAB_NZ_API_URL', 'https://api.tab.co.nz/v1/racing/meetings')
POLL_INTERVAL_SECONDS = int(os.environ.get('POLL_INTERVAL_SECONDS', 30))
QUEUE_NAME = 'raw_race_data'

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

# --- RabbitMQ Setup ---
def get_rabbitmq_connection():
    """Establishes and returns a RabbitMQ connection."""
    try:
        connection = pika.BlockingConnection(
            pika.ConnectionParameters(host=RABBITMQ_HOST)
        )
        channel = connection.channel()
        channel.queue_declare(queue=QUEUE_NAME, durable=True)
        logger.info(f"Successfully connected to RabbitMQ at {RABBITMQ_HOST}")
        return connection, channel
    except pika.exceptions.AMQPConnectionError as e:
        logger.error(f"Failed to connect to RabbitMQ: {e}")
        return None, None

# --- Data Ingestion Logic ---
def fetch_live_race_data():
    """Fetches live race data from the simulated TAB NZ API."""
    logger.info(f"Polling TAB NZ API at {TAB_NZ_API_URL}...")
    
    # --- SIMULATION ---
    # In a real scenario, this would call the actual API.
    # For this implementation, we will simulate a successful API response
    # containing a few races to demonstrate the pipeline.
    
    simulated_data = {
        "timestamp": datetime.now().isoformat(),
        "races": [
            {
                "race_id": "NZ-R1-20251118",
                "track": "Ellerslie",
                "race_type": "Thoroughbred",
                "distance": 1400,
                "race_date": "18 Nov 25",
                "race_status": "Open",
                "horses": [
                    {"horse_name": "Equine Oracle", "barrier": 1, "odds": 3.5, "days_since_last_race": 14, "career_starts": 10},
                    {"horse_name": "Fast Pacer", "barrier": 5, "odds": 5.0, "days_since_last_race": 21, "career_starts": 15},
                    {"horse_name": "Long Shot", "barrier": 10, "odds": 25.0, "days_since_last_race": 7, "career_starts": 5},
                ]
            },
            {
                "race_id": "NZ-R2-20251118",
                "track": "Riccarton",
                "race_type": "Harness",
                "distance": 2000,
                "race_date": "18 Nov 25",
                "race_status": "Open",
                "horses": [
                    {"horse_name": "Harness King", "barrier": 2, "odds": 2.1, "days_since_last_race": 28, "career_starts": 20},
                    {"horse_name": "Trotter Queen", "barrier": 7, "odds": 4.5, "days_since_last_race": 10, "career_starts": 12},
                ]
            }
        ]
    }
    
    return simulated_data

def publish_data_to_queue(channel, data):
    """Publishes the fetched data to the RabbitMQ queue."""
    if not channel:
        logger.error("Cannot publish: RabbitMQ channel is not available.")
        return
        
    for race in data.get('races', []):
        for horse in race.get('horses', []):
            # Combine race and horse data into a single message
            message = {
                "race_id": race["race_id"],
                "track": race["track"],
                "race_type": race["race_type"],
                "distance": race["distance"],
                "race_date": race["race_date"],
                "race_status": race["race_status"],
                "horse_name": horse["horse_name"],
                "barrier": horse["barrier"],
                "odds": horse["odds"],
                "days_since_last_race": horse["days_since_last_race"],
                "career_starts": horse["career_starts"],
                "ingestion_timestamp": data["timestamp"]
            }
            
            body = json.dumps(message)
            
            try:
                channel.basic_publish(
                    exchange='',
                    routing_key=QUEUE_NAME,
                    body=body,
                    properties=pika.BasicProperties(
                        delivery_mode=2,  # make message persistent
                    )
                )
                logger.info(f"Published raw data for: {horse['horse_name']} in {race['race_id']}")
            except Exception as e:
                logger.error(f"Failed to publish message: {e}")

def ingestion_job(channel):
    """The main job function executed by the scheduler."""
    try:
        data = fetch_live_race_data()
        if data and data.get('races'):
            publish_data_to_queue(channel, data)
            logger.info(f"Ingestion cycle complete. Published {len(data['races'])} races.")
        else:
            logger.warning("API returned no race data.")
    except Exception as e:
        logger.error(f"An error occurred during ingestion job: {e}")

def main():
    """Main function to run the ingestion service."""
    logger.info("Starting Data Ingestion Service...")
    
    connection, channel = get_rabbitmq_connection()
    if not connection:
        logger.error("Service cannot start without RabbitMQ connection.")
        return

    # Schedule the job to run at the configured interval
    schedule.every(POLL_INTERVAL_SECONDS).seconds.do(ingestion_job, channel)
    logger.info(f"Scheduler set to poll every {POLL_INTERVAL_SECONDS} seconds.")

    try:
        while True:
            schedule.run_pending()
            time.sleep(1)
    except KeyboardInterrupt:
        logger.info("Service stopped by user.")
    finally:
        if connection and connection.is_open:
            connection.close()
            logger.info("RabbitMQ connection closed.")

if __name__ == "__main__":
    main()
