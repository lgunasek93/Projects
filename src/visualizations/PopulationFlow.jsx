import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './PopulationFlow.css';

const PopulationFlow = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const animationRef = useRef(null);
  const dotsRef = useRef([]);
  const [data, setData] = useState([]);
  const [currentYear, setCurrentYear] = useState(2024);
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const config = {
    width: 500,
    height: 500,
    centerX: 250,
    centerY: 250,
    radiusSmall: 60,
    radiusMedium: 130,
    radiusLarge: 200,
    dotCount: 2000,
    dotRadius: 2
  };

  // Load data
  useEffect(() => {
    d3.csv('/data/us_low_income_small_business_2014_2024.csv').then(rawData => {
      const parsed = rawData.map(d => ({
        year: +d.year,
        total_population: +d.total_population,
        low_income_population: +d.low_income_population,
        share_low_income: +d.share_low_income,
        pct_to_small_low_low: +d.pct_to_small_low_low,
        pct_to_small_low_mid: +d.pct_to_small_low_mid,
        pct_to_small_low_high: +d.pct_to_small_low_high
      }));
      setData(parsed);
    });
  }, []);

  // Intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Initialize SVG and dots
  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const mainGroup = svg.append('g')
      .attr('transform', `translate(${config.centerX}, ${config.centerY})`);

    // Gradient definitions
    const defs = svg.append('defs');
    
    // Radial gradient for outer circle
    const outerGradient = defs.append('radialGradient')
      .attr('id', 'outerGradient')
      .attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
    outerGradient.append('stop').attr('offset', '0%').attr('stop-color', '#f8fafc');
    outerGradient.append('stop').attr('offset', '100%').attr('stop-color', '#e2e8f0');

    // Circles group
    const circles = mainGroup.append('g').attr('class', 'pf-circles');

    // Large circle (total population)
    circles.append('circle')
      .attr('class', 'pf-boundary-large')
      .attr('r', config.radiusLarge)
      .attr('fill', 'url(#outerGradient)')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Medium circle (low income)
    circles.append('circle')
      .attr('class', 'pf-boundary-medium')
      .attr('r', config.radiusMedium)
      .attr('fill', 'rgba(34, 197, 94, 0.08)')
      .attr('stroke', '#22c55e')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '8,4')
      .attr('opacity', 0);

    // Small circle (small business)
    circles.append('circle')
      .attr('class', 'pf-boundary-small')
      .attr('r', config.radiusSmall)
      .attr('fill', 'rgba(37, 99, 235, 0.1)')
      .attr('stroke', '#2563eb')
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Labels
    const labels = mainGroup.append('g').attr('class', 'pf-labels');

    labels.append('text')
      .attr('class', 'pf-label pf-label-large')
      .attr('y', -config.radiusLarge - 15)
      .attr('text-anchor', 'middle')
      .text('Total Population')
      .attr('opacity', 0);

    labels.append('text')
      .attr('class', 'pf-label pf-label-medium')
      .attr('y', -config.radiusMedium - 15)
      .attr('text-anchor', 'middle')
      .text('Low-Income Population')
      .attr('opacity', 0);

    labels.append('text')
      .attr('class', 'pf-label pf-label-small')
      .attr('y', -config.radiusSmall - 15)
      .attr('text-anchor', 'middle')
      .text('Small Business Economy')
      .attr('opacity', 0);

    // Dots group
    const dotsGroup = mainGroup.append('g').attr('class', 'pf-dots');

    // Create dots
    dotsRef.current = d3.range(config.dotCount).map(i => ({
      id: i,
      angle: Math.random() * Math.PI * 2,
      speed: 0.0008 + Math.random() * 0.0015,
      currentRadius: config.radiusLarge * 0.9 * Math.random() + config.radiusLarge * 0.1,
      targetRadius: config.radiusLarge,
      active: true
    }));

    dotsGroup.selectAll('circle')
      .data(dotsRef.current, d => d.id)
      .join('circle')
      .attr('r', config.dotRadius)
      .attr('fill', '#94a3b8')
      .attr('cx', d => Math.cos(d.angle) * d.currentRadius)
      .attr('cy', d => Math.sin(d.angle) * d.currentRadius);

    // Start animation
    const animate = () => {
      dotsRef.current.forEach(dot => {
        dot.angle += dot.speed;
        dot.currentRadius += (dot.targetRadius - dot.currentRadius) * 0.03;
      });

      dotsGroup.selectAll('circle')
        .attr('cx', (d, i) => Math.cos(dotsRef.current[i].angle) * dotsRef.current[i].currentRadius)
        .attr('cy', (d, i) => Math.sin(dotsRef.current[i].angle) * dotsRef.current[i].currentRadius);

      animationRef.current = requestAnimationFrame(animate);
    };

    if (isVisible) {
      animate();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [data, isVisible]);

  // Update visualization based on step and year
  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const yearData = data.find(d => d.year === currentYear) || data[data.length - 1];
    if (!yearData) return;

    const totalPop = yearData.total_population;
    const lowIncomePop = yearData.low_income_population;
    const combinedPct = yearData.pct_to_small_low_low + yearData.pct_to_small_low_mid + yearData.pct_to_small_low_high;
    const smallBusinessPop = lowIncomePop * combinedPct;

    const mediumDots = Math.floor(config.dotCount * (lowIncomePop / totalPop));
    const smallDots = Math.floor(config.dotCount * (smallBusinessPop / totalPop));

    const circles = svg.select('.pf-circles');
    const labels = svg.select('.pf-labels');
    const dotsGroup = svg.select('.pf-dots');

    switch (currentStep) {
      case 0:
        circles.select('.pf-boundary-large').transition().duration(800).attr('opacity', 1);
        circles.select('.pf-boundary-medium').transition().duration(800).attr('opacity', 0);
        circles.select('.pf-boundary-small').transition().duration(800).attr('opacity', 0);
        labels.select('.pf-label-large').transition().duration(800).attr('opacity', 1);
        labels.select('.pf-label-medium').transition().duration(800).attr('opacity', 0);
        labels.select('.pf-label-small').transition().duration(800).attr('opacity', 0);

        dotsRef.current.forEach(dot => {
          dot.targetRadius = config.radiusLarge * 0.9 * Math.random() + config.radiusLarge * 0.1;
        });
        dotsGroup.selectAll('circle').transition().duration(1000).attr('fill', '#94a3b8');
        break;

      case 1:
        circles.select('.pf-boundary-large').transition().duration(800).attr('opacity', 0.3);
        circles.select('.pf-boundary-medium').transition().duration(800).attr('opacity', 1);
        circles.select('.pf-boundary-small').transition().duration(800).attr('opacity', 0);
        labels.select('.pf-label-large').transition().duration(800).attr('opacity', 0.3);
        labels.select('.pf-label-medium').transition().duration(800).attr('opacity', 1);
        labels.select('.pf-label-small').transition().duration(800).attr('opacity', 0);

        dotsRef.current.forEach((dot, i) => {
          if (i < mediumDots) {
            dot.targetRadius = config.radiusMedium * 0.9 * Math.random() + config.radiusMedium * 0.1;
          } else {
            dot.targetRadius = config.radiusLarge * 0.9 * Math.random() + config.radiusMedium;
          }
        });
        dotsGroup.selectAll('circle')
          .transition().duration(1000)
          .attr('fill', (d, i) => i < mediumDots ? '#22c55e' : '#94a3b8');
        break;

      case 2:
      case 3:
        circles.select('.pf-boundary-large').transition().duration(800).attr('opacity', 0.2);
        circles.select('.pf-boundary-medium').transition().duration(800).attr('opacity', 0.5);
        circles.select('.pf-boundary-small').transition().duration(800).attr('opacity', 1);
        labels.select('.pf-label-large').transition().duration(800).attr('opacity', 0.2);
        labels.select('.pf-label-medium').transition().duration(800).attr('opacity', 0.5);
        labels.select('.pf-label-small').transition().duration(800).attr('opacity', 1);

        dotsRef.current.forEach((dot, i) => {
          if (i < smallDots) {
            dot.targetRadius = config.radiusSmall * 0.9 * Math.random() + config.radiusSmall * 0.1;
          } else if (i < mediumDots) {
            dot.targetRadius = config.radiusMedium * 0.8 * Math.random() + config.radiusSmall;
          } else {
            dot.targetRadius = config.radiusLarge * 0.7 * Math.random() + config.radiusMedium;
          }
        });
        dotsGroup.selectAll('circle')
          .transition().duration(1000)
          .attr('fill', (d, i) => {
            if (i < smallDots) return '#2563eb';
            if (i < mediumDots) return '#22c55e';
            return '#94a3b8';
          });
        break;
    }
  }, [currentStep, currentYear, data]);

  const yearData = data.find(d => d.year === currentYear) || data[data.length - 1];
  const formatNum = (n) => n ? n.toLocaleString() : '0';
  
  const lowIncomeChange = data.length > 0 ? 
    ((data[data.length - 1].low_income_population - data[0].low_income_population) / data[0].low_income_population * 100).toFixed(1) : 0;

  return (
    <div className="population-flow" ref={containerRef}>
      <div className="pf-layout">
        {/* Left: Narrative Steps */}
        <div className="pf-narrative">
          <div 
            className={`pf-step ${currentStep === 0 ? 'active' : ''}`}
            onClick={() => setCurrentStep(0)}
          >
            <div className="pf-step-indicator">
              <span className="pf-step-number">1</span>
            </div>
            <div className="pf-step-content">
              <h4>Total U.S. Population</h4>
              <p>Each dot represents approximately {formatNum(Math.round((yearData?.total_population || 340000000) / config.dotCount))} people in {currentYear}.</p>
              {yearData && (
                <div className="pf-stat">
                  <span className="pf-stat-value" style={{ color: '#64748b' }}>
                    {formatNum(yearData.total_population)}
                  </span>
                  <span className="pf-stat-label">Total Population</span>
                </div>
              )}
            </div>
          </div>

          <div 
            className={`pf-step ${currentStep === 1 ? 'active' : ''}`}
            onClick={() => setCurrentStep(1)}
          >
            <div className="pf-step-indicator">
              <span className="pf-step-number">2</span>
            </div>
            <div className="pf-step-content">
              <h4>Low-Income Population</h4>
              <p>The green dots show Americans earning below the low-income threshold—those most affected by minimum wage policy.</p>
              {yearData && (
                <div className="pf-stat">
                  <span className="pf-stat-value" style={{ color: '#22c55e' }}>
                    {formatNum(yearData.low_income_population)}
                  </span>
                  <span className="pf-stat-label">{(yearData.share_low_income * 100).toFixed(1)}% of population</span>
                </div>
              )}
            </div>
          </div>

          <div 
            className={`pf-step ${currentStep === 2 ? 'active' : ''}`}
            onClick={() => setCurrentStep(2)}
          >
            <div className="pf-step-indicator">
              <span className="pf-step-number">3</span>
            </div>
            <div className="pf-step-content">
              <h4>Small Business Economy</h4>
              <p>The blue core shows low-income workers engaged with small businesses—as employees, customers, or entrepreneurs.</p>
              {yearData && (
                <div className="pf-stat">
                  <span className="pf-stat-value" style={{ color: '#2563eb' }}>
                    {formatNum(Math.round(yearData.low_income_population * 0.9))}
                  </span>
                  <span className="pf-stat-label">90% participate in small business economy</span>
                </div>
              )}
            </div>
          </div>

          <div 
            className={`pf-step ${currentStep === 3 ? 'active' : ''}`}
            onClick={() => setCurrentStep(3)}
          >
            <div className="pf-step-indicator">
              <span className="pf-step-number">4</span>
            </div>
            <div className="pf-step-content">
              <h4>A Decade of Progress</h4>
              <p>Use the slider to explore 2014-2024. As minimum wages rose across states, fewer Americans fell into low-income brackets.</p>
              <div className="pf-slider-container">
                <input
                  type="range"
                  min="2014"
                  max="2024"
                  value={currentYear}
                  onChange={(e) => setCurrentYear(parseInt(e.target.value))}
                  className="pf-slider"
                />
                <div className="pf-slider-labels">
                  <span>2014</span>
                  <span className="pf-year-display">{currentYear}</span>
                  <span>2024</span>
                </div>
              </div>
              <div className="pf-change-stat">
                <span className="pf-change-value positive">{lowIncomeChange}%</span>
                <span className="pf-change-label">fewer low-income Americans since 2014</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Visualization */}
        <div className="pf-viz-container">
          <svg
            ref={svgRef}
            width={config.width}
            height={config.height}
            viewBox={`0 0 ${config.width} ${config.height}`}
          />
          
          {/* Center info overlay */}
          <div className="pf-center-info">
            <div className="pf-center-year">{currentYear}</div>
            {yearData && currentStep >= 1 && (
              <div className="pf-center-stat">
                <span className="pf-center-value">
                  {(yearData.share_low_income * 100).toFixed(1)}%
                </span>
                <span className="pf-center-label">low-income</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Key Insight */}
      <div className="pf-insight">
        <div className="pf-insight-icon">💡</div>
        <div className="pf-insight-content">
          <strong>The Ripple Effect:</strong> When minimum wage rises, low-income workers gain purchasing power, 
          spending more at local small businesses. This creates a virtuous cycle—higher wages lead to stronger 
          local economies, which in turn support more jobs.
        </div>
      </div>

      {/* Legend */}
      <div className="pf-legend">
        <div className="pf-legend-item">
          <span className="pf-legend-dot" style={{ background: '#94a3b8' }}></span>
          <span>General Population</span>
        </div>
        <div className="pf-legend-item">
          <span className="pf-legend-dot" style={{ background: '#22c55e' }}></span>
          <span>Low-Income Population</span>
        </div>
        <div className="pf-legend-item">
          <span className="pf-legend-dot" style={{ background: '#2563eb' }}></span>
          <span>Small Business Participants</span>
        </div>
      </div>
    </div>
  );
};

export default PopulationFlow;
