import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import { Upload, Shield, Activity, RefreshCw, Search, CheckCircle, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';

const API_BASE_URL = 'http://localhost:8000';

function App() {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    // Search state
    const [searchId, setSearchId] = useState('');
    const [prediction, setPrediction] = useState<any>(null);
    const [searchLoading, setSearchLoading] = useState(false);

    // ... handleFileChange remains same ...
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        setError(null);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const response = await axios.post(`${API_BASE_URL}/upload`, formData);
            setResults(response.data.results);
        } catch (err: any) {
            setError(err.response?.data?.detail || 'An error occurred during upload.');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (!searchId) return;
        setSearchLoading(true);
        setError(null);
        try {
            const response = await axios.post(`${API_BASE_URL}/predict`, { id: searchId });
            setPrediction(response.data);

            // If we are on landing page but search works, we need to fetch results to show the dashboard
            if (!results) {
                const resResponse = await axios.get(`${API_BASE_URL}/results`);
                setResults(resResponse.data);
            }
        } catch (err: any) {
            setError(err.response?.data?.detail || 'ID not found in current dataset. Please upload a dataset first.');
        } finally {
            setSearchLoading(false);
        }
    };

    const prepareComparisonData = (pred: any) => {
        if (!pred || !pred.comparison) return [];
        // Extract top features to show (those with highest values or just first few)
        const features = Object.keys(pred.comparison.transaction).slice(0, 6);
        return features.map(feat => ({
            name: feat.replace(/([A-Z])/g, ' $1').trim(),
            Transaction: pred.comparison.transaction[feat],
            'Avg Legitimate': pred.comparison.avg_legit[feat],
            'Avg Fraudulent': pred.comparison.avg_fraud[feat]
        }));
    };

    const prepareProbData = (pred: any) => {
        if (!pred || !pred.all_models) return [];
        return Object.keys(pred.all_models).map(name => ({
            name,
            Probability: pred.all_models[name].probability,
            status: pred.all_models[name].prediction
        }));
    };

    return (
        <div className="container">
            <header className="header">
                <h1>Ethereum Fraud Detection</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Advanced Machine Learning Analysis for Blockchain Transactions</p>
            </header>

            {!results && (
                <div className="landing-grid slide-in">
                    {/* Upload Card */}
                    <section className="glass-card dual-engage-card">
                        <div className="card-badge">BATCH ANALYSIS</div>
                        <Upload size={40} color="var(--primary)" style={{ marginBottom: '1rem' }} />
                        <h3>Train & Analyze</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                            Upload your Ethereum transaction dataset (.csv) to train custom detection models.
                        </p>
                        <div className="upload-box">
                            <input type="file" onChange={handleFileChange} accept=".csv" id="fileInput" hidden />
                            <label htmlFor="fileInput" className="file-label">
                                {file ? file.name : "Choose Dataset File"}
                            </label>
                            <button className="btn-primary" onClick={handleUpload} disabled={!file || loading} style={{ width: '100%' }}>
                                {loading ? <div className="loading-spinner" style={{ width: 20, height: 20, borderTopColor: 'white' }}></div> : 'Start Training'}
                            </button>
                        </div>
                    </section>

                    {/* Quick Search Card */}
                    <section className="glass-card dual-engage-card search-card">
                        <div className="card-badge accent">QUICK LOOKUP</div>
                        <Search size={40} color="var(--accent)" style={{ marginBottom: '1rem' }} />
                        <h3>Instant Predict</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                            Enter a transaction ID or Address to instantly verify its risk status.
                        </p>
                        <div className="search-box-standalone">
                            <div className="search-bar premium">
                                <input
                                    type="text"
                                    placeholder="Enter Address/ID..."
                                    value={searchId}
                                    onChange={(e) => setSearchId(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                />
                                <button onClick={handleSearch} disabled={searchLoading}>
                                    {searchLoading ? <div className="loading-spinner" style={{ width: 16, height: 16 }}></div> : <Search size={18} />}
                                </button>
                            </div>
                            <p className="hint">Try searching: 0x00...94b5</p>
                        </div>
                    </section>
                </div>
            )}
            {error && !results && <p className="error-toast">{error}</p>}

            {results && (
                <div className="dashboard-layout">
                    {/* Sidebar Side Box */}
                    <aside className="sidebar">
                        <div className="glass-card side-box">
                            <h3>🔍 Analysis Summary</h3>
                            <div className="summary-item">
                                <span className="label">Total Analyzed:</span>
                                <span className="value">{results.summary.total_transactions} txs</span>
                            </div>
                            <div className="summary-item">
                                <span className="label">Overall Accuracy:</span>
                                <span className="value">{(results.summary.overall_accuracy * 100).toFixed(2)}%</span>
                            </div>

                            <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '1.5rem 0' }} />

                            <div className="search-section">
                                <h4>Predict Transaction</h4>
                                <div className="search-bar">
                                    <input
                                        type="text"
                                        placeholder="Enter Address/ID..."
                                        value={searchId}
                                        onChange={(e) => setSearchId(e.target.value)}
                                    />
                                    <button onClick={handleSearch} disabled={searchLoading}>
                                        {searchLoading ? <div className="loading-spinner" style={{ width: 16, height: 16 }}></div> : <Search size={18} />}
                                    </button>
                                </div>
                            </div>

                            {prediction && (
                                <div className="prediction-box slide-in" style={{ borderColor: prediction.prediction === 'Fraudulent' ? '#ef4444' : '#10b981' }}>
                                    <div className="prediction-header">
                                        {prediction.prediction === 'Fraudulent' ? <AlertTriangle color="#ef4444" size={20} /> : <CheckCircle color="#10b981" size={20} />}
                                        <span style={{ fontWeight: 'bold', color: prediction.prediction === 'Fraudulent' ? '#ef4444' : '#10b981' }}>
                                            {prediction.prediction}
                                        </span>
                                    </div>
                                    <div className="prediction-id">ID: {prediction.id}</div>

                                    <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
                                        <div style={{ marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                                <span>Random Forest</span>
                                                <span>Model Reliability: {prediction.all_models["Random Forest"]?.model_reliability}%</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Address Accuracy:</span>
                                                <span style={{ fontWeight: 'bold', color: 'var(--accent)', fontSize: '1rem' }}>{prediction.all_models["Random Forest"]?.address_accuracy}%</span>
                                            </div>
                                        </div>

                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                                <span>XGBoost</span>
                                                <span>Model Reliability: {prediction.all_models["XGBoost"]?.model_reliability}%</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Address Accuracy:</span>
                                                <span style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '1rem' }}>{prediction.all_models["XGBoost"]?.address_accuracy}%</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: '1.5rem', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem' }}>
                                        <h5 style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>SUITABILITY VERDICT</h5>
                                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', fontWeight: 'bold' }}>
                                            {prediction.all_models["Random Forest"]?.probability > 50 && prediction.all_models["XGBoost"]?.probability > 50
                                                ? "⚠️ High Risk - Full Consensus"
                                                : prediction.all_models["Random Forest"]?.probability < 50 && prediction.all_models["XGBoost"]?.probability < 50
                                                    ? "✅ Low Risk - Full Consensus"
                                                    : "❓ Mixed - Review Required"}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button className="btn-secondary" onClick={() => { setResults(null); setPrediction(null); }} style={{ width: '100%', marginTop: '1rem' }}>
                            <RefreshCw size={16} /> New Analysis
                        </button>
                    </aside>

                    {/* Main Content Area */}
                    <main className="main-content">
                        {prediction ? (
                            <div className="transaction-focus slide-in">
                                <div className="glass-card full-plot-card">
                                    <h3>Input Analysis: Feature Comparison</h3>
                                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                                        How this transaction (blue) compares to the average values of legitimate (green) and fraudulent (red) accounts.
                                    </p>
                                    <div style={{ height: 400 }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={prepareComparisonData(prediction)}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} interval={0} angle={-30} textAnchor="end" height={60} />
                                                <YAxis stroke="#94a3b8" />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />
                                                <Bar dataKey="Transaction" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="Avg Legitimate" fill="#10b981" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="Avg Fraudulent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="glass-card" style={{ marginTop: '2rem', padding: '1.5rem', borderLeft: '4px solid var(--accent)' }}>
                                    <h3>🤖 Security Recommendation</h3>
                                    <p style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>
                                        {prediction.all_models["Random Forest"]?.probability > 50 && prediction.all_models["XGBoost"]?.probability > 50
                                            ? "Critical: Both models identify this transaction as FRAUDULENT with high confidence."
                                            : prediction.all_models["Random Forest"]?.probability < 50 && prediction.all_models["XGBoost"]?.probability < 50
                                                ? "Safe: Both systems evaluate this account as LEGITIMATE with high consensus."
                                                : "Notice: The models show conflicting results. Random Forest (our top-performer) suggests this is " + prediction.all_models["Random Forest"]?.prediction + "."}
                                    </p>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                        * Note: Random Forest is prioritized as the primary model due to its higher overall accuracy ({(results.metrics["Random Forest"]?.accuracy * 100).toFixed(1)}%).
                                    </p>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
                                    <div className="glass-card">
                                        <h3>Random Forest Check</h3>
                                        <div style={{ padding: '1.5rem', textAlign: 'center' }}>
                                            <div style={{ fontSize: '3.5rem', fontWeight: 'bold', color: prediction.all_models["Random Forest"]?.probability > 50 ? '#ef4444' : 'var(--accent)' }}>
                                                {prediction.all_models["Random Forest"]?.probability}%
                                            </div>
                                            <p style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                                                {prediction.all_models["Random Forest"]?.prediction.toUpperCase()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="glass-card">
                                        <h3>XGBoost Check</h3>
                                        <div style={{ padding: '1.5rem', textAlign: 'center' }}>
                                            <div style={{ fontSize: '3.5rem', fontWeight: 'bold', color: prediction.all_models["XGBoost"]?.probability > 50 ? '#ef4444' : 'var(--primary)' }}>
                                                {prediction.all_models["XGBoost"]?.probability}%
                                            </div>
                                            <p style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                                                {prediction.all_models["XGBoost"]?.prediction.toUpperCase()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="features-grid">
                                    <div className="glass-card featured-card">
                                        <div className="card-header">
                                            <Shield size={24} color="var(--accent)" />
                                            <h3>Random Forest Performance</h3>
                                        </div>
                                        <div className="best-metrics">
                                            <div className="metric-item">
                                                <span className="value">{(results.metrics["Random Forest"]?.accuracy * 100).toFixed(1)}%</span>
                                                <span className="label">Accuracy</span>
                                            </div>
                                            <div className="metric-item">
                                                <span className="value">{(results.metrics["Random Forest"]?.roc_auc).toFixed(2)}</span>
                                                <span className="label">ROC AUC</span>
                                            </div>
                                        </div>
                                        <img src={`${API_BASE_URL}/visualizations/cm_random_forest.png`} className="plot-image" alt="RF Confusion Matrix" />
                                    </div>

                                    <div className="glass-card featured-card">
                                        <div className="card-header">
                                            <Activity size={24} color="var(--primary)" />
                                            <h3>XGBoost Performance</h3>
                                        </div>
                                        <div className="best-metrics">
                                            <div className="metric-item">
                                                <span className="value">{(results.metrics["XGBoost"]?.accuracy * 100).toFixed(1)}%</span>
                                                <span className="label">Accuracy</span>
                                            </div>
                                            <div className="metric-item">
                                                <span className="value">{(results.metrics["XGBoost"]?.roc_auc).toFixed(2)}</span>
                                                <span className="label">ROC AUC</span>
                                            </div>
                                        </div>
                                        <img src={`${API_BASE_URL}/visualizations/cm_xgboost.png`} className="plot-image" alt="XGB Confusion Matrix" />
                                    </div>
                                </div>

                                <div className="results-grid">
                                    <div className="glass-card metric-card">
                                        <h3>Model Comparison (ROC)</h3>
                                        <img src={`${API_BASE_URL}/visualizations/roc_curve_comparison.png`} className="plot-image" alt="ROC Curves" />
                                    </div>
                                    <div className="glass-card metric-card">
                                        <h3>Metrics Comparison</h3>
                                        <img src={`${API_BASE_URL}/visualizations/metrics_comparison.png`} className="plot-image" alt="Metrics" />
                                    </div>
                                    <div className="glass-card metric-card" style={{ gridColumn: 'span 2' }}>
                                        <h3>Feature Importance (Random Forest)</h3>
                                        <img src={`${API_BASE_URL}/visualizations/feature_importance_random_forest.png`} className="plot-image" alt="Feature Importance" />
                                    </div>
                                </div>
                            </>
                        )}
                    </main>
                </div>
            )}
        </div>
    );
}

export default App;
