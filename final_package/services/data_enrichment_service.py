import pika
import json
import os
import logging
import re
import pandas as pd
import numpy as np
import joblib
import pickle
from datetime import datetime
from typing import Dict, Any, Tuple, Optional

# --- Configuration ---
LOG_FILE = 'enrichment_service.log'
RABBITMQ_HOST = os.environ.get('RABBITMQ_HOST', 'localhost')
RAW_QUEUE_NAME = 'raw_race_data'
ENRICHED_QUEUE_NAME = 'enriched_feature_vectors'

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

# --- Global Objects (Simulated Feature Store) ---
# In a real system, this would be a Redis/Feast connection.
# Here, we simulate the historical data required for rolling features.
# The keys are horse_name and the values are a list of historical race records.
# This data is crucial for the time-series aware feature engineering.
SIMULATED_FEATURE_STORE = {
    "Equine Oracle": [
        {"date": "10 Oct 25", "position": "1st", "details": "Class 3", "stakes": "Trophy", "distance": 1200},
        {"date": "25 Sep 25", "position": "3rd", "details": "Class 4", "stakes": "Handicap", "distance": 1400},
        {"date": "05 Sep 25", "position": "5th", "details": "Class 3", "stakes": "Handicap", "distance": 1600},
        {"date": "15 Aug 25", "position": "2nd", "details": "Group 3", "stakes": "Stakes", "distance": 1200},
        {"date": "01 Aug 25", "position": "1st", "details": "Class 2", "stakes": "Trophy", "distance": 1400},
    ],
    "Fast Pacer": [
        {"date": "01 Nov 25", "position": "4th", "details": "Class 2", "stakes": "Handicap", "distance": 1400},
        {"date": "15 Oct 25", "position": "1st", "details": "Class 3", "stakes": "Trophy", "distance": 1600},
        {"date": "01 Oct 25", "position": "2nd", "details": "Class 4", "stakes": "Handicap", "distance": 1200},
        {"date": "10 Sep 25", "position": "6th", "details": "Class 3", "stakes": "Handicap", "distance": 1400},
        {"date": "20 Aug 25", "position": "3rd", "details": "Group 2", "stakes": "Stakes", "distance": 1600},
    ],
    "Long Shot": [
        {"date": "10 Nov 25", "position": "8th", "details": "Class 5", "stakes": "Handicap", "distance": 1400},
        {"date": "01 Nov 25", "position": "5th", "details": "Class 5", "stakes": "Handicap", "distance": 1200},
        {"date": "20 Oct 25", "position": "10th", "details": "Class 4", "stakes": "Handicap", "distance": 1600},
    ],
    "Harness King": [
        {"date": "20 Oct 25", "position": "1st", "details": "Harness", "stakes": "Cup", "distance": 2000},
        {"date": "01 Oct 25", "position": "2nd", "details": "Harness", "stakes": "Trophy", "distance": 2000},
    ],
    "Trotter Queen": [
        {"date": "08 Nov 25", "position": "3rd", "details": "Harness", "stakes": "Handicap", "distance": 2000},
        {"date": "25 Oct 25", "position": "1st", "details": "Harness", "stakes": "Cup", "distance": 2000},
    ]
}

# --- Feature Engineering Utilities (Adapted from data_analysis_and_feature_engineering_advanced.py) ---

def parse_date(date_str):
    """Converts the date string (e.g., '23 Sep 00') to a datetime object."""
    try:
        day, month_abbr, year_short = date_str.split()
        year = int(year_short)
        if 0 <= year <= 99:
            full_year = 2000 + year if year <= 25 else 1900 + year
        else:
            full_year = year
        return pd.to_datetime(f"{day} {month_abbr} {full_year}", format='%d %b %Y', errors='coerce')
    except Exception:
        return pd.NaT

def clean_position(pos_str):
    """Converts position string (e.g., '1st') to a numerical rank."""
    if isinstance(pos_str, str):
        pos_str = pos_str.lower().strip()
        match = re.match(r'(\d+)(st|nd|rd|th)', pos_str)
        if match:
            return int(match.group(1))
        elif pos_str in ['fell', 'pulled up', 'disqualified', 'refused']:
            return 999
        elif pos_str == 'last':
            return 998
    return np.nan

