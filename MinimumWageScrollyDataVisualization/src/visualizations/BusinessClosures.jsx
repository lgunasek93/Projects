import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Restaurant closure data after minimum wage increases
const closureData = [
  { city: "Seattle", year: 2015, closureRate: 6.2, minWage: 11.00 },
  { city: "Seattle", year: 2016, closureRate: 8.1, minWage: 13.00 },
  { city: "Seattle", year: 2017, closureRate: 9.8, minWage: 15.00 },
  { city: "San Francisco", year: 2015, closureRate: 5.8, minWage: 12.25 },
  { city: "San Francisco", year: 2016, closureRate: 7.9, minWage: 13.00 },
  { city: "San Francisco", year: 2017, closureRate: 10.2, minWage: 14.00 },
  { city: "San Francisco", year: 2018, closureRate: 11.5, minWage: 15.00 },
  { city: "New York", year: 2016, closureRate: 5.1, minWage: 10.50 },
  { city: "New York", year: 2017, closureRate: 6.8, minWage: 12.00 },
  { city: "New York", year: 2018, closureRate: 8.4, minWage: 13.50 },
  { city: "New York", year: 2019, closureRate: 9.1, minWage: 15.00 },
];

const cityColors = {
  "Seattle": "#EF4444",
  "San Francisco": "#F97316",
  "New York": "#8B5CF6"
};

const BusinessClosures = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 120, bottom: 70, left: 70 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Group data by city
    const cities = [...new Set(closureData.map(d => d.city))];
    const dataByCity = cities.map(city => ({
      city,
      values: closureData.filter(d => d.city === city).sort((a, b) => a.minWage - b.minWage)
    }));

    // Scales
    const xScale = d3.scaleLinear()
      .domain([10, 16])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, 14])
      .range([height, 0]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale)
        .tickSize(-width)
        .tickFormat("")
        .ticks(7)
      );

    // Line generator
    const line = d3.line()
      .x(d => xScale(d.minWage))
      .y(d => yScale(d.closureRate))
      .curve(d3.curveMonotoneX);

    // Draw lines and dots for each city
    dataByCity.forEach((cityData, cityIndex) => {
      const path = g.append("path")
        .datum(cityData.values)
        .attr("fill", "none")
        .attr("stroke", cityColors[cityData.city])
        .attr("stroke-width", 3)
        .attr("d", line);

      const pathLength = path.node().getTotalLength();
      path
        .attr("stroke-dasharray", pathLength)
        .attr("stroke-dashoffset", pathLength)
        .attr("class", `line-${cityIndex}`);

      // Dots
      g.selectAll(`.dot-${cityIndex}`)
        .data(cityData.values)
        .enter()
        .append("circle")
        .attr("class", `dot dot-${cityIndex}`)
        .attr("cx", d => xScale(d.minWage))
        .attr("cy", d => yScale(d.closureRate))
        .attr("r", 0)
        .attr("fill", cityColors[cityData.city])
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .style("cursor", "pointer")
        .on("mouseenter", (event, d) => {
          const rect = container.getBoundingClientRect();
          setTooltip({
            visible: true,
            x: event.clientX - rect.left,
            y: event.clientY - rect.top - 10,
            data: { ...d, city: cityData.city }
          });
          d3.select(event.target).transition().duration(200).attr("r", 8);
        })
        .on("mouseleave", (event) => {
          setTooltip({ visible: false, x: 0, y: 0, data: null });
          d3.select(event.target).transition().duration(200).attr("r", 6);
        });
    });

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
      .text("Minimum Wage ($/hour)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .text("Restaurant Closure Rate (%)");

    // Legend
    const legend = g.append("g")
      .attr("transform", `translate(${width + 15}, 20)`);

    cities.forEach((city, i) => {
      const legendRow = legend.append("g")
        .attr("transform", `translate(0, ${i * 25})`);

      legendRow.append("line")
        .attr("x1", 0)
        .attr("x2", 20)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", cityColors[city])
        .attr("stroke-width", 3);

      legendRow.append("circle")
        .attr("cx", 10)
        .attr("cy", 0)
        .attr("r", 4)
        .attr("fill", cityColors[city]);

      legendRow.append("text")
        .attr("x", 28)
        .attr("y", 4)
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .text(city);
    });

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          dataByCity.forEach((_, i) => {
            // Animate lines
            g.select(`.line-${i}`)
              .transition()
              .delay(i * 300)
              .duration(1200)
              .ease(d3.easeCubicInOut)
              .attr("stroke-dashoffset", 0);

            // Animate dots
            g.selectAll(`.dot-${i}`)
              .transition()
              .delay((d, j) => i * 300 + j * 150 + 400)
              .duration(300)
              .attr("r", 6);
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
          <div className="tooltip-year">{tooltip.data.city} ({tooltip.data.year})</div>
          <div className="tooltip-row">
            <span className="tooltip-label">Min Wage:</span>
            <span className="tooltip-value">${tooltip.data.minWage.toFixed(2)}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Closure Rate:</span>
            <span className="tooltip-value change-negative">{tooltip.data.closureRate}%</span>
          </div>
        </div>
      )}

      <div className="chart-insight insight-against">
        <span className="insight-icon">🏪</span>
        <p>
          In cities with rapid minimum wage increases, restaurant closure rates climbed 
          significantly. <strong>San Francisco saw closure rates nearly double</strong> as 
          wages rose from $12.25 to $15/hour over three years.
        </p>
      </div>
    </div>
  );
};

export default BusinessClosures;
