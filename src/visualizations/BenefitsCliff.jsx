import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Data showing the benefits cliff effect
const cliffData = [
  { income: 15000, wages: 15000, benefits: 12000, total: 27000 },
  { income: 18000, wages: 18000, benefits: 11000, total: 29000 },
  { income: 21000, wages: 21000, benefits: 9500, total: 30500 },
  { income: 24000, wages: 24000, benefits: 7000, total: 31000 },
  { income: 27000, wages: 27000, benefits: 4000, total: 31000 }, // Cliff starts
  { income: 30000, wages: 30000, benefits: 1500, total: 31500 },
  { income: 33000, wages: 33000, benefits: 500, total: 33500 },
  { income: 36000, wages: 36000, benefits: 0, total: 36000 },
];

const BenefitsCliff = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 40, bottom: 70, left: 80 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(cliffData.map(d => d.income))
      .range([0, width])
      .padding(0.3);

    const yScale = d3.scaleLinear()
      .domain([0, 40000])
      .range([height, 0]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale)
        .tickSize(-width)
        .tickFormat("")
        .ticks(8)
      );

    // Stacked bars
    const stack = d3.stack()
      .keys(['wages', 'benefits']);

    const series = stack(cliffData);

    const colorScale = d3.scaleOrdinal()
      .domain(['wages', 'benefits'])
      .range(['var(--color-text-muted)', 'var(--color-for-primary)']);

    // Draw stacked bars
    const barGroups = g.selectAll(".bar-group")
      .data(series)
      .enter()
      .append("g")
      .attr("class", "bar-group")
      .attr("fill", d => colorScale(d.key));

    barGroups.selectAll("rect")
      .data(d => d)
      .enter()
      .append("rect")
      .attr("x", d => xScale(d.data.income))
      .attr("y", height)
      .attr("width", xScale.bandwidth())
      .attr("height", 0)
      .attr("rx", 2)
      .style("cursor", "pointer")
      .on("mouseenter", (event, d) => {
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top - 10,
          data: d.data
        });
      })
      .on("mouseleave", () => {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      });

    // Line showing total income
    const totalLine = d3.line()
      .x(d => xScale(d.income) + xScale.bandwidth() / 2)
      .y(d => yScale(d.total))
      .curve(d3.curveMonotoneX);

    const linePath = g.append("path")
      .datum(cliffData)
      .attr("fill", "none")
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 3)
      .attr("stroke-dasharray", function() { return this.getTotalLength(); })
      .attr("stroke-dashoffset", function() { return this.getTotalLength(); })
      .attr("d", totalLine);

    // Dots on line
    g.selectAll(".total-dot")
      .data(cliffData)
      .enter()
      .append("circle")
      .attr("class", "total-dot")
      .attr("cx", d => xScale(d.income) + xScale.bandwidth() / 2)
      .attr("cy", d => yScale(d.total))
      .attr("r", 0)
      .attr("fill", "var(--color-against-primary)")
      .attr("stroke", "white")
      .attr("stroke-width", 2);

    // Cliff annotation
    const cliffX = xScale(27000) + xScale.bandwidth() / 2;
    g.append("line")
      .attr("class", "cliff-annotation")
      .attr("x1", cliffX)
      .attr("x2", cliffX)
      .attr("y1", yScale(31000))
      .attr("y2", yScale(31000) - 50)
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-dasharray", "4,4")
      .attr("opacity", 0);

    g.append("text")
      .attr("class", "cliff-label")
      .attr("x", cliffX)
      .attr("y", yScale(31000) - 60)
      .attr("text-anchor", "middle")
      .attr("font-size", "12px")
      .attr("font-weight", "600")
      .attr("fill", "var(--color-against-primary)")
      .text("The Cliff")
      .attr("opacity", 0);

    // Axes
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d => `$${(d/1000).toFixed(0)}k`)
      );

    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScale)
        .tickFormat(d => `$${(d/1000).toFixed(0)}k`)
        .ticks(8)
      );

    // Axis labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 55)
      .text("Gross Wage Income");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -55)
      .text("Total Resources ($)");

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left + 20}, 15)`);

    legend.append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", 15)
      .attr("height", 15)
      .attr("fill", "var(--color-text-muted)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 22)
      .attr("y", 12)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Wages");

    legend.append("rect")
      .attr("x", 80)
      .attr("y", 0)
      .attr("width", 15)
      .attr("height", 15)
      .attr("fill", "var(--color-for-primary)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 102)
      .attr("y", 12)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Benefits");

    legend.append("line")
      .attr("x1", 170)
      .attr("x2", 195)
      .attr("y1", 7)
      .attr("y2", 7)
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 202)
      .attr("y", 12)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Total Income");

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate bars
          barGroups.selectAll("rect")
            .transition()
            .delay((d, i) => i * 80)
            .duration(600)
            .attr("y", d => yScale(d[1]))
            .attr("height", d => yScale(d[0]) - yScale(d[1]));

          // Animate line
          linePath.transition()
            .delay(600)
            .duration(1000)
            .attr("stroke-dashoffset", 0);

          // Animate dots
          g.selectAll(".total-dot")
            .transition()
            .delay((d, i) => 600 + i * 80)
            .duration(300)
            .attr("r", 5);

          // Animate cliff annotation
          gsap.to(".cliff-annotation, .cliff-label", {
            opacity: 1,
            duration: 0.5,
            delay: 1.8
          });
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
          <div className="tooltip-year">Income: ${tooltip.data.income.toLocaleString()}</div>
          <div className="tooltip-row">
            <span className="tooltip-label">Wages:</span>
            <span className="tooltip-value">${tooltip.data.wages.toLocaleString()}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Benefits:</span>
            <span className="tooltip-value">${tooltip.data.benefits.toLocaleString()}</span>
          </div>
          <div className="tooltip-row" style={{ borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '4px', marginTop: '4px' }}>
            <span className="tooltip-label">Total:</span>
            <span className="tooltip-value tooltip-value-highlight">${tooltip.data.total.toLocaleString()}</span>
          </div>
        </div>
      )}

      <div className="chart-insight insight-against">
        <span className="insight-icon">📉</span>
        <p>
          The "benefits cliff" occurs when a family earns slightly more but loses significant 
          benefits, resulting in <strong>minimal or negative net gain</strong>. At $27k income, 
          total resources barely increase despite earning $6k more in wages.
        </p>
      </div>
    </div>
  );
};

export default BenefitsCliff;
