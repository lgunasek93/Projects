import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// State data: minimum wage and poverty rate
const stateData = [
  { state: "CA", name: "California", minWage: 16.00, povertyRate: 11.4 },
  { state: "NY", name: "New York", minWage: 15.00, povertyRate: 12.7 },
  { state: "WA", name: "Washington", minWage: 16.28, povertyRate: 10.2 },
  { state: "MA", name: "Massachusetts", minWage: 15.00, povertyRate: 9.4 },
  { state: "FL", name: "Florida", minWage: 12.00, povertyRate: 12.7 },
  { state: "TX", name: "Texas", minWage: 7.25, povertyRate: 13.6 },
  { state: "PA", name: "Pennsylvania", minWage: 7.25, povertyRate: 11.8 },
  { state: "GA", name: "Georgia", minWage: 7.25, povertyRate: 13.3 },
  { state: "NC", name: "North Carolina", minWage: 7.25, povertyRate: 13.1 },
  { state: "MI", name: "Michigan", minWage: 10.33, povertyRate: 12.6 },
  { state: "NJ", name: "New Jersey", minWage: 15.13, povertyRate: 9.2 },
  { state: "AZ", name: "Arizona", minWage: 14.35, povertyRate: 12.9 },
  { state: "CO", name: "Colorado", minWage: 14.42, povertyRate: 9.8 },
  { state: "OH", name: "Ohio", minWage: 10.45, povertyRate: 13.0 },
  { state: "IL", name: "Illinois", minWage: 14.00, povertyRate: 10.8 },
  { state: "WI", name: "Wisconsin", minWage: 7.25, povertyRate: 10.7 },
  { state: "MN", name: "Minnesota", minWage: 10.85, povertyRate: 8.3 },
  { state: "OR", name: "Oregon", minWage: 14.20, povertyRate: 11.2 },
  { state: "NV", name: "Nevada", minWage: 12.00, povertyRate: 12.4 },
  { state: "NM", name: "New Mexico", minWage: 12.00, povertyRate: 17.3 },
  { state: "MS", name: "Mississippi", minWage: 7.25, povertyRate: 18.7 },
  { state: "LA", name: "Louisiana", minWage: 7.25, povertyRate: 17.8 },
  { state: "AR", name: "Arkansas", minWage: 11.00, povertyRate: 15.2 },
  { state: "WV", name: "West Virginia", minWage: 8.75, povertyRate: 16.8 },
];

const StatePovertyMap = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 60, right: 40, bottom: 70, left: 70 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 450 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain([6, 18])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([6, 20])
      .range([height, 0]);

    // Color scale for poverty rate
    const colorScale = d3.scaleSequential()
      .domain([8, 19])
      .interpolator(d3.interpolateRdYlGn)
      .clamp(true);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale)
        .tickSize(-width)
        .tickFormat("")
        .ticks(7)
      );

    // National average lines
    const avgMinWage = 10.50;
    const avgPoverty = 11.5;

    g.append("line")
      .attr("x1", xScale(avgMinWage))
      .attr("x2", xScale(avgMinWage))
      .attr("y1", 0)
      .attr("y2", height)
      .attr("stroke", "var(--color-text-muted)")
      .attr("stroke-dasharray", "5,5")
      .attr("opacity", 0.5);

    g.append("line")
      .attr("x1", 0)
      .attr("x2", width)
      .attr("y1", yScale(avgPoverty))
      .attr("y2", yScale(avgPoverty))
      .attr("stroke", "var(--color-text-muted)")
      .attr("stroke-dasharray", "5,5")
      .attr("opacity", 0.5);

    // Quadrant labels
    g.append("text")
      .attr("x", width - 10)
      .attr("y", 20)
      .attr("text-anchor", "end")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-text-muted)")
      .attr("opacity", 0.7)
      .text("High wage, Low poverty ✓");

    g.append("text")
      .attr("x", 10)
      .attr("y", height - 10)
      .attr("text-anchor", "start")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-text-muted)")
      .attr("opacity", 0.7)
      .text("Low wage, High poverty");

    g.append("text")
      .attr("x", width - 10)
      .attr("y", height - 10)
      .attr("text-anchor", "end")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-against-primary)")
      .attr("opacity", 0.8)
      .text("High wage, High poverty ⚠");

    // Dots
    g.selectAll(".state-dot")
      .data(stateData)
      .enter()
      .append("circle")
      .attr("class", "state-dot")
      .attr("cx", d => xScale(d.minWage))
      .attr("cy", d => yScale(d.povertyRate))
      .attr("r", 0)
      .attr("fill", d => colorScale(20 - d.povertyRate)) // Invert so green = low poverty
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("mouseenter", (event, d) => {
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top - 10,
          data: d
        });
        d3.select(event.target).transition().duration(200).attr("r", 12);
      })
      .on("mouseleave", (event) => {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
        d3.select(event.target).transition().duration(200).attr("r", 8);
      });

    // State labels for key states
    const labelStates = ["CA", "NY", "TX", "MS", "NM", "AZ", "MN"];
    g.selectAll(".state-label")
      .data(stateData.filter(d => labelStates.includes(d.state)))
      .enter()
      .append("text")
      .attr("class", "state-label")
      .attr("x", d => xScale(d.minWage))
      .attr("y", d => yScale(d.povertyRate) - 14)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("font-weight", "600")
      .attr("fill", "var(--color-text-secondary)")
      .attr("opacity", 0)
      .text(d => d.state);

    // Axes
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d => `$${d}`)
        .ticks(6)
      );

    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScale)
        .tickFormat(d => `${d}%`)
        .ticks(7)
      );

    // Axis labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 50)
      .text("State Minimum Wage ($/hour)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .text("Poverty Rate (%)");

    // Title/subtitle
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 25)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-muted)")
      .text("Dot color: Green = lower poverty, Red = higher poverty");

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          g.selectAll(".state-dot")
            .transition()
            .delay((d, i) => i * 40)
            .duration(500)
            .attr("r", 8);

          g.selectAll(".state-label")
            .transition()
            .delay((d, i) => 800 + i * 100)
            .duration(400)
            .attr("opacity", 1);
        }
      }
    });

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, [hasAnimated]);

  return (
    <div ref={containerRef} className="chart-container">
      <svg ref={svgRef}></svg>

      {tooltip.visible && tooltip.data && (
        <div 
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)'
          }}
        >
          <div className="tooltip-year">{tooltip.data.name}</div>
          <div className="tooltip-row">
            <span className="tooltip-label">Min Wage:</span>
            <span className="tooltip-value">${tooltip.data.minWage.toFixed(2)}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Poverty Rate:</span>
            <span className={`tooltip-value ${tooltip.data.povertyRate > 13 ? 'change-negative' : ''}`}>
              {tooltip.data.povertyRate}%
            </span>
          </div>
        </div>
      )}

      <div className="chart-insight insight-against">
        <span className="insight-icon">🗺️</span>
        <p>
          The relationship between minimum wage and poverty isn't straightforward. 
          <strong>New Mexico and Arizona</strong> have high minimum wages ($12-14) but poverty rates 
          above 12%. Meanwhile, <strong>Wisconsin</strong> at $7.25 has only 10.7% poverty.
        </p>
      </div>
    </div>
  );
};

export default StatePovertyMap;
