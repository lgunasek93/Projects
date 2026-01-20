import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './BrazilPurchasingPower.css';

/**
 * BrazilPurchasingPower - Horizontal diverging bar chart showing the gap between
 * wage increases (right, positive) and food inflation (left, negative) in Brazil (2019-2025)
 */

const BrazilPurchasingPower = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const csvData = await d3.csv('/data/brazil_crisis_data.csv');
        const parsed = csvData.map(d => ({
          year: +d.year,
          wage: +d.wage,
          wageIncrease: +d.wageIncrease,
          foodInflation: +d.foodInflation,
          baskets: +d.baskets,
          lossPct: +d.lossPct,
          gap: +d.wageIncrease - +d.foodInflation
        }));
        setData(parsed);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading Brazil data:', error);
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Intersection Observer for animation trigger
  useEffect(() => {
    if (!containerRef.current || hasAnimated || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
          }
        });
      },
      { root: null, rootMargin: '-20% 0px', threshold: 0 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [hasAnimated, isLoading]);

  // Draw chart
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 30, right: 30, bottom: 50, left: 50 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 380 - margin.top - margin.bottom;
    const centerX = width / 2;

    svg
      .attr("width", container.clientWidth)
      .attr("height", 380);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const yScale = d3.scaleBand()
      .domain(data.map(d => d.year))
      .range([0, height])
      .padding(0.25);

    const maxVal = Math.max(
      d3.max(data, d => d.foodInflation),
      d3.max(data, d => d.wageIncrease)
    );

    const xScale = d3.scaleLinear()
      .domain([-maxVal - 2, maxVal + 2])
      .range([0, width]);

    const barHeight = yScale.bandwidth();

    // Grid lines
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisTop(xScale)
        .tickSize(-height)
        .tickFormat("")
        .ticks(8)
      )
      .selectAll("line")
      .style("stroke", "#f1f5f9")
      .style("stroke-width", 1);

    g.selectAll(".grid .domain").style("display", "none");

    // Center line (zero axis) - emphasized
    g.append("line")
      .attr("x1", centerX)
      .attr("x2", centerX)
      .attr("y1", 0)
      .attr("y2", height)
      .attr("stroke", "#94a3b8")
      .attr("stroke-width", 2);

    // Crisis zone background (2020-2022)
    const crisisYears = [2020, 2021, 2022];
    crisisYears.forEach(year => {
      if (data.find(d => d.year === year)) {
        g.append("rect")
          .attr("x", 0)
          .attr("y", yScale(year) - 2)
          .attr("width", width)
          .attr("height", barHeight + 4)
          .attr("fill", "rgba(239, 68, 68, 0.06)")
          .attr("rx", 4);
      }
    });

    // Draw bars for each year
    data.forEach((d, i) => {
      const y = yScale(d.year);

      // Food inflation bar (LEFT, negative direction - RED)
      g.append("rect")
        .attr("class", "bar-food")
        .attr("x", hasAnimated ? xScale(-d.foodInflation) : centerX)
        .attr("y", y)
        .attr("width", hasAnimated ? centerX - xScale(-d.foodInflation) : 0)
        .attr("height", barHeight)
        .attr("fill", "#ef4444")
        .attr("rx", 3)
        .style("cursor", "pointer")
        .on("mouseenter", (event) => showTooltip(event, d))
        .on("mouseleave", hideTooltip);

      // Wage increase bar (RIGHT, positive direction - BLUE)
      g.append("rect")
        .attr("class", "bar-wage")
        .attr("x", centerX)
        .attr("y", y)
        .attr("width", hasAnimated ? xScale(d.wageIncrease) - centerX : 0)
        .attr("height", barHeight)
        .attr("fill", "#3b82f6")
        .attr("rx", 3)
        .style("cursor", "pointer")
        .on("mouseenter", (event) => showTooltip(event, d))
        .on("mouseleave", hideTooltip);

      // Value labels on bars
      if (hasAnimated) {
        // Food inflation value (left side)
        g.append("text")
          .attr("x", xScale(-d.foodInflation) - 6)
          .attr("y", y + barHeight / 2 + 4)
          .attr("text-anchor", "end")
          .attr("fill", "#ef4444")
          .attr("font-size", "11px")
          .attr("font-weight", "600")
          .text(`-${d.foodInflation}%`);

        // Wage increase value (right side)
        g.append("text")
          .attr("x", xScale(d.wageIncrease) + 6)
          .attr("y", y + barHeight / 2 + 4)
          .attr("text-anchor", "start")
          .attr("fill", "#3b82f6")
          .attr("font-size", "11px")
          .attr("font-weight", "600")
          .text(`+${d.wageIncrease}%`);
      }
    });

    // Y Axis (years)
    g.append("g")
      .attr("class", "axis axis-y")
      .attr("transform", `translate(${centerX}, 0)`)
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll("text")
      .attr("x", 0)
      .attr("text-anchor", "middle")
      .attr("font-size", "12px")
      .attr("font-weight", d => [2020, 2021, 2022].includes(+d) ? "700" : "500")
      .attr("fill", d => [2020, 2021, 2022].includes(+d) ? "#ef4444" : "#374151");

    g.select(".axis-y .domain").style("display", "none");

    // X Axis
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d => d === 0 ? "0" : `${Math.abs(d)}%`)
        .ticks(8)
      )
      .selectAll("text")
      .attr("font-size", "10px");

    // Axis labels
    g.append("text")
      .attr("x", width * 0.25)
      .attr("y", height + 40)
      .attr("text-anchor", "middle")
      .attr("fill", "#ef4444")
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .text("← Food Inflation (erodes purchasing power)");

    g.append("text")
      .attr("x", width * 0.75)
      .attr("y", height + 40)
      .attr("text-anchor", "middle")
      .attr("fill", "#3b82f6")
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .text("Wage Increase (builds purchasing power) →");

    // Tooltip functions
    function showTooltip(event, d) {
      const rect = container.getBoundingClientRect();
      setTooltip({
        visible: true,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        data: d
      });
    }

    function hideTooltip() {
      setTooltip({ visible: false, x: 0, y: 0, data: null });
    }

  }, [data, hasAnimated]);

  // Calculate summary stats
  const peakCrisis = data.find(d => d.year === 2022);
  const current = data.find(d => d.year === 2025);
  const baseline = data.find(d => d.year === 2019);

  if (isLoading) {
    return <div className="bpp-loading">Loading data...</div>;
  }

  return (
    <div ref={containerRef} className="bpp-container">
      {/* Header */}
      <div className="bpp-header">
        <h4>Wage Increases vs. Food Inflation</h4>
        <p>When red bars exceed blue bars, workers lose purchasing power</p>
      </div>

      {/* Chart */}
      <div className="bpp-chart-area">
        <svg ref={svgRef}></svg>
      </div>

      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div 
          className="bpp-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="bpp-tooltip-title">{tooltip.data.year}</div>
          <div className="bpp-tooltip-row">
            <span style={{ color: '#3b82f6' }}>Wage Increase:</span>
            <strong>+{tooltip.data.wageIncrease}%</strong>
          </div>
          <div className="bpp-tooltip-row">
            <span style={{ color: '#ef4444' }}>Food Inflation:</span>
            <strong>-{tooltip.data.foodInflation}%</strong>
          </div>
          <div className="bpp-tooltip-divider"></div>
          <div className="bpp-tooltip-row">
            <span>Net Effect:</span>
            <strong className={tooltip.data.gap >= 0 ? 'positive' : 'negative'}>
              {tooltip.data.gap >= 0 ? '+' : ''}{tooltip.data.gap.toFixed(1)}%
            </strong>
          </div>
          <div className="bpp-tooltip-row">
            <span>Baskets Affordable:</span>
            <strong>{tooltip.data.baskets}</strong>
          </div>
        </div>
      )}

      {/* Basket Visualization */}
      <div className="bpp-baskets-section">
        <div className="bpp-baskets-title">Purchasing Power: Baskets Purchasable with 1 Min Wage</div>
        <div className="bpp-baskets-row">
          {data.map((d) => (
            <div key={d.year} className="bpp-basket-year">
              <div className="bpp-basket-icons">
                {/* Ghost baskets (baseline of ~2.11) */}
                {[0, 1, 2].map((i) => {
                  const fullBaskets = Math.floor(d.baskets);
                  const partialFill = d.baskets - fullBaskets;
                  
                  if (i < fullBaskets) {
                    // Full basket
                    return (
                      <svg key={i} className="bpp-basket-icon full" viewBox="0 0 50 40">
                        <path d="M5,15 L10,35 L40,35 L45,15 Z" />
                        <path d="M12,15 C12,5 38,5 38,15" fill="none" stroke="#d97706" strokeWidth="2" />
                      </svg>
                    );
                  } else if (i === fullBaskets && partialFill > 0) {
                    // Partial basket
                    return (
                      <svg key={i} className="bpp-basket-icon partial" viewBox="0 0 50 40">
                        <defs>
                          <clipPath id={`clip-${d.year}-${i}`}>
                            <rect x="0" y={35 - (20 * partialFill)} width="50" height={20 * partialFill + 15} />
                          </clipPath>
                        </defs>
                        <path d="M5,15 L10,35 L40,35 L45,15 Z" clipPath={`url(#clip-${d.year}-${i})`} />
                        <path d="M5,15 L10,35 L40,35 L45,15 Z" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,3" />
                        <path d="M12,15 C12,5 38,5 38,15" fill="none" stroke="#ef4444" strokeWidth="1.5" />
                      </svg>
                    );
                  } else {
                    // Ghost basket
                    return (
                      <svg key={i} className="bpp-basket-icon ghost" viewBox="0 0 50 40">
                        <path d="M5,15 L10,35 L40,35 L45,15 Z" />
                        <path d="M12,15 C12,5 38,5 38,15" />
                      </svg>
                    );
                  }
                })}
              </div>
              <div className={`bpp-basket-value ${d.year === 2022 ? 'crisis' : ''}`}>
                {d.baskets}
              </div>
              <div className="bpp-basket-year-label">{d.year}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="bpp-metrics">
        <div className="bpp-metric-card">
          <div className="bpp-metric-label">Pre-Crisis (2019)</div>
          <div className="bpp-metric-value">{baseline?.baskets || '-'}</div>
          <div className="bpp-metric-sublabel">Baskets Purchasable</div>
        </div>
        <div className="bpp-metric-card alert">
          <div className="bpp-metric-label">Crisis Peak (2022)</div>
          <div className="bpp-metric-value">{peakCrisis?.baskets || '-'}</div>
          <div className="bpp-metric-sublabel">Baskets Purchasable</div>
          <div className="bpp-metric-change">
            {peakCrisis?.lossPct}% vs 2019
          </div>
        </div>
        <div className="bpp-metric-card">
          <div className="bpp-metric-label">Current (2025)</div>
          <div className="bpp-metric-value">{current?.baskets || '-'}</div>
          <div className="bpp-metric-sublabel">Baskets Purchasable</div>
          <div className="bpp-metric-change partial">
            Still {Math.abs(current?.lossPct || 0)}% below 2019
          </div>
        </div>
      </div>

      {/* Insight */}
      <div className="bpp-insight">
        <span className="bpp-insight-icon">🛒</span>
        <p>
          In 2020-2021, food inflation <strong>outpaced wage growth by 10+ percentage points</strong>. 
          A worker who could buy 2.11 basic food baskets in 2019 could only afford 1.53 by 2022—a 
          <strong> 27.5% loss in purchasing power</strong> that persists today.
        </p>
      </div>
    </div>
  );
};

export default BrazilPurchasingPower;
