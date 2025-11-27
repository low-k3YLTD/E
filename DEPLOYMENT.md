# Deployment Guide - Oracle Engine

## Prerequisites

You will need Node.js 22+, pnpm package manager, MySQL 8.0+ or TiDB, a Stripe account for payments, The Racing API key from theracingapi.com, and a Manus account for OAuth authentication.

## Environment Variables Required

Create a `.env` file with the following variables:

```
DATABASE_URL=mysql://user:password@host:3306/oracle_engine
JWT_SECRET=your-secret-key
VITE_APP_ID=your-manus-app-id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im
OWNER_OPEN_ID=your-owner-id
OWNER_NAME=Your Name
VITE_APP_TITLE=Oracle Engine
VITE_APP_LOGO=https://your-logo-url
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=your-api-key
RACING_API_KEY=your-racing-api-key
STRIPE_SECRET_KEY=sk_live_your-stripe-key
STRIPE_PUBLISHABLE_KEY=pk_live_your-stripe-key
```

## Installation and Build

Start by installing dependencies and setting up the database:

```bash
pnpm install
pnpm db:push
pnpm build
```

## Deployment Options

### Option A: Manus.space (Recommended)

Push your code to a Git repository, connect it to Manus.space, set all environment variables in the dashboard, and deploy through the UI. This is the recommended approach as it handles all infrastructure automatically.

### Option B: Docker

Build and run using Docker with the following commands:

```bash
docker build -t oracle-engine .
docker run -p 3000:3000 --env-file .env oracle-engine
```

### Option C: Traditional Server

For a traditional server deployment, simply run:

```bash
pnpm start
```

## Post-Deployment Verification

After deployment, verify everything is working correctly by testing the database connection, creating an admin user, testing live predictions, testing payments, and monitoring the system.

Test the database connection with `pnpm db:push --verify`. Create an admin user by running the SQL command `UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';`. Visit `/live`, select a meeting and race, and verify predictions load. Visit `/founder` and use Stripe test card 4242 4242 4242 4242 to verify checkout works. Visit `/admin/oracle` (admin only) to check system health and review prediction accuracy.

## Troubleshooting

If you encounter a database connection error, check that DATABASE_URL is correct, verify MySQL/TiDB is running, and check firewall rules. For Racing API rate limit errors, the service automatically falls back to cached data, so wait 1 hour for the limit to reset or upgrade the Racing API plan. If Stripe integration isn't working, verify STRIPE_SECRET_KEY is set, check Stripe account is in live mode, and verify webhook endpoints are configured. When predictions don't load, check Racing API key is valid, verify network connectivity, check ML models are loaded, and review server logs.

## Monitoring

Check health with `curl http://localhost:3000/health`. View logs with `pnpm dev` for development or `pm2 logs oracle-engine` for production. Monitor database stats with the SQL query:

```sql
SELECT 'Meetings' as table_name, COUNT(*) as count FROM racing_meetings
UNION ALL SELECT 'Events', COUNT(*) FROM racing_events
UNION ALL SELECT 'Predictions', COUNT(*) FROM race_predictions
UNION ALL SELECT 'Results', COUNT(*) FROM race_results;
```

## Performance Tuning

Optimize your database by creating indexes on frequently queried columns:

```sql
CREATE INDEX idx_event_status ON racing_events(status);
CREATE INDEX idx_prediction_event ON race_predictions(event_id);
CREATE INDEX idx_result_event ON race_results(event_id);
```

Improve API caching by increasing CACHE_DURATION_MINUTES in racingApiService.ts, implementing Redis for distributed cache, and pre-caching popular meetings.

## Security

Always use HTTPS in production, rotate JWT_SECRET regularly, enable database SSL, use strong passwords, enable 2FA for admin accounts, and perform regular security audits.

## Backup and Recovery

Create daily backups with `mysqldump -u user -p database > backup_$(date +%Y%m%d).sql`. Restore from backup with `mysql -u user -p database < backup_20251124.sql`. Consider using AWS RDS automated backups or similar service for production.

