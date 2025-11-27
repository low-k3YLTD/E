
import requests
import pandas as pd
from datetime import datetime, timedelta
import json
import time

# --- Configuration ---
API_BASE_URL = "https://api.tab.co.nz/affiliates/v1/racing"
# NOTE: For a real application, these would be securely managed (e.g., environment variables)
HEADERS = {
    "From": "your_email@example.com",  # Replace with a valid email
    "X-Partner": "YourAppName",
    "X-Partner-ID": "GENERIC_PARTNER_ID"  # Replace with actual partner ID if available
}

# Define the date range for historical data collection
# For demonstration, we'll use a small range. For full historical data, this would be much larger.
END_DATE = datetime.now()
START_DATE = END_DATE - timedelta(days=30) # Collect data for the last 30 days

OUTPUT_DIR = "./raw_data"

# --- Helper Functions ---
def make_api_request(endpoint, params=None):
    url = f"{API_BASE_URL}/{endpoint}"
    try:
        response = requests.get(url, headers=HEADERS, params=params)
        response.raise_for_status()  # Raise an exception for HTTP errors
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f"API Request Error for {url}: {e}")
        return None

def get_all_meetings(start_date, end_date):
    all_meetings = []
    current_date = start_date
    while current_date <= end_date:
        date_str = current_date.strftime("%Y-%m-%d")
        print(f"Fetching meetings for date: {date_str}")
        params = {"date_from": date_str, "date_to": date_str, "limit": 200}
        meetings_data = make_api_request("meetings", params)
        if meetings_data and "meetings" in meetings_data:
            all_meetings.extend(meetings_data["meetings"])
        current_date += timedelta(days=1)
        time.sleep(1) # Be respectful of API rate limits
    return all_meetings

def get_races_for_meeting(meeting_id):
    # The API documentation suggests 'getList of Races' endpoint, but also that race info is in 'events/{id}'
    # For simplicity, we'll assume we can get race IDs from the meeting object or by iterating dates.
    # A more robust approach would involve calling /racing/races with date filters and then filtering by meeting_id.
    # For now, let's assume we fetch all races for a given date range and then process them.
    pass # This function might not be directly needed if we iterate races by date

def get_detailed_race_event(event_id):
    print(f"Fetching details for event ID: {event_id}")
    return make_api_request(f"events/{event_id}")

def extract_and_flatten_race_data(race_event_data):
    if not race_event_data:
        return []

    extracted_records = []
    race_info = race_event_data.get("race", {})

    # Extract common race details
    base_record = {
        "race_id": race_info.get("event_id"),
        "meeting_name": race_info.get("display_meeting_name"),
        "race_number": race_info.get("race_number"),
        "distance": race_info.get("distance"),
        "class": race_info.get("class"),
        "track_condition": race_info.get("track_condition"),
        "weather": race_info.get("weather"),
        "race_date_nz": race_info.get("race_date_nz"),
        "start_time_nz": race_info.get("start_time_nz"),
        "field_size": race_info.get("field_size"),
    }

    # Iterate through entrants (horses) in the race
    entrants = race_event_data.get("runners", []) # Assuming 'runners' contains entrant details
    if not entrants:
        # Fallback if 'runners' is not directly available, check 'favourite' or 'mover' if they are lists
        if "favourite" in race_event_data and isinstance(race_event_data["favourite"], list):
            entrants.extend(race_event_data["favourite"])
        if "mover" in race_event_data and isinstance(race_event_data["mover"], list):
            entrants.extend(race_event_data["mover"])
        # If still empty, try to get from race_event_data.get("entrants") or similar, or log a warning

    for entrant in entrants:
        record = base_record.copy()
        record.update({
            "horse_name": entrant.get("name"),
            "horse_id": entrant.get("horse_id"),
            "jockey": entrant.get("jockey"),
            "trainer_name": entrant.get("trainer_name"),
            "barrier": entrant.get("barrier"),
            "weight": entrant.get("weight", {}).get("value"), # Assuming weight is an object with a 'value'
            "handicap": entrant.get("handicap"),
            "handicap_rating": entrant.get("handicap_rating"),
            "sex": entrant.get("sex"),
            "age": entrant.get("age"),
            "sire": entrant.get("sire"),
            "dam": entrant.get("dam"),
            "win_p": entrant.get("win_p"),
            "place_p": entrant.get("place_p"),
            "is_scratched": entrant.get("is_scratched"),
            "form_comment": entrant.get("form_comment_short"),
            # Add more fields as needed based on API response structure
        })
        # Add historical performance metrics if available and flatten them
        # Example: last_12_months, past_performances, runner_win_history
        # These would need more sophisticated flattening if they contain nested structures
        extracted_records.append(record)
    return extracted_records

# --- Main Ingestion Logic ---
def run_ingestion_pipeline():
    print("Starting data ingestion pipeline...")
    all_raw_race_data = []
    all_processed_records = []

    # Step 1: Get all meetings for the specified date range
    # Note: The 'meetings' endpoint doesn't seem to return race IDs directly for detailed lookup.
    # We might need to use the 'races' endpoint or iterate through dates and fetch all races.
    # Let's try fetching races directly by date, as it seems more direct for historical data.

    current_date = START_DATE
    while current_date <= END_DATE:
        date_str = current_date.strftime("%Y-%m-%d")
        print(f"Fetching races for date: {date_str}")
        params = {"countries": "NZ", "date_from": date_str, "date_to": date_str, "limit": 200, "enc": "json"}
        races_list_data = make_api_request("list", params)

        if races_list_data and "races" in races_list_data:
            for race_summary in races_list_data["races"]:
                race_id = race_summary.get("event_id")
                if race_id:
                    detailed_race_data = get_detailed_race_event(race_id)
                    if detailed_race_data:
                        all_raw_race_data.append(detailed_race_data)
                        processed_records = extract_and_flatten_race_data(detailed_race_data)
                        all_processed_records.extend(processed_records)
                    time.sleep(0.5) # Small delay for each detailed race request
        current_date += timedelta(days=1)
        time.sleep(1) # Delay between daily race list requests

    # Save raw data (optional, for debugging/archiving)
    with open(f"{OUTPUT_DIR}/raw_race_data_{START_DATE.strftime('%Y%m%d')}_{END_DATE.strftime('%Y%m%d')}.json", "w") as f:
        json.dump(all_raw_race_data, f, indent=4)

    # Convert processed data to DataFrame and save as CSV
    if all_processed_records:
        df = pd.DataFrame(all_processed_records)
        df.to_csv(f"{OUTPUT_DIR}/processed_race_data_{START_DATE.strftime('%Y%m%d')}_{END_DATE.strftime('%Y%m%d')}.csv", index=False)
        print(f"Successfully ingested and processed {len(df)} records.")
        print(f"Data saved to {OUTPUT_DIR}/processed_race_data_{START_DATE.strftime('%Y%m%d')}_{END_DATE.strftime('%Y%m%d')}.csv")
    else:
        print("No data processed.")

    print("Data ingestion pipeline finished.")

if __name__ == "__main__":
    # Create output directory if it doesn't exist
    import os
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    run_ingestion_pipeline()