def extract_race_class(details_stakes):
    """Extracts a numerical race class score based on stakes and details."""
    if not isinstance(details_stakes, str):
        return 0
    details_stakes = details_stakes.lower()
    if 'group 1' in details_stakes or 'grp 1' in details_stakes or 'g1' in details_stakes: return 5
    if 'group 2' in details_stakes or 'grp 2' in details_stakes or 'g2' in details_stakes: return 4
    if 'group 3' in details_stakes or 'grp 3' in details_stakes or 'g3' in details_stakes: return 3
    if 'listed' in details_stakes: return 2
    if any(keyword in details_stakes for keyword in ['cup', 'classic', 'guineas', 'stakes', 'trophy']): return 1
    return 0

def calculate_rolling_stats_realtime(history_df, target_col, window=5, min_periods=1):
    """Calculates rolling mean and std for a target column on historical data."""
    # Ensure history is sorted by date
    history_df = history_df.sort_values(by="date_parsed", ascending=True)
    
    # Calculate rolling stats up to the *last* race (shift(1) is not needed as we only use history)
    rolling_mean = history_df[target_col].rolling(window=window, min_periods=min_periods).mean().iloc[-1]
    rolling_std = history_df[target_col].rolling(window=window, min_periods=min_periods).std().iloc[-1]
    
    # Use the last calculated value as the feature for the *next* race (the one we are predicting)
    return rolling_mean, rolling_std

def calculate_time_decay_form_realtime(history_df, date_col, position_col, half_life=90):
    """Calculates a time-decayed form score based on historical data."""
    history_df['performance_score'] = history_df[position_col].apply(lambda x: 1.0 if x == 1 else (0.5 if x == 2 else (0.33 if x == 3 else 0.0)))
    
    # Get the date of the *current* race (the one we are predicting)
    current_date = datetime.now() # Use current time as a proxy for the race date
    
    # Calculate days since for all previous races
    days_since = (current_date - history_df[date_col]).dt.days
    
    # Calculate decay weight
    weights = np.exp(-days_since / half_life)
    
    # Calculate weighted sum
    decayed_score = np.sum(history_df['performance_score'] * weights)
    
    return decayed_score

