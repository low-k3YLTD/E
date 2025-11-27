import requests
from bs4 import BeautifulSoup
import pandas as pd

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
    horse_tables = soup.find_all("table")

    for table in horse_tables:
        rows = table.find_all("tr")
        if len(rows) < 2:
            continue

        # Extract horse name and formline
        header_row = rows[0]
        horse_name = header_row.find("b").text.strip() if header_row.find("b") else "Unknown Horse"

        # Extract race details
        for i in range(2, len(rows)):
            cols = rows[i].find_all("td")
            if len(cols) >= 5:
                race_data = {
                    "horse_name": horse_name,
                    "date": cols[0].text.strip(),
                    "track": cols[1].text.strip(),
                    "race_type": cols[2].text.strip(),
                    "distance": cols[3].text.strip(),
                    "position": cols[4].text.strip(),
                    "details": cols[5].text.strip() if len(cols) > 5 else "",
                    "stakes": cols[6].text.strip() if len(cols) > 6 else ""
                }
                all_races.append(race_data)

    return all_races

def main():
    # The initial page led to a list of seasons. Let's construct those URLs.
    # Example URL: https://www.racebase.co.nz/best1213.htm
    seasons = [f"best{str(year-1)[-2:]}{str(year)[-2:]}.htm" for year in range(2013, 2025)]
    all_race_data = []

    for season in seasons:
        season_url = BASE_URL + season
        print(f"Scraping season: {season_url}")
        race_data = scrape_season_page(season_url)
        all_race_data.extend(race_data)

    if all_race_data:
        df = pd.DataFrame(all_race_data)
        df.to_csv("racebase_historical_data.csv", index=False)
        print("Scraping complete. Data saved to racebase_historical_data.csv")
    else:
        print("No data scraped.")

if __name__ == "__main__":
    main()

