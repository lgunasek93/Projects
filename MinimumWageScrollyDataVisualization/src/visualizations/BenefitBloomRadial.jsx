import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

/**
 * BenefitBloomRadial - Interactive radial petal chart showing benefit program eligibility
 * Converted from HTML to React with D3 v7
 * 
 * Shows how minimum wage increases affect FPL and thus benefit eligibility thresholds
 */

// Program data with FPL percentage thresholds
const programs = [
  { name: "Head Start", percent: 1.00, category: "Education", color: "#64748b" },
  { name: "SNAP", percent: 1.30, category: "Food", color: "#eab308" },
  { name: "Free Lunch", percent: 1.30, category: "Food", color: "#f59e0b" },
  { name: "Lifeline", percent: 1.35, category: "Utility", color: "#06b6d4" },
  { name: "Medicaid", percent: 1.38, category: "Health", color: "#ef4444" },
  { name: "LIHEAP", percent: 1.50, category: "Utility", color: "#3b82f6" },
  { name: "Reduced Lunch", percent: 1.85, category: "Food", color: "#84cc16" },
  { name: "WIC", percent: 1.85, category: "Food", color: "#22c55e" },
  { name: "CHIP", percent: 2.50, category: "Health", color: "#a855f7" }
].sort((a, b) => a.percent - b.percent);

const CONSTANTS = {
  BASE_FPL_2025: 15650,
  BASE_MIN_WAGE: 7.25,
  ADD_PER_PERSON: 5500
};

