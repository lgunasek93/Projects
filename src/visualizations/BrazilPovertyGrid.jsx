import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './BrazilPovertyGrid.css';

const BrazilPovertyGrid = () => {
  const containerRef = useRef(null);
  const [data, setData] = useState([]);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const playIntervalRef = useRef(null);

  const TOTAL_PEOPLE = 100;

  const insights = {
    0: "This is the starting point in 1995, before Brazil's aggressive minimum wage policy began. All 100 figures represent the baseline poverty level.",
    5: "The first minimum wage increases show early impact. 5 out of every 100 people in poverty have been lifted out.",
    8: "Continued wage increases show cumulative benefits. 8% of the population previously in poverty now has improved conditions.",
    12: "Significant progress achieved. More than 1 in 10 people have been lifted out of poverty through sustained policy.",
    15: "Strong sustained impact. 15 people out of every 100 originally in poverty now have better economic standing.",
    18: "Approaching peak impact. Nearly 1 in 5 people have benefited from cumulative minimum wage increases.",
    20: "Maximum observed impact achieved. 20% of the population originally in poverty has been lifted out through Brazil's minimum wage policy."
  };

  // Load data
  useEffect(() => {
    d3.csv('/data/merged_poverty_reduction.csv').then(rawData => {
      const parsed = rawData.map(d => ({
        step: +d.step,
        event: d.event,
        timePeriod: d.timePeriod,
        year: +d.year,
        povertyReduction: +d.povertyReduction
      })).sort((a, b) => a.step - b.step);
      setData(parsed);
    });
  }, []);

  // Intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
        if (!entry.isIntersecting && isPlaying) {
          stopAnimation();
        }
      },
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [isPlaying]);

  // Animation control
  useEffect(() => {
    if (isPlaying) {
      playIntervalRef.current = setInterval(() => {
        setCurrentProgress(prev => {
          if (prev >= 100) {
            stopAnimation();
            return 100;
          }
          return prev + 1;
        });
      }, 80);
    }

    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, [isPlaying]);

  const stopAnimation = () => {
    setIsPlaying(false);
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current);
      playIntervalRef.current = null;
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopAnimation();
    } else {
      if (currentProgress >= 100) {
        setCurrentProgress(0);
      }
      setIsPlaying(true);
    }
  };

  // Calculate current state based on progress
  const getCurrentState = () => {
    if (data.length === 0) return { year: 1995, reduction: 0, event: 'Baseline', timePeriod: '1995' };

    const progress = Math.max(0, Math.min(1, currentProgress / 100));
    const n = data.length;
    const scaled = progress * (n - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(i0 + 1, n - 1);
    const t = scaled - i0;

    const reduction0 = data[i0].povertyReduction;
    const reduction1 = data[i1].povertyReduction;
    const currentReduction = Math.round(reduction0 + t * (reduction1 - reduction0));

    const year0 = data[i0].year;
    const year1 = data[i1].year;
    const currentYear = Math.round(year0 + t * (year1 - year0));

    const nearestData = t < 0.5 ? data[i0] : data[i1];

    return {
      year: currentYear,
      reduction: currentReduction,
      event: nearestData.event,
      timePeriod: nearestData.timePeriod
    };
  };

  const currentState = getCurrentState();

  // Get closest insight
  const getInsight = (reduction) => {
    const levels = [0, 5, 8, 12, 15, 18, 20];
    let closest = 0;
    for (const level of levels) {
      if (reduction >= level) closest = level;
    }
    return insights[closest];
  };

  // Generate person icons
  const renderPeopleGrid = () => {
    const icons = [];
    for (let i = 0; i < TOTAL_PEOPLE; i++) {
      const isLifted = i < currentState.reduction;
      icons.push(
        <div 
          key={i} 
          className={`bpg-person ${isLifted ? 'lifted' : 'in-poverty'}`}
          style={{ animationDelay: `${i * 10}ms` }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        </div>
      );
    }
    return icons;
  };

  return (
    <div className="brazil-poverty-grid" ref={containerRef}>
      {/* Header */}
      <div className="bpg-header">
        <div className="bpg-flag-accent">
          <span className="bpg-flag-green"></span>
          <span className="bpg-flag-yellow"></span>
          <span className="bpg-flag-blue"></span>
        </div>
        <h3>Brazil's Minimum Wage Impact on Poverty</h3>
        <p className="bpg-subtitle">1995–2005: A Decade of Progress</p>
      </div>

      {/* Main visualization area */}
      <div className="bpg-main">
        {/* Left: Stats and Controls */}
        <div className="bpg-sidebar">
          {/* Year display */}
          <div className="bpg-year-display">
            <span className="bpg-year-label">Year</span>
            <span className="bpg-year-value">{currentState.year}</span>
          </div>

          {/* Stats */}
          <div className="bpg-stats">
            <div className="bpg-stat poverty">
              <div className="bpg-stat-icon">
                <svg viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              <div className="bpg-stat-content">
                <span className="bpg-stat-value">{TOTAL_PEOPLE - currentState.reduction}</span>
                <span className="bpg-stat-label">Still in Poverty</span>
              </div>
            </div>
            
            <div className="bpg-stat lifted">
              <div className="bpg-stat-icon">
                <svg viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              <div className="bpg-stat-content">
                <span className="bpg-stat-value">{currentState.reduction}</span>
                <span className="bpg-stat-label">Lifted Out</span>
              </div>
            </div>
          </div>

          {/* Event info */}
          <div className="bpg-event-info">
            <span className="bpg-event-period">{currentState.timePeriod}</span>
            <span className="bpg-event-name">{currentState.event}</span>
          </div>

          {/* Controls */}
          <div className="bpg-controls">
            <button 
              className={`bpg-play-btn ${isPlaying ? 'playing' : ''}`}
              onClick={togglePlay}
            >
              {isPlaying ? (
                <>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16"/>
                    <rect x="14" y="4" width="4" height="16"/>
                  </svg>
                  Pause
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                  Play
                </>
              )}
            </button>
            
            <div className="bpg-slider-container">
              <input
                type="range"
                min="0"
                max="100"
                value={currentProgress}
                onChange={(e) => {
                  if (!isPlaying) {
                    setCurrentProgress(parseInt(e.target.value));
                  }
                }}
                className="bpg-slider"
              />
              <div className="bpg-slider-labels">
                <span>1995</span>
                <span>2005</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: People Grid */}
        <div className="bpg-grid-container">
          <div className="bpg-grid">
            {renderPeopleGrid()}
          </div>
          
          {/* Legend */}
          <div className="bpg-legend">
            <div className="bpg-legend-item">
              <div className="bpg-legend-icon poverty">
                <svg viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              <span>In Poverty</span>
            </div>
            <div className="bpg-legend-item">
              <div className="bpg-legend-icon lifted">
                <svg viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              <span>Lifted Out of Poverty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Insight Box */}
      <div className="bpg-insight">
        <div className="bpg-insight-icon">💡</div>
        <div className="bpg-insight-content">
          <strong>Key Insight:</strong> {getInsight(currentState.reduction)}
        </div>
      </div>

      {/* Bottom summary */}
      <div className="bpg-summary">
        <div className="bpg-summary-stat">
          <span className="bpg-summary-value">20%</span>
          <span className="bpg-summary-label">Poverty Reduction</span>
        </div>
        <div className="bpg-summary-divider"></div>
        <div className="bpg-summary-stat">
          <span className="bpg-summary-value">10</span>
          <span className="bpg-summary-label">Years of Policy</span>
        </div>
        <div className="bpg-summary-divider"></div>
        <div className="bpg-summary-stat">
          <span className="bpg-summary-value">40M+</span>
          <span className="bpg-summary-label">People Lifted</span>
        </div>
      </div>
    </div>
  );
};

export default BrazilPovertyGrid;
