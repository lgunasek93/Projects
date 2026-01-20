import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

/**
 * EmployerCostStack - "The Rising Cost of Employment" visualization
 * Animated stacked bar chart showing how employer costs stack up as minimum wage rises
 * When costs exceed the sustainability threshold, bars wobble and collapse
 */

const THRESHOLD_COST = 20.00; // Cost that triggers collapse

const keyLabels = {
  "Minimum_Wage_Hourly": "Base Wage",
  "FICA_Employer_7.65%": "FICA Tax (7.65%)",
  "Workers_Comp_2%": "Workers Comp (2%)",
  "FUTA": "FUTA",
  "SUTA_2.5%": "SUTA (2.5%)",
  "Benefits_15%": "Benefits (15%)"
};

const colorScheme = {
  "Minimum_Wage_Hourly": "#3b82f6", // Blue - base wage
  "FICA_Employer_7.65%": "#f97316", // Orange - FICA
  "Workers_Comp_2%": "#ef4444",     // Red - workers comp
  "FUTA": "#8b5cf6",                // Purple - FUTA
  "SUTA_2.5%": "#eab308",           // Yellow - SUTA
  "Benefits_15%": "#22c55e"         // Green - benefits
};

const EmployerCostStack = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });
  const animationRef = useRef(null);

  const keys = [
    "Minimum_Wage_Hourly", "FICA_Employer_7.65%", "Workers_Comp_2%",
    "FUTA", "SUTA_2.5%", "Benefits_15%"
  ];

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const csvData = await d3.csv('/data/employer_costs_by_minimum_wage.csv');
        const parsedData = csvData.map(d => {
          const parsed = { ...d };
          keys.forEach(key => parsed[key] = +d[key]);
          parsed.Minimum_Wage_Hourly = +d.Minimum_Wage_Hourly;
          parsed.Total_Hourly_Cost = +d.Total_Hourly_Cost;
          return parsed;
        });
        setData(parsedData);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading employer costs data:', error);
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Intersection Observer for scroll trigger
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
      { root: null, rootMargin: '-20% 0px -20% 0px', threshold: 0 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [hasAnimated, isLoading]);

  // Draw and animate chart
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 50, right: 30, bottom: 120, left: 70 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    svg
      .attr("width", container.clientWidth)
      .attr("height", 480);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const x = d3.scaleBand()
      .domain(data.map(d => d.Minimum_Wage_Hourly))
      .range([0, width])
      .padding(0.25);

    const y = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.Total_Hourly_Cost) * 1.15])
      .nice()
      .range([height, 0]);

    const color = d3.scaleOrdinal()
      .domain(keys)
      .range(keys.map(k => colorScheme[k]));

    // Grid lines
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y)
        .tickSize(-width)
        .tickFormat("")
        .ticks(6)
      )
      .selectAll("line")
      .style("stroke", "#e5e7eb")
      .style("stroke-dasharray", "3,3");

    g.selectAll(".grid .domain").style("display", "none");

    // X Axis
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d => "$" + d.toFixed(2)))
      .selectAll("text")
      .attr("transform", "rotate(-45)")
      .style("text-anchor", "end")
      .style("font-size", "11px");

    g.append("text")
      .attr("class", "axis-label")
      .attr("x", width / 2)
      .attr("y", height + 60)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("fill", "#6b7280")
      .style("font-weight", "600")
      .text("Minimum Wage Level ($/hour)");

    // Y Axis
    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(y).tickFormat(d => "$" + d.toFixed(0)).ticks(6))
      .selectAll("text")
      .style("font-size", "11px");

    g.append("text")
      .attr("class", "axis-label")
      .attr("transform", "rotate(-90)")
      .attr("y", -50)
      .attr("x", -height / 2)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("fill", "#6b7280")
      .style("font-weight", "600")
      .text("Total Hourly Cost to Employer ($)");

    // Threshold Line
    g.append("line")
      .attr("class", "threshold-line")
      .attr("x1", 0)
      .attr("x2", width)
      .attr("y1", y(THRESHOLD_COST))
      .attr("y2", y(THRESHOLD_COST))
      .style("stroke", "#ef4444")
      .style("stroke-width", 2)
      .style("stroke-dasharray", "8, 4");

    // Threshold label - positioned at the left side
    g.append("rect")
      .attr("x", -5)
      .attr("y", y(THRESHOLD_COST) - 12)
      .attr("width", 175)
      .attr("height", 20)
      .attr("fill", "white")
      .attr("rx", 3);

    g.append("text")
      .attr("class", "threshold-label")
      .attr("x", 5)
      .attr("y", y(THRESHOLD_COST) + 4)
      .style("fill", "#ef4444")
      .style("font-weight", "700")
      .style("font-size", "11px")
      .text(`⚠ Sustainability Threshold ($${THRESHOLD_COST})`);

    // Legend - positioned below the chart
    const legendY = height + 45;
    const legend = g.append("g")
      .attr("class", "chart-legend")
      .attr("transform", `translate(0, ${legendY})`);

    const legendItems = keys.slice().reverse();
    const legendItemWidth = width / legendItems.length;

    legendItems.forEach((key, i) => {
      const legendItem = legend.append("g")
        .attr("transform", `translate(${i * legendItemWidth + legendItemWidth/2 - 40}, 25)`);

      legendItem.append("rect")
        .attr("width", 12)
        .attr("height", 12)
        .attr("rx", 2)
        .attr("fill", colorScheme[key]);

      legendItem.append("text")
        .attr("x", 16)
        .attr("y", 10)
        .style("font-size", "9px")
        .style("fill", "#4b5563")
        .text(keyLabels[key].replace(" (", "\n(").split("\n")[0]); // Just show short name
    });

    // Stack data
    const stack = d3.stack().keys(keys)(data);

    // Create layers
    const layers = g.selectAll(".layer")
      .data(stack)
      .enter()
      .append("g")
      .attr("class", "layer")
      .attr("fill", d => color(d.key));

    // Draw bars (start at bottom with 0 height)
    const bars = layers.selectAll("rect")
      .data(d => d)
      .enter()
      .append("rect")
      .attr("class", "cost-bar")
      .attr("x", d => x(d.data.Minimum_Wage_Hourly))
      .attr("y", height)
      .attr("height", 0)
      .attr("width", x.bandwidth())
      .attr("data-col-index", (d, i) => i)
      .style("cursor", "pointer")
      .on("mouseenter", function(event, d) {
        const layerData = d3.select(this.parentNode).datum();
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          data: {
            category: keyLabels[layerData.key],
            value: (d[1] - d[0]).toFixed(2),
            wage: d.data.Minimum_Wage_Hourly,
            total: d.data.Total_Hourly_Cost.toFixed(2)
          }
        });
        d3.select(this).style("opacity", 0.8);
      })
      .on("mouseleave", function() {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
        d3.select(this).style("opacity", 1);
      });

    // Animation sequence
    if (hasAnimated) {
      const BAR_ENTER_DELAY = 400;
      const BAR_ENTER_DURATION = 500;
      const WOBBLE_DURATION = 1200;
      const COLLAPSE_DELAY = 100;

      // Animate bars entering one column at a time
      data.forEach((d, colIndex) => {
        bars.filter(function() {
          return d3.select(this).attr("data-col-index") == colIndex;
        })
        .transition()
        .delay(colIndex * BAR_ENTER_DELAY)
        .duration(BAR_ENTER_DURATION)
        .ease(d3.easeCubicOut)
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]));
      });

      // After all bars enter, trigger collapse if threshold exceeded
      const totalEnterTime = (data.length - 1) * BAR_ENTER_DELAY + BAR_ENTER_DURATION;
      const hasCrossedThreshold = data.some(d => d.Total_Hourly_Cost > THRESHOLD_COST);

      if (hasCrossedThreshold) {
        animationRef.current = setTimeout(() => {
          // Add wobble class
          bars.classed("wobble-bar", true);

          // After wobbling, collapse from right to left
          setTimeout(() => {
            bars.classed("wobble-bar", false);
            setIsCollapsed(true);

            for (let i = data.length - 1; i >= 0; i--) {
              const delay = (data.length - 1 - i) * COLLAPSE_DELAY;
              
              bars.filter(function() {
                return d3.select(this).attr("data-col-index") == i;
              })
              .transition()
              .delay(delay)
              .duration(800)
              .ease(d3.easeBounceOut)
              .attr("y", height + 50)
              .attr("transform", function() {
                const angle = (Math.random() * 80) - 40;
                const barX = x(data[i].Minimum_Wage_Hourly);
                return `rotate(${angle}, ${barX + x.bandwidth()/2}, ${height})`;
              })
              .style("opacity", 0);
            }
          }, WOBBLE_DURATION);
        }, totalEnterTime + 400);
      }
    }

    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [data, hasAnimated]);

  if (isLoading) {
    return (
      <div ref={containerRef} className="chart-container" style={{ minHeight: '450px' }}>
        <div className="loading-message">Loading data...</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="chart-container employer-cost-chart">
      <svg ref={svgRef}></svg>

      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div 
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y - 10,
            transform: 'translate(-50%, -100%)',
            position: 'absolute',
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '12px 16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            pointerEvents: 'none',
            zIndex: 1000,
            minWidth: '180px'
          }}
        >
          <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}>
            ${tooltip.data.wage}/hr Wage
          </div>
          <div style={{ fontSize: '0.9em', marginBottom: '4px' }}>
            <span style={{ color: '#6b7280' }}>{tooltip.data.category}:</span>
            <strong style={{ marginLeft: '8px' }}>${tooltip.data.value}</strong>
          </div>
          <div style={{ fontSize: '0.85em', paddingTop: '6px', borderTop: '1px solid #e5e7eb', marginTop: '6px' }}>
            <span style={{ color: '#6b7280' }}>Total Cost:</span>
            <strong style={{ marginLeft: '8px', color: parseFloat(tooltip.data.total) > THRESHOLD_COST ? '#ef4444' : '#22c55e' }}>
              ${tooltip.data.total}/hr
            </strong>
          </div>
        </div>
      )}

      {/* Collapse message */}
      {isCollapsed && (
        <div className="collapse-message">
          <span className="collapse-icon">💔</span>
          <p>When costs exceed the sustainability threshold, businesses face impossible choices.</p>
        </div>
      )}

      {/* Insight callout */}
      <div className="chart-insight insight-against">
        <span className="insight-icon">📊</span>
        <p>
          As minimum wage rises from <strong>$7.25 to $20/hour</strong>, the total cost to employers 
          increases from <strong>$9.26 to $25.47</strong> per hour—a <strong>175% increase</strong> that 
          includes taxes, insurance, and benefits that scale with wages.
        </p>
      </div>
    </div>
  );
};

export default EmployerCostStack;