const BenefitBloomRadial = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  // State for controls
  const [minWage, setMinWage] = useState(15.00);
  const [elasticity, setElasticity] = useState(0.11);
  const [hhSize, setHhSize] = useState(1);

  // Calculate FPL based on wage and elasticity
  const calculateFPL = useCallback(() => {
    const percentWageIncrease = Math.max(0, (minWage - CONSTANTS.BASE_MIN_WAGE) / CONSTANTS.BASE_MIN_WAGE);
    const percentFPLIncrease = percentWageIncrease * elasticity;
    const baseFPL = CONSTANTS.BASE_FPL_2025 * (1 + percentFPLIncrease);
    return baseFPL + ((hhSize - 1) * CONSTANTS.ADD_PER_PERSON);
  }, [minWage, elasticity, hhSize]);

  const getMinWageAnnual = useCallback(() => {
    return minWage * 40 * 52;
  }, [minWage]);

  // Handle resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const { width, height } = container.getBoundingClientRect();
      // Allow much larger chart - use container size up to 700px
      setDimensions({ width: Math.min(width, 700), height: Math.min(height, 700) });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Draw radial chart
  useEffect(() => {
    if (!svgRef.current || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    const width = dimensions.width;
    const height = dimensions.height;
    const radius = Math.min(width, height) / 2 - 40;

    // Clear previous
    svg.selectAll("*").remove();

    svg
      .attr("width", width)
      .attr("height", height);

    const g = svg.append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);

    const currentFPL = calculateFPL();
    const minWageIncome = getMinWageAnnual();

    // Prepare data with calculated limits
    const data = programs.map(p => ({
      ...p,
      limit: currentFPL * p.percent
    }));

    // Scales
    const angleScale = d3.scaleBand()
      .range([0, 2 * Math.PI])
      .align(0)
      .domain(programs.map(d => d.name));

    const radiusScale = d3.scaleLinear()
      .range([0, radius])
      .domain([0, 100000]);

    const innerRadius = 45;

    // Arc generator
    const arc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(d => radiusScale(d.limit))
      .startAngle(d => angleScale(d.name))
      .endAngle(d => angleScale(d.name) + angleScale.bandwidth())
      .padAngle(0.05)
      .padRadius(innerRadius);

    // Draw petals
    const petals = g.selectAll("path.petal")
      .data(data, d => d.name);

    petals.enter()
      .append("path")
      .attr("class", "petal")
      .attr("fill", d => d.color)
      .attr("d", d => {
        const startArc = d3.arc()
          .innerRadius(innerRadius)
          .outerRadius(innerRadius)
          .startAngle(angleScale(d.name))
          .endAngle(angleScale(d.name) + angleScale.bandwidth())
          .padAngle(0.05)
          .padRadius(innerRadius);
        return startArc(d);
      })
      .style("opacity", 0.85)
      .style("cursor", "pointer")
      .on("mouseover", function(event, d) {
        d3.select(this)
          .style("opacity", 1)
          .style("filter", "brightness(1.15)");
        
        // Show tooltip
        const tooltip = d3.select(tooltipRef.current);
        tooltip
          .style("opacity", 1)
          .html(`
            <div class="tooltip-title">${d.name}</div>
            <div class="tooltip-row">Eligibility: <strong>${(d.percent * 100).toFixed(0)}% FPL</strong></div>
            <div class="tooltip-row">Income Cap: <span class="tooltip-highlight">$${Math.floor(d.limit).toLocaleString()}</span></div>
            <div class="tooltip-small">Earn less than this to qualify</div>
          `);
      })
      .on("mousemove", function(event) {
        const tooltip = d3.select(tooltipRef.current);
        const [x, y] = d3.pointer(event, containerRef.current);
        tooltip
          .style("left", (x + 15) + "px")
          .style("top", (y + 15) + "px");
      })
      .on("mouseout", function() {
        d3.select(this)
          .style("opacity", 0.85)
          .style("filter", "none");
        d3.select(tooltipRef.current).style("opacity", 0);
      })
      .transition()
      .duration(800)
      .delay((d, i) => i * 80)
      .attrTween("d", function(d) {
        const interpolate = d3.interpolate(innerRadius, radiusScale(d.limit));
        return t => {
          const currentArc = d3.arc()
            .innerRadius(innerRadius)
            .outerRadius(interpolate(t))
            .startAngle(angleScale(d.name))
            .endAngle(angleScale(d.name) + angleScale.bandwidth())
            .padAngle(0.05)
            .padRadius(innerRadius);
          return currentArc(d);
        };
      });

    // Update existing petals
    petals.transition()
      .duration(300)
      .attr("d", arc);

    // Income reference circle
    g.append("circle")
      .attr("r", 0)
      .attr("fill", "none")
      .attr("stroke", "#ef4444")
      .attr("stroke-width", 2.5)
      .attr("stroke-dasharray", "6,4")
      .style("pointer-events", "none")
      .transition()
      .delay(800)
      .duration(500)
      .attr("r", radiusScale(minWageIncome));

    // Income label
    g.append("text")
      .attr("y", -radiusScale(minWageIncome) - 14)
      .attr("text-anchor", "middle")
      .style("fill", "#ef4444")
      .style("font-size", "13px")
      .style("font-weight", "bold")
      .attr("opacity", 0)
      .text(`Your Income: $${minWageIncome.toLocaleString()}`)
      .transition()
      .delay(1000)
      .duration(500)
      .attr("opacity", 1);

    // Center circle
    g.append("circle")
      .attr("r", innerRadius - 2)
      .attr("fill", "white")
      .attr("stroke", "#cbd5e1")
      .attr("stroke-width", 2);

    g.append("text")
      .attr("dy", "5")
      .attr("text-anchor", "middle")
      .style("font-size", "18px")
      .text("🏠");

    // Petal labels
    data.forEach(d => {
      const angle = angleScale(d.name) + angleScale.bandwidth() / 2;
      const labelRadius = radiusScale(d.limit) + 12;
      const x = labelRadius * Math.sin(angle);
      const y = -labelRadius * Math.cos(angle);
      
      const rotation = (angle * 180 / Math.PI);
      const flip = rotation > 90 && rotation < 270;
      
      g.append("text")
        .attr("transform", `translate(${x},${y}) rotate(${rotation - 90 + (flip ? 180 : 0)})`)
        .attr("text-anchor", flip ? "end" : "start")
        .attr("alignment-baseline", "middle")
        .style("font-size", "11px")
        .style("fill", "#475569")
        .style("font-weight", "500")
        .attr("opacity", 0)
        .text(d.name)
        .transition()
        .delay(1200)
        .duration(400)
        .attr("opacity", 1);
    });

  }, [dimensions, minWage, elasticity, hhSize, calculateFPL, getMinWageAnnual]);

  const currentFPL = calculateFPL();
  const percentChange = ((currentFPL / (CONSTANTS.BASE_FPL_2025 + (hhSize - 1) * CONSTANTS.ADD_PER_PERSON)) - 1) * 100;

  return (
    <div className="benefit-bloom-container">
      <div className="benefit-bloom-layout">
        {/* Controls Panel */}
        <div className="bloom-controls">
          <h3 className="bloom-title">The Benefit Bloom</h3>
          <p className="bloom-subtitle">
            See how minimum wage increases expand benefit eligibility through CPI-linked FPL adjustments.
          </p>

          {/* Wage Slider */}
          <div className="control-group">
            <label className="control-label">Set Minimum Wage</label>
            <input
              type="range"
              min="7.25"
              max="30"
              step="0.25"
              value={minWage}
              onChange={(e) => setMinWage(parseFloat(e.target.value))}
              className="control-slider"
            />
            <div className="control-range">
              <span>$7.25</span>
              <span className="control-value">${minWage.toFixed(2)}/hr</span>
              <span>$30.00</span>
            </div>
          </div>

          {/* Elasticity Slider */}
          <div className="control-group">
            <label className="control-label">Price Elasticity (ε)</label>
            <p className="control-hint">How much prices rise when wages rise</p>
            <input
              type="range"
              min="0.03"
              max="0.15"
              step="0.01"
              value={elasticity}
              onChange={(e) => setElasticity(parseFloat(e.target.value))}
              className="control-slider"
            />
            <div className="control-range">
              <span>Low (0.03)</span>
              <span className="control-value">ε = {elasticity}</span>
              <span>High (0.15)</span>
            </div>
          </div>

          {/* Resulting FPL */}
          <div className="fpl-result">
            <span className="fpl-label">Resulting FPL</span>
            <div className="fpl-value">${Math.round(currentFPL).toLocaleString()}</div>
            <span className="fpl-change">(+{percentChange.toFixed(1)}% increase)</span>
          </div>

          {/* Household Size */}
          <div className="control-group">
            <label className="control-label">Household Size</label>
            <div className="size-buttons">
              {[1, 2, 3, 4].map(size => (
                <button
                  key={size}
                  className={`size-btn ${hhSize === size ? 'active' : ''}`}
                  onClick={() => setHhSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Info Box */}
          <div className="bloom-info">
            <strong>The Mechanism:</strong> Increasing min wage puts upward pressure on prices (CPI). 
            Since FPL is indexed to CPI, the poverty line rises, expanding eligibility for benefits.
          </div>

          {/* Legend */}
          <div className="bloom-legend">
            <h4>Programs (by % of FPL)</h4>
            {programs.map(p => (
              <div key={p.name} className="legend-item">
                <span className="legend-color" style={{ backgroundColor: p.color }}></span>
                <span className="legend-name">{p.name}</span>
                <span className="legend-percent">{(p.percent * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div ref={containerRef} className="bloom-chart-container">
          <svg ref={svgRef}></svg>
          <div ref={tooltipRef} className="bloom-tooltip"></div>
        </div>
      </div>
    </div>
  );
};

export default BenefitBloomRadial;
