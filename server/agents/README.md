# Oracle Engine - Continuous Prediction System Agents

This directory contains the autonomous agents that power the Oracle Engine's continuous prediction and auto-retraining capabilities.

## Components

### 1. Continuous Prediction Agent
**File**: `continuousPredictionAgent.ts`

Monitors Tab.co.nz races and makes real-time predictions for all horses.

**Key Features**:
- Polls Tab.co.nz every 5 minutes
- Extracts race data and horse information
- Generates predictions using ensemble ML models
- Stores predictions with confidence scores
- Tracks processed races to avoid duplicates

**Usage**:
```typescript
import { continuousPredictionAgent } from "./agents/continuousPredictionAgent";

await continuousPredictionAgent.start();
const metrics = continuousPredictionAgent.getMetrics();
```

### 2. Result Collector
**File**: `resultCollector.ts`

Collects race outcomes and matches them with predictions for accuracy tracking.

**Key Features**:
- Polls Tab.co.nz for completed race results
- Matches results with stored predictions
- Calculates accuracy metrics by track and horse
- Feeds feedback to retraining engine
- Tracks hourly and daily statistics

**Usage**:
```typescript
import { resultCollector } from "./agents/resultCollector";

await resultCollector.start();
const metrics = resultCollector.getMetrics();
const accuracy = resultCollector.getAccuracyByTrack();
```

### 3. Auto-Retraining Engine
**File**: `autoRetrainingEngine.ts`

Analyzes prediction errors and automatically retrains models with corrections.

**Key Features**:
- Analyzes error patterns and biases
- Identifies systematic prediction failures
- Retrains models when accuracy drops
- Validates new models before deployment
- Manages model versioning and rollback

**Usage**:
```typescript
import { autoRetrainingEngine } from "./agents/autoRetrainingEngine";

autoRetrainingEngine.addFeedback({
  raceId: "12345",
  horseName: "Speedy Runner",
  track: "Ellerslie",
  predictedProbability: 0.65,
  actualResult: "win",
  timestamp: new Date(),
  modelVersion: "2.0-oracle-engine"
});

const metrics = autoRetrainingEngine.getMetrics();
```

### 4. Oracle Engine Orchestrator
**File**: `oracleEngineOrchestrator.ts`

Coordinates all components and manages system health.

**Key Features**:
- Manages component lifecycle
- Performs health checks
- Aggregates metrics from all components
- Logs comprehensive status reports
- Provides system diagnostics

**Usage**:
```typescript
import { oracleEngineOrchestrator } from "./agents/oracleEngineOrchestrator";

await oracleEngineOrchestrator.start();
const status = oracleEngineOrchestrator.getStatus();
const report = oracleEngineOrchestrator.getDetailedReport();
```

## Integration

### Server Startup

Add the orchestrator to your server startup sequence:

```typescript
// server/_core/index.ts or server/index.ts

import { oracleEngineOrchestrator } from "./agents/oracleEngineOrchestrator";

// Start the continuous prediction system
oracleEngineOrchestrator.start().catch((error) => {
  console.error("Failed to start Oracle Engine:", error);
  process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("Shutting down Oracle Engine...");
  oracleEngineOrchestrator.stop();
  process.exit(0);
});
```

### Expose Metrics via API

Create a tRPC endpoint to expose system metrics:

```typescript
// server/routers.ts

import { oracleEngineOrchestrator } from "./agents/oracleEngineOrchestrator";

export const appRouter = router({
  system: router({
    oracleMetrics: protectedProcedure.query(({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }
      return oracleEngineOrchestrator.getDetailedReport();
    }),
  }),
});
```

## Configuration

### Prediction Frequency

```typescript
// continuousPredictionAgent.ts
private updateInterval = 5 * 60 * 1000;  // 5 minutes
```

Adjust based on:
- **Shorter** (2-3 min): More frequent predictions, higher CPU
- **Longer** (10-15 min): Lower CPU usage, less frequent updates

### Result Collection Frequency

```typescript
// resultCollector.ts
private collectionInterval = 10 * 60 * 1000;  // 10 minutes
```

Adjust based on:
- **Shorter**: Faster feedback for retraining
- **Longer**: Fewer API calls to Tab.co.nz

### Retraining Threshold

```typescript
// autoRetrainingEngine.ts
private retrainingThreshold = 0.55;  // 55%
private minFeedbackSamples = 100;    // Minimum samples
```

Adjust based on:
- **Lower threshold**: More aggressive retraining
- **Higher threshold**: More conservative retraining
- **Fewer samples**: Faster iteration
- **More samples**: More stable models

## Monitoring

### Check System Status

```typescript
const status = oracleEngineOrchestrator.getStatus();
console.log(JSON.stringify(status, null, 2));
```

### View Detailed Report

```typescript
const report = oracleEngineOrchestrator.getDetailedReport();
console.log(JSON.stringify(report, null, 2));
```

### Export Metrics

```typescript
const metrics = oracleEngineOrchestrator.exportMetrics();
// Returns JSON string with all system metrics
```

## Logging

The system uses prefixed logging for easy identification:

- `[Orchestrator]` - System-level events
- `[Oracle Agent]` - Prediction events
- `[Result Collector]` - Result collection events
- `[Retraining Engine]` - Model retraining events

**Example Log Output**:
```
[Orchestrator] Starting Oracle Engine continuous prediction system...
[Oracle Agent] Starting continuous prediction agent...
[Oracle Agent] Starting prediction cycle...
[Oracle Agent] Saved prediction: Speedy Runner at Ellerslie
[Result Collector] Starting result collector...
[Result Collector] Processed result for race 12345: Winner Speedy Runner
[Retraining Engine] Starting automatic model retraining...
[Orchestrator] Health Check: HEALTHY
```

## Performance Metrics

### Expected Performance

| Metric | Expected Value |
|--------|----------------|
| Predictions/Hour | 500-2000 |
| Average Accuracy | 55-60% |
| Model Retraining | Weekly |
| System Uptime | 99.5%+ |
| Memory Usage | 200-500 MB |
| CPU Usage | 5-15% |

### Optimization Tips

1. **Database**: Add indexes on frequently queried columns
2. **Caching**: Cache Tab.co.nz responses (5-minute TTL)
3. **Batching**: Batch database inserts
4. **Memory**: Limit in-memory prediction storage

## Troubleshooting

### System Not Starting

**Check logs**:
```bash
pnpm run dev 2>&1 | grep -i error
```

**Common causes**:
- Database not connected
- Tab.co.nz API unreachable
- Missing ML models

### No Predictions

**Verify agent is running**:
```typescript
const status = oracleEngineOrchestrator.getStatus();
console.log(status.agentStatus.predictionAgent);
```

**Check Tab.co.nz API**:
```typescript
import { getTodaySchedule } from "../services/tabDataService";
const schedule = await getTodaySchedule();
console.log(schedule.meetings.length);
```

### High Memory Usage

**Reduce buffer size**:
```typescript
// In continuousPredictionAgent.ts
if (this.predictions.size > 5000) {
  // Clear old predictions
}
```

## Related Documentation

- `CONTINUOUS_PREDICTION_SYSTEM.md` - Full technical documentation
- `DEPLOYMENT_QUICKSTART.md` - Quick start guide
- `../../CONTINUOUS_PREDICTION_SYSTEM.md` - System architecture and deployment guide

## License

Part of the Oracle Engine v2.0 project.

