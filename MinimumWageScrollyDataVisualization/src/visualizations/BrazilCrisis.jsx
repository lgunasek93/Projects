import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Brazil economic crisis data
const crisisData = [
  { year: 2011, gdpGrowth: 4.0, inflation: 6.5, unemployment: 6.0, govDebt: 51 },
  { year: 2012, gdpGrowth: 1.9, inflation: 5.8, unemployment: 5.5, govDebt: 54 },
  { year: 2013, gdpGrowth: 3.0, inflation: 5.9, unemployment: 5.4, govDebt: 51 },
  { year: 2014, gdpGrowth: 0.5, inflation: 6.4, unemployment: 4.8, govDebt: 57 },
  { year: 2015, gdpGrowth: -3.5, inflation: 10.7, unemployment: 8.5, govDebt: 66 },
  { year: 2016, gdpGrowth: -3.3, inflation: 6.3, unemployment: 11.5, govDebt: 70 },
  { year: 2017, gdpGrowth: 1.3, inflation: 2.9, unemployment: 12.7, govDebt: 74 },
  { year: 2018, gdpGrowth: 1.8, inflation: 3.7, unemployment: 12.3, govDebt: 77 },
];

const BrazilCrisis = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 60, bottom: 70, left: 60 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleBand()
      .domain(crisisData.map(d => d.year))
      .range([0, width])
      .padding(0.2);

    const yScaleGDP = d3.scaleLinear()
      .domain([-5, 6])
      .range([height, 0]);

    // Crisis zone background
    g.append("rect")
      .attr("x", xScale(2015))
      .attr("y", 0)
      .attr("width", xScale.bandwidth() * 2 + xScale.step() * 0.2)
      .attr("height", height)
      .attr("fill", "var(--color-against-primary)")
      .attr("opacity", 0.08);

    g.append("text")
      .attr("x", xScale(2015) + xScale.bandwidth())
      .attr("y", -15)
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("font-weight", "600")
      .attr("fill", "var(--color-against-primary)")
      .text("Crisis Years");

    // Zero line
    g.append("line")
      .attr("x1", 0)
      .attr("x2", width)
      .attr("y1", yScaleGDP(0))
      .attr("y2", yScaleGDP(0))
      .attr("stroke", "var(--color-text-primary)")
      .attr("stroke-width", 1)
      .attr("stroke-dasharray", "4,4");

    // GDP Growth bars
    g.selectAll(".gdp-bar")
      .data(crisisData)
      .enter()
      .append("rect")
      .attr("class", "gdp-bar")
      .attr("x", d => xScale(d.year))
      .attr("y", d => d.gdpGrowth >= 0 ? yScaleGDP(d.gdpGrowth) : yScaleGDP(0))
      .attr("width", xScale.bandwidth())
      .attr("height", 0)
      .attr("rx", 3)
      .attr("fill", d => d.gdpGrowth >= 0 ? "var(--color-for-primary)" : "var(--color-against-primary)")
      .style("cursor", "pointer")
      .on("mouseenter", (event, d) => {
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top - 10,
          data: d
        });
      })
      .on("mouseleave", () => {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      });

    // Unemployment line
    const yScaleUnemp = d3.scaleLinear()
      .domain([0, 15])
      .range([height, 0]);

    const unempLine = d3.line()
      .x(d => xScale(d.year) + xScale.bandwidth() / 2)
      .y(d => yScaleUnemp(d.unemployment))
      .curve(d3.curveMonotoneX);

    const unempPath = g.append("path")
      .datum(crisisData)
      .attr("fill", "none")
      .attr("stroke", "#F97316")
      .attr("stroke-width", 3)
      .attr("d", unempLine);

    const unempLength = unempPath.node().getTotalLength();
    unempPath
      .attr("stroke-dasharray", unempLength)
      .attr("stroke-dashoffset", unempLength);

    // Unemployment dots
    g.selectAll(".unemp-dot")
      .data(crisisData)
      .enter()
      .append("circle")
      .attr("class", "unemp-dot")
      .attr("cx", d => xScale(d.year) + xScale.bandwidth() / 2)
      .attr("cy", d => yScaleUnemp(d.unemployment))
      .attr("r", 0)
      .attr("fill", "#F97316")
      .attr("stroke", "white")
      .attr("stroke-width", 2);

    // Axes
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale));

    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScaleGDP)
        .tickFormat(d => `${d > 0 ? '+' : ''}${d}%`)
        .ticks(6)
      );

    g.append("g")
      .attr("class", "axis axis-y-right")
      .attr("transform", `translate(${width}, 0)`)
      .call(d3.axisRight(yScaleUnemp)
        .tickFormat(d => `${d}%`)
        .ticks(5)
      );

    // Axis labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 50)
      .text("Year");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -40)
      .text("GDP Growth (%)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(90)")
      .attr("x", height / 2)
      .attr("y", -width - 40)
      .attr("fill", "#F97316")
      .text("Unemployment (%)");

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left + 20}, 15)`);

    legend.append("rect")
      .attr("width", 15).attr("height", 15)
      .attr("fill", "var(--color-for-primary)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 22).attr("y", 12)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .text("GDP Growth (+)");

    legend.append("rect")
      .attr("x", 110)
      .attr("width", 15).attr("height", 15)
      .attr("fill", "var(--color-against-primary)")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 132).attr("y", 12)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .text("GDP Contraction");

    legend.append("line")
      .attr("x1", 225).attr("x2", 250)
      .attr("y1", 7).attr("y2", 7)
      .attr("stroke", "#F97316")
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 257).attr("y", 12)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Unemployment");

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate bars
          g.selectAll(".gdp-bar")
            .transition()
            .delay((d, i) => i * 100)
            .duration(600)
            .attr("height", d => Math.abs(yScaleGDP(0) - yScaleGDP(d.gdpGrowth)));

          // Animate unemployment line
          unempPath.transition()
            .delay(500)
            .duration(1200)
            .attr("stroke-dashoffset", 0);

          // Animate unemployment dots
          g.selectAll(".unemp-dot")
            .transition()
            .delay((d, i) => 700 + i * 100)
            .duration(300)
            .attr("r", 5);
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
          <div className="tooltip-year">{tooltip.data.year}</div>
          <div className="tooltip-row">
            <span className="tooltip-label">GDP Growth:</span>
            <span className={`tooltip-value ${tooltip.data.gdpGrowth >= 0 ? 'change-positive' : 'change-negative'}`}>
              {tooltip.data.gdpGrowth > 0 ? '+' : ''}{tooltip.data.gdpGrowth}%
            </span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Unemployment:</span>
            <span className="tooltip-value">{tooltip.data.unemployment}%</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Inflation:</span>
            <span className="tooltip-value">{tooltip.data.inflation}%</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Gov Debt/GDP:</span>
            <span className="tooltip-value">{tooltip.data.govDebt}%</span>
          </div>
        </div>
      )}

      <div className="chart-insight insight-against">
        <span className="insight-icon">📉</span>
        <p>
          Brazil's economy contracted <strong>7% in 2015-2016</strong>, its worst recession in over a century. 
          Critics argue that aggressive wage policies contributed to fiscal imbalances. Unemployment 
          more than doubled, from 4.8% to 12.7%, erasing many gains of the golden era.
        </p>
      </div>
    </div>
  );
};

export default BrazilCrisis;
