import pandas as pd
import glob
import os

data_dir = "/home/ubuntu/data"
output_file = "/home/ubuntu/consolidated_race_data.csv"

# Find all races_YYYY.csv files
race_files = glob.glob(os.path.join(data_dir, "races_*.csv"))

# Read and concatenate all race data
all_races = []
for f in race_files:
    try:
        df = pd.read_csv(f)
        all_races.append(df)
    except Exception as e:
        print(f"Error reading {f}: {e}")

if all_races:
    consolidated_df = pd.concat(all_races, ignore_index=True)
    print(f"Total number of race records consolidated: {len(consolidated_df)}")
    
    # Save the consolidated data
    consolidated_df.to_csv(output_file, index=False)
    print(f"Consolidated data saved to {output_file}")
else:
    print("No race data files found or processed.")

# Note: We are only consolidating race data for now, as the model likely uses race-level features.
# Horse-level data (horses_YYYY.csv) would require a more complex merge/join operation.
# We will proceed with the consolidated race data.
