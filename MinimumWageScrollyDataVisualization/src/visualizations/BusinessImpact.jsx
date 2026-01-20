import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Data showing positive impacts of higher wages on businesses
const impactData = [
  { metric: "Employee Turnover", before: 65, after: 28, unit: "%", better: "lower" },
  { metric: "Training Costs", before: 4200, after: 1800, unit: "$", better: "lower" },
  { metric: "Customer Satisfaction", before: 72, after: 89, unit: "%", better: "higher" },
  { metric: "Employee Productivity", before: 68, after: 82, unit: "%", better: "higher" },
  { metric: "Absenteeism Rate", before: 8.5, after: 3.2, unit: "%", better: "lower" },
];

const BusinessImpact = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 150, bottom: 40, left: 180 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 380 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const yScale = d3.scaleBand()
      .domain(impactData.map(d => d.metric))
      .range([0, height])
      .padding(0.4);

    const xScale = d3.scaleLinear()
      .domain([0, 100])
      .range([0, width]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisBottom(xScale)
        .tickSize(height)
        .tickFormat("")
        .ticks(5)
      )
      .attr("transform", "translate(0,0)");

    // Draw bars for each metric
    impactData.forEach((d, i) => {
      const y = yScale(d.metric);
      const barHeight = yScale.bandwidth() / 2 - 2;

      // Normalize values for visualization (percentage scale)
      const normalizedBefore = d.unit === "$" ? (d.before / 50) : d.before;
      const normalizedAfter = d.unit === "$" ? (d.after / 50) : d.after;

      // Before bar
      g.append("rect")
        .attr("class", "bar bar-before")
        .attr("x", 0)
        .attr("y", y)
        .attr("width", 0)
        .attr("height", barHeight)
        .attr("fill", "var(--color-text-muted)")
        .attr("rx", 3)
        .attr("data-index", i)
        .attr("data-target", xScale(normalizedBefore));

      // After bar
      g.append("rect")
        .attr("class", "bar bar-after")
        .attr("x", 0)
        .attr("y", y + barHeight + 4)
        .attr("width", 0)
        .attr("height", barHeight)
        .attr("fill", "var(--color-for-primary)")
        .attr("rx", 3)
        .attr("data-index", i)
        .attr("data-target", xScale(normalizedAfter));

      // Labels
      g.append("text")
        .attr("class", "metric-label")
        .attr("x", -10)
        .attr("y", y + yScale.bandwidth() / 2)
        .attr("text-anchor", "end")
        .attr("dominant-baseline", "middle")
        .attr("font-size", "13px")
        .attr("font-weight", "500")
        .attr("fill", "var(--color-text-primary)")
        .text(d.metric);

      // Value labels (will be animated)
      g.append("text")
        .attr("class", `value-label value-before-${i}`)
        .attr("x", xScale(normalizedBefore) + 8)
        .attr("y", y + barHeight / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", "11px")
        .attr("font-family", "var(--font-mono)")
        .attr("fill", "var(--color-text-muted)")
        .attr("opacity", 0)
        .text(`${d.unit === "$" ? "$" : ""}${d.before}${d.unit === "%" ? "%" : ""}`);

      g.append("text")
        .attr("class", `value-label value-after-${i}`)
        .attr("x", xScale(normalizedAfter) + 8)
        .attr("y", y + barHeight + 4 + barHeight / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", "11px")
        .attr("font-family", "var(--font-mono)")
        .attr("fill", "var(--color-for-dark)")
        .attr("font-weight", "600")
        .attr("opacity", 0)
        .text(`${d.unit === "$" ? "$" : ""}${d.after}${d.unit === "%" ? "%" : ""}`);

      // Change indicator
      const change = d.better === "lower" 
        ? -((d.before - d.after) / d.before * 100).toFixed(0)
        : ((d.after - d.before) / d.before * 100).toFixed(0);
      
      g.append("text")
        .attr("class", `change-label change-${i}`)
        .attr("x", width + 20)
        .attr("y", y + yScale.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "600")
        .attr("fill", "#22c55e")
        .attr("opacity", 0)
        .text(`${change > 0 ? "+" : ""}${change}%`);
    });

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left}, 15)`);

    legend.append("rect")
      .attr("width", 15)
      .attr("height", 15)
      .attr("fill", "var(--color-text-muted)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 22)
      .attr("y", 12)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Before Wage Increase");

    legend.append("rect")
      .attr("x", 160)
      .attr("width", 15)
      .attr("height", 15)
      .attr("fill", "var(--color-for-primary)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 182)
      .attr("y", 12)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("After Wage Increase");

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate bars
          g.selectAll(".bar-before")
            .transition()
            .delay((d, i) => i * 150)
            .duration(800)
            .ease(d3.easeCubicOut)
            .attr("width", function() { return +d3.select(this).attr("data-target"); });

          g.selectAll(".bar-after")
            .transition()
            .delay((d, i) => i * 150 + 100)
            .duration(800)
            .ease(d3.easeCubicOut)
            .attr("width", function() { return +d3.select(this).attr("data-target"); });

          // Animate labels
          impactData.forEach((d, i) => {
            gsap.to(`.value-before-${i}, .value-after-${i}`, {
              opacity: 1,
              duration: 0.4,
              delay: 0.8 + i * 0.15
            });

            gsap.to(`.change-${i}`, {
              opacity: 1,
              duration: 0.4,
              delay: 1.2 + i * 0.15
            });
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

      <div className="chart-insight">
        <span className="insight-icon">💼</span>
        <p>
          Studies show businesses that proactively raise wages often see <strong>significant 
          reductions in turnover</strong> (up to 60%), lower training costs, and improved 
          customer satisfaction—offsetting much of the wage increase.
        </p>
      </div>
    </div>
  );
};

export default BusinessImpact;
