'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

type TestMode = 'kraepelin' | 'pauli';
type TestStatus = 'setup' | 'playing' | 'finished';

const ROWS = 20;
const COLS = 40;

interface Answer {
  val: number;
  correct: boolean;
  timestamp: number;
}

export default function TestEngine() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const modeParam = searchParams.get('mode') as TestMode | null;
  const mode: TestMode = modeParam === 'pauli' ? 'pauli' : 'kraepelin';

  const [status, setStatus] = useState<TestStatus>('setup');
  const [grid, setGrid] = useState<number[][]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  
  const [colIndex, setColIndex] = useState(0);
  const [rowIndex, setRowIndex] = useState(0); 
  
  // Settings State
  const [viewMode, setViewMode] = useState<'all' | 'single'>('all');
  const [intervalTime, setIntervalTime] = useState(mode === 'kraepelin' ? 15 : 300); // 300s = 5m
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hideErrors, setHideErrors] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);

  const [timeLeft, setTimeLeft] = useState(intervalTime);
  const [totalTime, setTotalTime] = useState(0);
  
  const activeCellRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync timeLeft when intervalTime changes during setup
  useEffect(() => {
    setTimeLeft(intervalTime);
  }, [intervalTime]);

  // Initialize grid
  useEffect(() => {
    const newGrid = [];
    for (let c = 0; c < COLS; c++) {
      const col = [];
      for (let r = 0; r < ROWS; r++) {
        col.push(Math.floor(Math.random() * 9) + 1); // 1-9
      }
      newGrid.push(col);
    }
    setGrid(newGrid);
    setRowIndex(mode === 'kraepelin' ? ROWS - 2 : 0);
  }, [mode]);

  // Timer logic
  useEffect(() => {
    if (status === 'playing') {
      timerRef.current = setInterval(() => {
        setTotalTime((prev) => prev + 1);
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimeUp();
            return 0; // will be reset by handleTimeUp if applicable
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, colIndex]); // Re-bind if colIndex changes to avoid stale closures if needed, but handleTimeUp uses refs or functional updates.

  // Using a ref for state to access in the timer without dependency issues
  const stateRef = useRef({ colIndex, mode, status, answers, intervalTime, soundEnabled });
  useEffect(() => {
    stateRef.current = { colIndex, mode, status, answers, intervalTime, soundEnabled };
  }, [colIndex, mode, status, answers, intervalTime, soundEnabled]);

  const handleTimeUp = useCallback(() => {
    const { colIndex, mode, intervalTime } = stateRef.current;
    if (mode === 'kraepelin') {
      if (colIndex < COLS - 1) {
        setColIndex(colIndex + 1);
        setRowIndex(ROWS - 2);
        setTimeLeft(intervalTime);
        playShiftSound();
      } else {
        finishTest();
      }
    } else {
      finishTest();
    }
  }, []);

  const playShiftSound = () => {
    if (!stateRef.current.soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.connect(ctx.destination);
      osc.frequency.value = 440;
      osc.start();
      setTimeout(() => osc.stop(), 200);
    } catch(e) {}
  };

  const restartTest = () => {
    setShowRestartConfirm(false);
    const newGrid = [];
    for (let c = 0; c < COLS; c++) {
      const col = [];
      for (let r = 0; r < ROWS; r++) {
        col.push(Math.floor(Math.random() * 9) + 1);
      }
      newGrid.push(col);
    }
    setGrid(newGrid);
    setRowIndex(mode === 'kraepelin' ? ROWS - 2 : 0);
    setColIndex(0);
    setAnswers({});
    setTimeLeft(intervalTime);
    setTotalTime(0);
  };

  const finishTest = () => {
    setStatus('finished');
    if (timerRef.current) clearInterval(timerRef.current);
    
    // Save results to local storage
    const result = {
      mode: stateRef.current.mode,
      date: new Date().toISOString(),
      answers: stateRef.current.answers,
      totalTime: mode === 'kraepelin' ? (stateRef.current.colIndex + 1) * stateRef.current.intervalTime : stateRef.current.intervalTime,
    };
    
    const existing = JSON.parse(localStorage.getItem('kp_results') || '[]');
    existing.push(result);
    localStorage.setItem('kp_results', JSON.stringify(existing));
  };

  // Auto-scroll to active cell when column changes
  useEffect(() => {
    if (activeCellRef.current && status === 'playing') {
      activeCellRef.current.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }
  }, [colIndex, status]);

  // Key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== 'playing' || showExitConfirm || showRestartConfirm) return;
      
      // Handle numeric answers
      if (e.key >= '0' && e.key <= '9') {
        const val = parseInt(e.key);
        processAnswer(val);
      } 
      // Handle manual column shift
      else if (e.key === 'ArrowRight') {
        manualColumnShift();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, colIndex, rowIndex, grid]);

  const manualColumnShift = () => {
    if (colIndex < COLS - 1) {
      setColIndex(colIndex + 1);
      setRowIndex(mode === 'kraepelin' ? ROWS - 2 : 0);
      if (mode === 'kraepelin') {
        setTimeLeft(intervalTime);
      }
    } else {
      finishTest();
    }
  };

  const processAnswer = (val: number) => {
    const topNum = grid[colIndex][rowIndex];
    const botNum = grid[colIndex][rowIndex + 1];
    const expected = (topNum + botNum) % 10;
    const correct = val === expected;
    
    const key = `${colIndex}-${rowIndex}`;
    setAnswers((prev) => ({
      ...prev,
      [key]: { val, correct, timestamp: Date.now() }
    }));

    advancePosition();
  };

  const advancePosition = () => {
    if (mode === 'kraepelin') {
      if (rowIndex > 0) {
        setRowIndex(rowIndex - 1);
      } else {
        // Wait for time up to switch column in Kraepelin, but user reached top.
        // Usually they just wait. We can just keep rowIndex at 0 and maybe ignore input.
      }
    } else {
      // Pauli
      if (rowIndex < ROWS - 2) {
        setRowIndex(rowIndex + 1);
      } else {
        if (colIndex < COLS - 1) {
          setColIndex(colIndex + 1);
          setRowIndex(0);
        } else {
          finishTest();
        }
      }
    }
  };

  if (status === 'setup') {
    return (
      <div className="setup-container">
        <h2>{mode === 'kraepelin' ? 'Kraepelin Test Setup' : 'Pauli Test Setup'}</h2>
        
        <div className="settings-form">
          <div className="setting-group">
            <label>Timer</label>
            <select value={intervalTime} onChange={e => setIntervalTime(Number(e.target.value))}>
              {mode === 'kraepelin' ? (
                <>
                  <option value={10}>10s per column</option>
                  <option value={15}>15s per column</option>
                  <option value={20}>20s per column</option>
                  <option value={30}>30s per column</option>
                </>
              ) : (
                <>
                  <option value={120}>2 Minutes Total</option>
                  <option value={300}>5 Minutes Total</option>
                  <option value={600}>10 Minutes Total</option>
                </>
              )}
            </select>
          </div>

          <div className="setting-group">
            <label>View Mode</label>
            <select value={viewMode} onChange={e => setViewMode(e.target.value as any)}>
              <option value="all">Show All Columns (Scroll)</option>
              <option value="single">Single Column Focus</option>
            </select>
          </div>

          <div className="setting-group-checkbox">
            <label>
              <input type="checkbox" checked={soundEnabled} onChange={e => setSoundEnabled(e.target.checked)} />
              Enable "Pindah" Beep Sound
            </label>
          </div>

          <div className="setting-group-checkbox">
            <label>
              <input type="checkbox" checked={hideErrors} onChange={e => setHideErrors(e.target.checked)} />
              Hide Error Red Highlights (Real Test Simulation)
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
          <button className="btn-secondary" onClick={() => router.push('/')}>← Back to Menu</button>
          <button className="btn-primary" onClick={() => setStatus('playing')}>Start Test</button>
        </div>
      </div>
    );
  }

  if (status === 'finished') {
    return (
      <div className="finished-container">
        <h2>Test Completed!</h2>
        <p>Great job. Your results have been saved.</p>
        <button className="btn-primary" onClick={() => router.push('/dashboard')}>View Dashboard</button>
      </div>
    );
  }

  return (
    <div className="test-board">
      <div className="test-header">
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={() => setShowExitConfirm(true)} 
            style={{ background: 'none', border: 'none', color: 'var(--error-color)', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
          >
             ✕ Quit
          </button>
          <button 
            onClick={() => setShowRestartConfirm(true)} 
            style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
          >
             ↻ Restart
          </button>
        </div>
        <div className="timer">
          {mode === 'kraepelin' 
            ? `Next Column in: ${timeLeft}s` 
            : `Time Left: ${Math.floor(timeLeft/60)}:${(timeLeft%60).toString().padStart(2,'0')}`}
        </div>
        <div className="progress">
          Column: {colIndex + 1} / {COLS}
        </div>
      </div>
      
      <div className={`grid-container ${viewMode === 'single' ? 'single-view' : ''}`}>
        {grid.map((col, cIdx) => (
          <div 
            key={cIdx} 
            className={`grid-col ${cIdx === colIndex ? 'active-col' : ''} ${cIdx < colIndex ? 'past-col' : ''}`}
          >
            {col.map((num, rIdx) => {
              const isLast = rIdx === ROWS - 1;
              const ansKey = `${cIdx}-${rIdx}`;
              const answer = answers[ansKey];
              const isActiveInput = cIdx === colIndex && rIdx === rowIndex;
              
              return (
                <div key={rIdx} className="cell-wrapper">
                  <div className="grid-num">{num}</div>
                  {!isLast && (
                    <div 
                      className={`answer-slot ${isActiveInput ? 'active-slot' : ''}`}
                      ref={isActiveInput ? activeCellRef : null}
                    >
                      {answer ? (
                        <span className={answer.correct || hideErrors ? 'ans-correct' : 'ans-wrong'}>
                          {answer.val}
                        </span>
                      ) : isActiveInput ? (
                        <span className="cursor-blink">_</span>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {showExitConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Quit Test?</h3>
            <p>Are you sure you want to exit? Your progress will be lost and not saved to the dashboard.</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button className="btn-secondary" onClick={() => setShowExitConfirm(false)}>Cancel</button>
              <button className="btn-primary" style={{ background: 'var(--error-color)' }} onClick={() => router.push('/')}>Yes, Quit</button>
            </div>
          </div>
        </div>
      )}

      {showRestartConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Restart Test?</h3>
            <p>Are you sure you want to restart? Your current progress will be lost.</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button className="btn-secondary" onClick={() => setShowRestartConfirm(false)}>Cancel</button>
              <button className="btn-primary" onClick={restartTest}>Yes, Restart</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
