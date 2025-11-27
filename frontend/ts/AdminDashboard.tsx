import React, { useState, useEffect } from 'react';

interface AgentMetrics {
    totalPredictions: number;
    correctPredictions: number;
    accuracy: number;
    lastUpdateTime: string;
    modelVersion: string;
    averageConfidence: number;
}

interface PredictionRecord {
    raceId: string;
    horseName: string;
    track: string;
    predictedWinProbability: number;
    confidence: number;
    status: "pending" | "completed" | "error";
    actualResult?: "win" | "loss";
    feedback?: number;
}

const API_URL = 'http://localhost:3000/api/agent'; // Will be proxied in deployment

const AdminDashboard: React.FC = () => {
    const [metrics, setMetrics] = useState<AgentMetrics | null>(null);
    const [history, setHistory] = useState<PredictionRecord[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const [metricsRes, historyRes] = await Promise.all([
                fetch(`${API_URL}/metrics`),
                fetch(`${API_URL}/history?limit=10`),
            ]);

            const metricsData = await metricsRes.json();
            const historyData = await historyRes.json();

            setMetrics(metricsData);
            setHistory(historyData);
        } catch (error) {
            console.error("Failed to fetch agent data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Refresh every 5 seconds
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return <div>Loading Oracle Engine Admin Dashboard...</div>;
    }

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h1>Oracle Engine Live Feed & Prediction Agent (MVP)</h1>
            <p><strong>Status:</strong> <span style={{ color: metrics ? 'green' : 'red' }}>{metrics ? 'LIVE' : 'OFFLINE'}</span></p>

            {metrics && (
                <div style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '20px' }}>
                    <h2>Agent Metrics</h2>
                    <p><strong>Model Version:</strong> {metrics.modelVersion}</p>
                    <p><strong>Total Predictions:</strong> {metrics.totalPredictions}</p>
                    <p><strong>Correct Predictions:</strong> {metrics.correctPredictions}</p>
                    <p><strong>Accuracy:</strong> {(metrics.accuracy * 100).toFixed(2)}%</p>
                    <p><strong>Average Confidence:</strong> {(metrics.averageConfidence * 100).toFixed(2)}%</p>
                    <p><strong>Last Update:</strong> {new Date(metrics.lastUpdateTime).toLocaleTimeString()}</p>
                </div>
            )}

            <h2>Latest Predictions (Last 10)</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ background: '#f2f2f2' }}>
                        <th style={tableHeaderStyle}>Race ID</th>
                        <th style={tableHeaderStyle}>Horse</th>
                        <th style={tableHeaderStyle}>Track</th>
                        <th style={tableHeaderStyle}>Win Prob.</th>
                        <th style={tableHeaderStyle}>Confidence</th>
                        <th style={tableHeaderStyle}>Status</th>
                        <th style={tableHeaderStyle}>Actual Result</th>
                    </tr>
                </thead>
                <tbody>
                    {history.map((p, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                            <td style={tableCellStyle}>{p.raceId}</td>
                            <td style={tableCellStyle}>{p.horseName}</td>
                            <td style={tableCellStyle}>{p.track}</td>
                            <td style={tableCellStyle}>{(p.predictedWinProbability * 100).toFixed(1)}%</td>
                            <td style={tableCellStyle}>{(p.confidence * 100).toFixed(1)}%</td>
                            <td style={tableCellStyle}><span style={{ color: p.status === 'completed' ? 'blue' : 'orange' }}>{p.status}</span></td>
                            <td style={tableCellStyle}><span style={{ color: p.feedback === 1 ? 'green' : p.feedback === 0 ? 'red' : 'gray' }}>{p.actualResult || 'N/A'}</span></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const tableHeaderStyle = {
    padding: '10px',
    textAlign: 'left' as const,
    border: '1px solid #ccc'
};

const tableCellStyle = {
    padding: '10px',
    border: '1px solid #eee'
};

export default AdminDashboard;
