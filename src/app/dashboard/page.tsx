'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './dashboard.css';

interface TestResult {
  mode: 'kraepelin' | 'pauli';
  date: string;
  totalTime: number;
  answers: Record<string, { val: number; correct: boolean; timestamp: number }>;
}

export default function DashboardPage() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const saved = JSON.parse(localStorage.getItem('kp_results') || '[]');
    setResults(saved.reverse()); // latest first
  }, []);

  const calculateStats = (res: TestResult) => {
    const answerKeys = Object.keys(res.answers);
    const totalAnswers = answerKeys.length;
    const correctAnswers = answerKeys.filter(k => res.answers[k].correct).length;
    const accuracy = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0;
    
    // Speed: answers per minute
    const speed = totalAnswers > 0 ? Math.round((totalAnswers / res.totalTime) * 60) : 0;

    return { totalAnswers, correctAnswers, accuracy, speed };
  };

  const generateChartData = (res: TestResult) => {
    const cols: Record<number, { correct: number; total: number }> = {};
    
    Object.keys(res.answers).forEach(key => {
      const colIndex = parseInt(key.split('-')[0]);
      if (!cols[colIndex]) cols[colIndex] = { correct: 0, total: 0 };
      
      cols[colIndex].total += 1;
      if (res.answers[key].correct) {
        cols[colIndex].correct += 1;
      }
    });

    const maxCol = Math.max(-1, ...Object.keys(cols).map(Number));
    const data = [];
    
    for (let i = 0; i <= maxCol; i++) {
      const correct = cols[i]?.correct || 0;
      const total = cols[i]?.total || 0;
      const wrong = total - correct;
      
      const prevCorrect = i > 0 ? (cols[i-1]?.correct || 0) : 0;
      const isDecreasing = i > 0 && correct < prevCorrect;
      
      data.push({
        name: `${i + 1}`,
        Correct: correct,
        Total: total,
        isFailing: isDecreasing || wrong >= 2,
      });
    }
    
    return data;
  };

  const renderGradientStops = (data: any[]) => {
    if (data.length < 2) return <stop offset="0%" stopColor="#2563eb" />;
    const stops = [];
    const step = 100 / (data.length - 1);
    
    for (let i = 0; i < data.length - 1; i++) {
      const isRed = data[i + 1].isFailing;
      const color = isRed ? '#ef4444' : '#2563eb';
      stops.push(<stop key={`start-${i}`} offset={`${i * step}%`} stopColor={color} />);
      stops.push(<stop key={`end-${i}`} offset={`${(i + 1) * step}%`} stopColor={color} />);
    }
    return stops;
  };

  if (!isClient) return null; // Avoid hydration mismatch

  return (
    <main className="container dashboard-main">
      <header className="dash-header">
        <h1>Your Dashboard</h1>
        <Link href="/" className="btn-secondary">← Back Home</Link>
      </header>

      {results.length === 0 ? (
        <div className="empty-state">
          <p>No test results found yet. Start practicing!</p>
          <Link href="/" className="btn-primary">Go to Home</Link>
        </div>
      ) : (
        <div className="results-list">
          {results.map((res, i) => {
            const stats = calculateStats(res);
            const chartData = generateChartData(res);
            const gradientId = `colorCurve-${i}`;
            
            return (
              <div key={i} className="result-card">
                <div className="result-header">
                  <h3>{res.mode === 'kraepelin' ? 'Kraepelin Test' : 'Pauli Test'}</h3>
                  <span className="date">{new Date(res.date).toLocaleString()}</span>
                </div>
                
                <div className="stats-grid">
                  <div className="stat-box">
                    <span className="stat-label">Speed (APM)</span>
                    <span className="stat-value">{stats.speed}</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Accuracy</span>
                    <span className="stat-value">{stats.accuracy}%</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Total Correct</span>
                    <span className="stat-value">{stats.correctAnswers} / {stats.totalAnswers}</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Duration</span>
                    <span className="stat-value">{Math.round(res.totalTime / 60)} min</span>
                  </div>
                </div>
                
                <div className="chart-container">
                  <h4 className="chart-title">Work Curve (Kurva Kerja)</h4>
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                            {renderGradientStops(chartData)}
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="Correct" 
                          stroke={`url(#${gradientId})`} 
                          strokeWidth={3} 
                          dot={(props: any) => {
                            const { cx, cy, payload, key } = props;
                            if (!cx || !cy) return null;
                            const isRed = payload.isFailing;
                            return (
                              <circle key={key} cx={cx} cy={cy} r={isRed ? 5 : 4} fill={isRed ? '#ef4444' : '#2563eb'} />
                            );
                          }} 
                          activeDot={{ r: 7 }} 
                        />
                        <Line type="monotone" dataKey="Total" stroke="#cbd5e1" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="chart-subtitle">
                    <span style={{color: '#2563eb', fontWeight: 'bold'}}>Blue</span> = Increasing/Stable &nbsp;|&nbsp; 
                    <span style={{color: '#ef4444', fontWeight: 'bold'}}> Red</span> = Decreasing or Multiple Mistakes
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
