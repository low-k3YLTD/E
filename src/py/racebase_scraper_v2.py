import requests
from bs4 import BeautifulSoup
import pandas as pd
import re

BASE_URL = "https://www.racebase.co.nz/"

def get_soup(url):
    try:
        response = requests.get(url)
        response.raise_for_status()
        return BeautifulSoup(response.content, "html.parser")
    except requests.exceptions.RequestException as e:
        print(f"Error fetching {url}: {e}")
        return None

def scrape_season_page(season_url):
    soup = get_soup(season_url)
    if not soup:
        return []

    all_races = []
    # Find all tables that contain horse data
    # The structure is usually a <table> for each horse, containing its name and then race results
    horse_tables = soup.find_all("table")

    for table in horse_tables:
        rows = table.find_all("tr")
        if not rows: # Skip empty tables
            continue

        horse_name = "Unknown Horse"
        # Attempt to extract horse name from the first row, which often contains the name in a <strong> tag
        first_row_strong_tag = rows[0].find("strong")
        if first_row_strong_tag:
            name_text = first_row_strong_tag.get_text(strip=True)
            # Regex to capture the name after the number and optional dot, up to 'Season Formline' or end of string
            name_match = re.match(r"^\d+\.?\s*([A-Za-z\s\n-]+?)(?:\s*Season Formline.*|$)", name_text)
            if name_match:
                horse_name = name_match.group(1).strip()
            else:
                # Fallback if no number prefix, just take the strong text
                horse_name = name_text.strip()
            
        # Further clean up horse name, removing any extraneous text like 'Season Formline' or 'Pos Horse Score'
        horse_name = re.sub(r"Season Formline.*", "", horse_name, flags=re.DOTALL).strip()
        horse_name = re.sub(r"Pos Horse Score.*", "", horse_name, flags=re.DOTALL).strip()

        if not horse_name or horse_name == "Unknown Horse": # Skip if horse name is not found or empty
            continue

        # Iterate through rows to find race details
        # Race details usually start after the horse's basic info (breeding/trainer) and have a date format
        race_data_start_index = -1
        for i, row in enumerate(rows):
            cols = row.find_all("td")
            if len(cols) > 0 and re.match(r"^\d{1,2}\s[A-Za-z]{3}\s\d{2}", cols[0].get_text(strip=True)):
                race_data_start_index = i
                break

        if race_data_start_index == -1:
            continue # No race data found for this horse

        for i in range(race_data_start_index, len(rows)):
            cols = rows[i].find_all("td")
            # Ensure it's a valid race data row and not a continuation of horse details or an empty row
            if len(cols) < 5 or not re.match(r"^\d{1,2}\s[A-Za-z]{3}\s\d{2}", cols[0].get_text(strip=True)):
                continue

            race_data = {
                "horse_name": horse_name,
                "date": cols[0].get_text(strip=True),
                "track": cols[1].get_text(strip=True),
                "race_type": cols[2].get_text(strip=True),
                "distance": cols[3].get_text(strip=True),
                "position": cols[4].get_text(strip=True),
                "details": cols[5].get_text(strip=True) if len(cols) > 5 else "",
                "stakes": cols[6].get_text(strip=True) if len(cols) > 6 else ""
            }
            all_races.append(race_data)

    return all_races

def main():
    # Correct season URLs based on observation from the website
    # The format is bestYY-YY.htm for all seasons.
    # The earliest visible link on the homepage is 1997-98, and the latest is 2024-25.
    seasons = []
    for start_year in range(1997, 2025):
        end_year = start_year + 1
        seasons.append(f"best{str(start_year)[-2:]}{str(end_year)[-2:]}.htm")
    
    seasons = list(set(seasons)) # Remove duplicates
    seasons.sort()

    all_race_data = []

    for season in seasons:
        season_url = BASE_URL + season
        print(f"Scraping season: {season_url}")
        race_data = scrape_season_page(season_url)
        all_race_data.extend(race_data)

    if all_race_data:
        df = pd.DataFrame(all_race_data)
        df.to_csv("racebase_historical_data_v3.csv", index=False)
        print(f"Scraping complete. Data saved to racebase_historical_data_v3.csv with {len(all_race_data)} records.")
    else:
        print("No data scraped successfully for any season.")

if __name__ == "__main__":
    main()

