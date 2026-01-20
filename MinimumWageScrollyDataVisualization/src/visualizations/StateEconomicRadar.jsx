import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './StateEconomicRadar.css';

const StateEconomicRadar = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [data, setData] = useState([]);
  const [currentState, setCurrentState] = useState('Arizona');
  const [isVisible, setIsVisible] = useState(false);
  const [hoveredAxis, setHoveredAxis] = useState(null);

  const config = {
    width: 400,
    height: 400,
    levels: 5,
    radius: 150,
    labelFactor: 1.35
  };

  const axes = [
    { key: 'MinWageIncreasePercent', label: 'Min Wage', fullLabel: 'Minimum Wage Increase', max: 25, color: '#22c55e', icon: '💰' },
    { key: 'HealthcareIncreasePercent', label: 'Healthcare', fullLabel: 'Healthcare Cost Increase', max: 15, color: '#ef4444', icon: '🏥' },
    { key: 'PovertyIncreasePercent', label: 'Poverty', fullLabel: 'Poverty Rate Increase', max: 25, color: '#f59e0b', icon: '📉' },
    { key: 'HousingIncreasePercent', label: 'Housing', fullLabel: 'Housing Cost Increase', max: 15, color: '#8b5cf6', icon: '🏠' }
  ];

  // Load data
  useEffect(() => {
    d3.csv('/data/radar_2020_change_full.csv').then(rawData => {
      const parsed = rawData
        .filter(d => d.State && d.State !== 'United States')
        .map(d => ({
          State: d.State,
          MinWageIncreasePercent: +d.MinWageIncreasePercent || 0,
          HealthcareIncreasePercent: +d.HealthcareIncreasePercent || 0,
          PovertyIncreasePercent: +d.PovertyIncreasePercent || 0,
          HousingIncreasePercent: +d.HousingIncreasePercent || 0,
          MW_2019: +d.MW_2019 || 0,
          MW_2020: +d.MW_2020 || 0,
          PovertyRate_2020: +d.PovertyRate_2020 || 0
        }));
      setData(parsed);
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

  // Draw radar chart
  useEffect(() => {
    if (!svgRef.current || data.length === 0 || !isVisible) return;

    const stateData = data.find(d => d.State === currentState);
    if (!stateData) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const centerX = config.width / 2;
    const centerY = config.height / 2;

    const g = svg.append('g')
      .attr('transform', `translate(${centerX}, ${centerY})`);

    // Draw grid circles
    const gridGroup = g.append('g').attr('class', 'ser-grid');
    
    for (let i = 1; i <= config.levels; i++) {
      const radius = (config.radius / config.levels) * i;
      gridGroup.append('circle')
        .attr('r', radius)
        .attr('fill', 'none')
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', i === config.levels ? 2 : 1)
        .attr('stroke-dasharray', i === config.levels ? 'none' : '4,4');
    }

    // Draw axes
    const angleSlice = (Math.PI * 2) / axes.length;
    
    axes.forEach((axis, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x = config.radius * Math.cos(angle);
      const y = config.radius * Math.sin(angle);

      // Axis line
      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', x)
        .attr('y2', y)
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 1.5);

      // Label background
      const labelX = x * config.labelFactor;
      const labelY = y * config.labelFactor;

      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('class', 'ser-axis-label')
        .attr('fill', axis.color)
        .text(axis.label);
    });

    // Calculate radar coordinates
    const getCoordinates = () => {
      return axes.map((axis, i) => {
        const value = Math.max(0, stateData[axis.key]);
        const normalized = (value / axis.max) * 100;
        const angle = angleSlice * i - Math.PI / 2;
        const radius = (Math.min(normalized, 100) / 100) * config.radius;

        return {
          x: radius * Math.cos(angle),
          y: radius * Math.sin(angle),
          value: stateData[axis.key],
          normalized,
          axis: axis.label,
          fullLabel: axis.fullLabel,
          color: axis.color
        };
      });
    };

    const coordinates = getCoordinates();

    // Draw radar area with gradient
    const radarGradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'radarGradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '100%');
    
    radarGradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#3b82f6')
      .attr('stop-opacity', 0.6);
    
    radarGradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#8b5cf6')
      .attr('stop-opacity', 0.4);

    // Create path
    let pathData = 'M';
    coordinates.forEach((coord, i) => {
      pathData += i === 0 ? `${coord.x},${coord.y}` : ` L${coord.x},${coord.y}`;
    });
    pathData += ' Z';

    g.append('path')
      .attr('d', pathData)
      .attr('fill', 'url(#radarGradient)')
      .attr('stroke', '#3b82f6')
      .attr('stroke-width', 2.5)
      .attr('opacity', 0)
      .transition()
      .duration(800)
      .attr('opacity', 1);

    // Draw points
    coordinates.forEach((coord, i) => {
      g.append('circle')
        .attr('cx', coord.x)
        .attr('cy', coord.y)
        .attr('r', 0)
        .attr('fill', coord.color)
        .attr('stroke', 'white')
        .attr('stroke-width', 2)
        .attr('cursor', 'pointer')
        .on('mouseenter', () => setHoveredAxis({ ...coord, index: i }))
        .on('mouseleave', () => setHoveredAxis(null))
        .transition()
        .delay(i * 100)
        .duration(400)
        .attr('r', 8);
    });

  }, [data, currentState, isVisible]);

  const stateData = data.find(d => d.State === currentState);

  // Categorize states
  const getStateCategory = () => {
    if (!stateData) return { label: 'Loading...', color: '#64748b' };
    
    const mwIncrease = stateData.MinWageIncreasePercent;
    const povertyIncrease = stateData.PovertyIncreasePercent;
    
    if (mwIncrease > 5 && povertyIncrease < 8) {
      return { label: 'Wage Growth, Stable Poverty', color: '#22c55e' };
    } else if (mwIncrease === 0 && povertyIncrease > 10) {
      return { label: 'No Wage Change, Rising Poverty', color: '#ef4444' };
    } else if (mwIncrease > 0 && povertyIncrease > 10) {
      return { label: 'Mixed Results', color: '#f59e0b' };
    } else {
      return { label: 'Moderate Changes', color: '#3b82f6' };
    }
  };

  const category = getStateCategory();

  return (
    <div className="state-economic-radar" ref={containerRef}>
      {/* Header */}
      <div className="ser-header">
        <h3>Economic Factor Comparison</h3>
        <p className="ser-subtitle">2019 → 2020 Year-over-Year Changes</p>
      </div>

      {/* State Selector */}
      <div className="ser-selector">
        <label htmlFor="state-select">Select State:</label>
        <select
          id="state-select"
          value={currentState}
          onChange={(e) => setCurrentState(e.target.value)}
          className="ser-dropdown"
        >
          {data.map(d => (
            <option key={d.State} value={d.State}>{d.State}</option>
          ))}
        </select>
      </div>

      {/* Main Content */}
      <div className="ser-main">
        {/* Left: Radar Chart */}
        <div className="ser-chart-container">
          <svg
            ref={svgRef}
            width={config.width}
            height={config.height}
            viewBox={`0 0 ${config.width} ${config.height}`}
          />
          
          {/* Center state name */}
          <div className="ser-center-label">
            <span className="ser-state-name">{currentState}</span>
            <span className="ser-category" style={{ color: category.color }}>
              {category.label}
            </span>
          </div>

          {/* Tooltip */}
          {hoveredAxis && (
            <div className="ser-tooltip" style={{ borderColor: hoveredAxis.color }}>
              <span className="ser-tooltip-label">{hoveredAxis.fullLabel}</span>
              <span className="ser-tooltip-value" style={{ color: hoveredAxis.color }}>
                {hoveredAxis.value >= 0 ? '+' : ''}{hoveredAxis.value.toFixed(1)}%
              </span>
            </div>
          )}
        </div>

        {/* Right: Stats Cards */}
        <div className="ser-stats">
          {axes.map((axis, i) => {
            const value = stateData ? stateData[axis.key] : 0;
            return (
              <div 
                key={axis.key} 
                className={`ser-stat-card ${hoveredAxis?.index === i ? 'highlighted' : ''}`}
                style={{ borderLeftColor: axis.color }}
                onMouseEnter={() => setHoveredAxis({ ...axis, value, index: i })}
                onMouseLeave={() => setHoveredAxis(null)}
              >
                <div className="ser-stat-icon">{axis.icon}</div>
                <div className="ser-stat-content">
                  <span className="ser-stat-label">{axis.fullLabel}</span>
                  <span className="ser-stat-value" style={{ color: axis.color }}>
                    {value >= 0 ? '+' : ''}{value.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Insight Box */}
      <div className="ser-insight">
        <div className="ser-insight-icon">💡</div>
        <div className="ser-insight-content">
          <strong>Key Insight:</strong> Poverty rates are influenced by multiple economic factors beyond minimum wage alone. 
          States that raised wages saw varying poverty outcomes depending on healthcare costs, housing affordability, 
          and broader economic conditions. Compare states like <strong>New Mexico</strong> (+20% wage increase) 
          with <strong>Wisconsin</strong> (0% increase, +21% poverty) to see the complex relationships.
        </div>
      </div>

      {/* Legend */}
      <div className="ser-legend">
        <span className="ser-legend-title">Factors Measured:</span>
        {axes.map(axis => (
          <div key={axis.key} className="ser-legend-item">
            <span className="ser-legend-dot" style={{ background: axis.color }}></span>
            <span>{axis.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StateEconomicRadar;
