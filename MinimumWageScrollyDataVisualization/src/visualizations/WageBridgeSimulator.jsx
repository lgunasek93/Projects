import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './WageBridgeSimulator.css';

const WageBridgeSimulator = () => {
  const containerRef = useRef(null);
  const [data, setData] = useState({});
  const [currentYear, setCurrentYear] = useState(2025);
  const [offsetSteps, setOffsetSteps] = useState(0);
  const [snapped, setSnapped] = useState(false);
  const [safeWage, setSafeWage] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  const STEP = 0.25;
  const AVAILABLE_YEARS = [2021, 2022, 2023, 2024, 2025];
  const SNAP_THRESHOLD_UNEMP = 9;
  const SNAP_THRESHOLD_REAL = 9;

  // Visual config
  const config = {
    width: 320,
    height: 350,
    ceilingY: 40,
    threadX: 160,
    minThreadLength: 80,
    maxThreadLength: 220,
    maxThreadThickness: 10,
    minThreadThickness: 2
  };

  // Load data
  useEffect(() => {
    d3.csv('/data/merged_min_wage_bridge.csv').then(rawData => {
      const yearData = {};
      rawData.forEach(d => {
        const year = +d.DATE;
        if (AVAILABLE_YEARS.includes(year)) {
          yearData[year] = {
            year,
            min_wage_nominal: +d.min_wage_nominal,
            min_wage_real: +d.min_wage_real,
            unemployment_rate: +d.unemployment_rate,
            CPI: +d.CPI
          };
        }
      });
      setData(yearData);
    });
  }, []);

  // Intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Get base row for current year
  const baseRow = data[currentYear];

  // Compute state based on offset
  const computeState = (offset) => {
    if (!baseRow) return null;
    
    const nominal = baseRow.min_wage_nominal + offset * STEP;
    const unemployment = baseRow.unemployment_rate + offset * 0.4;
    const realWage = baseRow.min_wage_real + offset * 0.35;
    
    return { nominal, unemployment, realWage };
  };

  // Check if should snap
  const checkSnap = (state) => {
    if (!state) return false;
    return state.unemployment >= SNAP_THRESHOLD_UNEMP || state.realWage >= SNAP_THRESHOLD_REAL;
  };

  // Current state
  const currentState = computeState(offsetSteps);
  const nextState = computeState(offsetSteps + 1);
  const willSnapNext = nextState ? checkSnap(nextState) : false;

  // Handle snap
  useEffect(() => {
    if (currentState && checkSnap(currentState) && !snapped) {
      setSnapped(true);
      const safeState = computeState(Math.max(offsetSteps - 1, 0));
      if (safeState) {
        setSafeWage(safeState.nominal);
      }
    }
  }, [currentState, snapped, offsetSteps]);

  // Calculate visual values
  const getThreadLength = () => {
    const maxSteps = 12;
    const clampedSteps = Math.min(offsetSteps, maxSteps);
    return config.minThreadLength + (clampedSteps / maxSteps) * (config.maxThreadLength - config.minThreadLength);
  };

  const getThreadThickness = () => {
    if (!baseRow || !currentState) return config.maxThreadThickness;
    
    const stress = currentState.unemployment + currentState.realWage;
    const minStress = baseRow.unemployment_rate + baseRow.min_wage_real;
    const maxStress = SNAP_THRESHOLD_UNEMP + SNAP_THRESHOLD_REAL;
    
    const t = Math.min((stress - minStress) / (maxStress - minStress), 1);
    return config.maxThreadThickness - t * (config.maxThreadThickness - config.minThreadThickness);
  };

  const getLoadRadius = () => 20 + offsetSteps * 2.5;

  // Handlers
  const handleIncrease = () => {
    if (!snapped) {
      setOffsetSteps(prev => prev + 1);
    }
  };

  const handleDecrease = () => {
    const newOffset = Math.max(offsetSteps - 1, 0);
    setOffsetSteps(newOffset);
    if (newOffset === 0) {
      setSnapped(false);
      setSafeWage(null);
    }
  };

  const handleReset = () => {
    setOffsetSteps(0);
    setSnapped(false);
    setSafeWage(null);
  };

  const handleYearChange = (e) => {
    setCurrentYear(parseInt(e.target.value));
    handleReset();
  };

  // Calculate safe margin
  const getSafeMargin = () => {
    if (!baseRow) return 0;
    // Find how many steps until snap
    let testOffset = 0;
    while (testOffset < 20) {
      const state = computeState(testOffset);
      if (checkSnap(state)) break;
      testOffset++;
    }
    return (testOffset - 1) * STEP;
  };

  const safeMargin = getSafeMargin();
  const maxSafeWage = baseRow ? baseRow.min_wage_nominal + safeMargin : 0;

  const threadLength = getThreadLength();
  const threadThickness = getThreadThickness();
  const loadRadius = getLoadRadius();
  const loadY = snapped ? 300 : config.ceilingY + threadLength + loadRadius;

  return (
    <div className="wage-bridge-simulator" ref={containerRef}>
      {/* Header */}
      <div className="wbs-header">
        <h3>Minimum Wage Capacity Simulator</h3>
        <p className="wbs-subtitle">How much room does the economy have?</p>
      </div>

      {/* Year Selector */}
      <div className="wbs-year-selector">
        <label>Base Year:</label>
        <div className="wbs-year-buttons">
          {AVAILABLE_YEARS.map(year => (
            <button
              key={year}
              className={`wbs-year-btn ${currentYear === year ? 'active' : ''}`}
              onClick={() => { setCurrentYear(year); handleReset(); }}
            >
              {year}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="wbs-main">
        {/* Left: Visualization */}
        <div className="wbs-viz-container">
          <svg width={config.width} height={config.height} className="wbs-svg">
            {/* Ceiling beam */}
            <rect x="40" y={config.ceilingY - 8} width="240" height="16" rx="4" fill="#475569" />
            <rect x="40" y={config.ceilingY - 4} width="240" height="8" rx="2" fill="#64748b" />
            
            {/* Thread */}
            {!snapped && (
              <line
                x1={config.threadX}
                y1={config.ceilingY + 8}
                x2={config.threadX}
                y2={config.ceilingY + threadLength}
                stroke={willSnapNext ? '#ef4444' : '#1e40af'}
                strokeWidth={threadThickness}
                strokeLinecap="round"
                className="wbs-thread"
              />
            )}
            
            {/* Load (weight) */}
            <g className={`wbs-load ${snapped ? 'snapped' : ''}`}>
              <circle
                cx={config.threadX}
                cy={loadY}
                r={loadRadius}
                fill="url(#loadGradient)"
                stroke="#991b1b"
                strokeWidth="2"
              />
              <text
                x={config.threadX}
                y={loadY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="white"
                fontSize="12"
                fontWeight="700"
              >
                ${currentState?.nominal.toFixed(2) || '0.00'}
              </text>
            </g>

            {/* Ground line */}
            <line x1="40" y1="320" x2="280" y2="320" stroke="#94a3b8" strokeWidth="3" strokeDasharray="8,4" />
            
            {/* Gradient definition */}
            <defs>
              <linearGradient id="loadGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
            </defs>
          </svg>

          {/* Snap callout */}
          {snapped && (
            <div className="wbs-snap-callout">
              <div className="wbs-snap-icon">⚠️</div>
              <div className="wbs-snap-content">
                <strong>Thread Snapped!</strong>
                <p>Maximum sustainable wage: <span className="wbs-safe-wage">${safeWage?.toFixed(2)}</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls & Stats */}
        <div className="wbs-controls-panel">
          {/* Stats */}
          <div className="wbs-stats">
            <div className="wbs-stat">
              <span className="wbs-stat-label">Current Federal MW</span>
              <span className="wbs-stat-value">${baseRow?.min_wage_nominal.toFixed(2) || '0.00'}</span>
            </div>
            <div className="wbs-stat">
              <span className="wbs-stat-label">Simulated Wage</span>
              <span className="wbs-stat-value highlight">${currentState?.nominal.toFixed(2) || '0.00'}</span>
            </div>
            <div className="wbs-stat">
              <span className="wbs-stat-label">Safe Increase Margin</span>
              <span className="wbs-stat-value safe">+${safeMargin.toFixed(2)}</span>
            </div>
            <div className="wbs-stat">
              <span className="wbs-stat-label">Max Sustainable Wage</span>
              <span className="wbs-stat-value">${maxSafeWage.toFixed(2)}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="wbs-wage-controls">
            <label>Adjust Minimum Wage:</label>
            <div className="wbs-button-group">
              <button 
                className="wbs-ctrl-btn decrease" 
                onClick={handleDecrease}
                disabled={offsetSteps === 0}
              >
                −$0.25
              </button>
              <span className="wbs-offset-display">
                {offsetSteps > 0 ? `+$${(offsetSteps * STEP).toFixed(2)}` : '$0.00'}
              </span>
              <button 
                className="wbs-ctrl-btn increase" 
                onClick={handleIncrease}
                disabled={snapped}
              >
                +$0.25
              </button>
            </div>
            <button className="wbs-reset-btn" onClick={handleReset}>
              Reset Simulation
            </button>
          </div>

          {/* Warning indicator */}
          {willSnapNext && !snapped && (
            <div className="wbs-warning">
              ⚠️ Warning: Next increase may exceed capacity!
            </div>
          )}
        </div>
      </div>

      {/* Insight Box */}
      <div className="wbs-insight">
        <div className="wbs-insight-icon">💡</div>
        <div className="wbs-insight-content">
          <strong>Key Insight:</strong> Based on {currentYear} economic data, the federal minimum wage of $7.25 
          could be raised by approximately <strong>${safeMargin.toFixed(2)}</strong> (to ${maxSafeWage.toFixed(2)}) 
          while remaining within the economy's estimated capacity. The thread represents economic stress—as wages 
          rise, it stretches thinner until reaching the breaking point.
        </div>
      </div>

      {/* Legend */}
      <div className="wbs-legend">
        <div className="wbs-legend-item">
          <div className="wbs-legend-thread thick"></div>
          <span>Healthy capacity</span>
        </div>
        <div className="wbs-legend-item">
          <div className="wbs-legend-thread thin"></div>
          <span>Strained capacity</span>
        </div>
        <div className="wbs-legend-item">
          <div className="wbs-legend-thread danger"></div>
          <span>Near breaking point</span>
        </div>
      </div>
    </div>
  );
};

export default WageBridgeSimulator;