def feature_engineer_realtime(raw_data: Dict[str, Any]) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Performs real-time feature engineering for a single horse using simulated Feature Store.
    """
    try:
        horse_name = raw_data.get('horse_name')
        if not horse_name:
            return None, "Missing horse_name in raw data."

        # 1. Get Historical Data from Simulated Feature Store
        history = SIMULATED_FEATURE_STORE.get(horse_name, [])
        if not history:
            logger.warning(f"No historical data found for {horse_name}. Using defaults.")
            history_df = pd.DataFrame()
        else:
            history_df = pd.DataFrame(history)
            history_df["date_parsed"] = history_df["date"].apply(parse_date)
            history_df["position_numeric"] = history_df["position"].apply(clean_position)
            history_df = history_df.dropna(subset=["date_parsed", "position_numeric"])
            history_df["is_top3"] = history_df["position_numeric"].isin([1, 2, 3]).astype(int)
            history_df["is_winner"] = (history_df["position_numeric"] == 1).astype(int)
            
            # Calculate Performance Index for historical races
            history_df["inverse_position"] = np.where(history_df["position_numeric"] != 0, 1 / history_df["position_numeric"], 0)
            history_df["race_stakes_details"] = history_df["details"].fillna('') + ' ' + history_df["stakes"].fillna('')
            history_df["race_class_score"] = history_df["race_stakes_details"].apply(extract_race_class)
            history_df["performance_index_current"] = np.where(
                history_df["distance"].astype(str).str.replace('m', '', regex=False).astype(float).fillna(0) != 0,
                (history_df["inverse_position"] * history_df["race_class_score"]) / history_df["distance"].astype(str).str.replace('m', '', regex=False).astype(float).fillna(1),
                0
            )

        # 2. Calculate Time-Series Features
        
        # Days Since Last Race (DOSL) - Use the value from raw data if available, otherwise calculate from history
        days_since_last_race = raw_data.get('days_since_last_race', 30)
        if not history_df.empty:
            last_race_date = history_df["date_parsed"].max()
            current_race_date = datetime.strptime(raw_data['race_date'], '%d %b %y') if 'race_date' in raw_data else datetime.now()
            days_since_last_race = (current_race_date - last_race_date).days if last_race_date else 30
        
        # Weighted Form Score (Time-Decay)
        weighted_form_score = calculate_time_decay_form_realtime(history_df, 'date_parsed', 'position_numeric', half_life=90) if not history_df.empty else 0.0
        
        # Rolling Average Position (L5)
        avg_position_L5, _ = calculate_rolling_stats_realtime(history_df, 'position_numeric', window=5) if not history_df.empty else (5.0, 2.0)
        
        # Rolling Average Performance Index (L5)
        avg_perf_index_L5, _ = calculate_rolling_stats_realtime(history_df, 'performance_index_current', window=5) if not history_df.empty else (0.0, 0.0)
        
        # Win Rate Cumulative (L5)
        win_rate_cumulative, _ = calculate_rolling_stats_realtime(history_df, 'is_winner', window=5) if not history_df.empty else (0.2, 0.2)
        
        # 3. Calculate Race Features
        details_stakes = raw_data.get('details', '') + ' ' + raw_data.get('stakes', '')
        race_class_score = extract_race_class(details_stakes)
        
        # 4. Final Feature Vector
        feature_vector = {
            "horse_name": horse_name,
            "race_id": raw_data["race_id"],
            "ingestion_timestamp": raw_data["ingestion_timestamp"],
            "track": raw_data["track"],
            "race_type": raw_data["race_type"],
            "distance_numeric": raw_data["distance"],
            "odds": raw_data["odds"],
            "barrier": raw_data["barrier"],
            "career_starts": raw_data["career_starts"],
            "race_class_score": race_class_score,
            "days_since_last_race": days_since_last_race,
            "weighted_form_score": weighted_form_score,
            "avg_position_L5": avg_position_L5,
            "avg_perf_index_L5": avg_perf_index_L5,
            "win_rate_cumulative": win_rate_cumulative,
            # Placeholder for track/race_type one-hot encoding (will be handled by the model's feature_columns)
        }
        
        return feature_vector, None
    
    except Exception as e:
        logger.error(f"Error during real-time feature engineering: {e}")
        return None, str(e)

# --- RabbitMQ Consumer Logic ---
def callback(ch, method, properties, body):
    """Callback function to process incoming raw race data."""
    try:
        raw_data = json.loads(body)
        logger.info(f"Received raw data for: {raw_data.get('horse_name')} in {raw_data.get('race_id')}")
        
        # 1. Feature Engineering
        enriched_data, error = feature_engineer_realtime(raw_data)
        
        if error:
            logger.error(f"Feature engineering failed: {error}")
            ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False) # Reject message
            return
            
        # 2. Publish Enriched Data to the next queue
        connection_out, channel_out = get_rabbitmq_connection(ENRICHED_QUEUE_NAME)
        if connection_out:
            body_out = json.dumps(enriched_data)
            channel_out.basic_publish(
                exchange='',
                routing_key=ENRICHED_QUEUE_NAME,
                body=body_out,
                properties=pika.BasicProperties(delivery_mode=2)
            )
            logger.info(f"Published enriched vector for: {enriched_data['horse_name']}")
            connection_out.close()
            
        # 3. Acknowledge message
        ch.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        logger.error(f"Error processing message: {e}")
        ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True) # Requeue on failure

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

def main():
    """Main function to run the data enrichment service."""
    logger.info("Starting Data Enrichment Service...")
    
    connection_in, channel_in = get_rabbitmq_connection(RAW_QUEUE_NAME)
    if not connection_in:
        logger.error("Service cannot start without RabbitMQ connection.")
        return

    # Set up consumer
    channel_in.basic_qos(prefetch_count=1)
    channel_in.basic_consume(queue=RAW_QUEUE_NAME, on_message_callback=callback)

    logger.info(' [*] Waiting for messages in raw queue. To exit press CTRL+C')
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
