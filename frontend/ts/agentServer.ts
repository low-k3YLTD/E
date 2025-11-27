import express from 'express';
import { continuousPredictionAgent } from './continuousPredictionAgent';

const app = express();
const PORT = 3000;

app.use(express.json());

// Allow CORS for frontend access
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// Start the agent when the server starts
continuousPredictionAgent.start().catch(console.error);

// Endpoint to get agent metrics
app.get('/api/agent/metrics', (req, res) => {
    res.json(continuousPredictionAgent.getMetrics());
});

// Endpoint to get prediction history
app.get('/api/agent/history', (req, res) => {
    const limit = parseInt(req.query.limit as string) || 10;
    res.json(continuousPredictionAgent.getPredictionHistory(limit));
});

// Endpoint to manually trigger a prediction cycle (for testing)
app.post('/api/agent/trigger', async (req, res) => {
    // Note: The agent runs on an interval, this is for immediate testing
    // await continuousPredictionAgent.runPredictionCycle(); // Private method, need to expose or refactor
    res.status(200).json({ message: 'Prediction cycle triggered (or will run on next interval).' });
});

app.listen(PORT, () => {
    console.log(`[Agent Server] Running on http://localhost:${PORT}`);
});
