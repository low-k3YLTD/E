# Racing API Integration Guide

## Overview

Oracle Engine integrates with The Racing API (theracingapi.com) for live NZ/AU thoroughbred race data. This guide explains how the integration works and how to set it up.

## Getting Started

Visit https://theracingapi.com and create a free account. Generate your API key from the dashboard and add it to your `.env` file as `RACING_API_KEY=your-key`.

## API Endpoints Used

The service uses four main endpoints from The Racing API:

**Get Meetings** - `GET /racing/meetings?country=NZ` returns upcoming racing meetings for New Zealand.

**Get Races** - `GET /racing/events/{meeting_id}` returns all races scheduled for a specific meeting.

**Get Horses** - `GET /racing/horses/{race_id}` returns all horses participating in a race along with current odds.

**Get Results** - `GET /racing/results/{race_id}` returns final race results after the race completes.

## Rate Limiting

The free tier allows 100 requests per minute. The service automatically tracks your usage and falls back to cached data if you exceed the limit. The hourly counter resets automatically, and you can upgrade to a paid plan for higher limits.

## Caching Strategy

All API responses are cached for 60 minutes in both memory and the database. If the API becomes unavailable, the system automatically returns cached data. You can manually invalidate the cache via the API if needed.

## Integration Flow

When a user makes a prediction, the system follows this flow: User selects a meeting (GET /racing/meetings?country=NZ), system fetches races (GET /racing/events/{meeting_id}), user selects a race (GET /racing/horses/{race_id}), system runs predictions through the LightGBM model, race finishes (GET /racing/results/{race_id}), system tracks accuracy in hit rate stats.

## Data Storage

All API responses are cached in the database across several tables. The racing_meetings table stores venue, date, and race count updated hourly. The racing_events table stores race details, conditions, and status updated as races progress. The racing_horses table stores horse info, odds, and jockey information updated every 5 minutes. The race_predictions table stores our model predictions linked to events. The race_results table stores actual outcomes used for accuracy tracking.

## Error Handling

If the API is unavailable, the system returns cached data and displays a "Data may be delayed" message. When rate limits are exceeded, the system waits for the next hour, uses cached data, and logs a warning. For invalid race IDs, the system returns a 404 error and suggests alternative races.

## Testing

During development, you can test with mock data by defining mock meetings in your code. To test with live data, set your RACING_API_KEY, run `pnpm dev`, visit http://localhost:3000/live, select Ellerslie meeting, and verify races load. Monitor API usage with the SQL query:

```sql
SELECT api_name, requests_today, requests_this_hour
FROM api_rate_limits
WHERE api_name = 'racing_api';
```

## Troubleshooting

If you see "API key invalid", verify the key in your `.env` file, check it hasn't expired, and regenerate from theracingapi.com dashboard if needed. For "Rate limit exceeded" errors, wait 1 hour for the reset, upgrade to a paid plan for higher limits, or implement Redis for distributed caching. If "No races found" appears, verify the meeting ID is correct, check the racing calendar on theracingapi.com, or try a different country (AU instead of NZ). When "Predictions not loading" occurs, check that Racing API is returning data, verify ML models are loaded, and review server logs.

## Support

For API-specific issues, contact The Racing API support directly. For integration issues with Oracle Engine, email low.k3yltd@gmail.com.

