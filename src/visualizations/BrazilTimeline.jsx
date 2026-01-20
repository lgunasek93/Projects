import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Brazil economic data during the "golden age"
const brazilData = [
  { year: 2003, minWage: 240, povertyRate: 35.8, gdpGrowth: 1.1 },
  { year: 2004, minWage: 260, povertyRate: 33.7, gdpGrowth: 5.8 },
  { year: 2005, minWage: 300, povertyRate: 30.8, gdpGrowth: 3.2 },
  { year: 2006, minWage: 350, povertyRate: 26.8, gdpGrowth: 4.0 },
  { year: 2007, minWage: 380, povertyRate: 24.2, gdpGrowth: 6.1 },
  { year: 2008, minWage: 415, povertyRate: 22.6, gdpGrowth: 5.1 },
  { year: 2009, minWage: 465, povertyRate: 21.4, gdpGrowth: -0.1 },
  { year: 2010, minWage: 510, povertyRate: 19.8, gdpGrowth: 7.5 },
  { year: 2011, minWage: 545, povertyRate: 18.4, gdpGrowth: 4.0 },
  { year: 2012, minWage: 622, povertyRate: 15.9, gdpGrowth: 1.9 },
  { year: 2013, minWage: 678, povertyRate: 14.1, gdpGrowth: 3.0 },
  { year: 2014, minWage: 724, povertyRate: 13.3, gdpGrowth: 0.5 },
];

const BrazilTimeline = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 80, bottom: 70, left: 80 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain(d3.extent(brazilData, d => d.year))
      .range([0, width]);

    const yScaleWage = d3.scaleLinear()
      .domain([200, 800])
      .range([height, 0]);

    const yScalePoverty = d3.scaleLinear()
      .domain([10, 40])
      .range([height, 0]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScaleWage)
        .tickSize(-width)
        .tickFormat("")
        .ticks(6)
      );

    // "Golden Age" background band
    g.append("rect")
      .attr("x", xScale(2003))
      .attr("y", 0)
      .attr("width", xScale(2014) - xScale(2003))
      .attr("height", height)
      .attr("fill", "var(--color-for-primary)")
      .attr("opacity", 0.05);

    g.append("text")
      .attr("x", xScale(2008.5))
      .attr("y", -15)
      .attr("text-anchor", "middle")
      .attr("font-size", "14px")
      .attr("font-weight", "600")
      .attr("fill", "var(--color-for-primary)")
      .text("Brazil's Golden Age");

    // Line generators
    const lineWage = d3.line()
      .x(d => xScale(d.year))
      .y(d => yScaleWage(d.minWage))
      .curve(d3.curveMonotoneX);

    const linePoverty = d3.line()
      .x(d => xScale(d.year))
      .y(d => yScalePoverty(d.povertyRate))
      .curve(d3.curveMonotoneX);

    // Area under poverty line
    const areaPoverty = d3.area()
      .x(d => xScale(d.year))
      .y0(height)
      .y1(d => yScalePoverty(d.povertyRate))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(brazilData)
      .attr("fill", "var(--color-against-primary)")
      .attr("opacity", 0)
      .attr("class", "poverty-area")
      .attr("d", areaPoverty);

    // Draw lines
    const wagePath = g.append("path")
      .datum(brazilData)
      .attr("fill", "none")
      .attr("stroke", "var(--color-for-primary)")
      .attr("stroke-width", 3)
      .attr("d", lineWage);

    const povertyPath = g.append("path")
      .datum(brazilData)
      .attr("fill", "none")
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 3)
      .attr("stroke-dasharray", "8,4")
      .attr("d", linePoverty);

    // Set up dash animation
    const wageLength = wagePath.node().getTotalLength();
    const povertyLength = povertyPath.node().getTotalLength();

    wagePath
      .attr("stroke-dasharray", wageLength)
      .attr("stroke-dashoffset", wageLength);

    povertyPath
      .attr("stroke-dasharray", `${povertyLength} ${povertyLength}`)
      .attr("stroke-dashoffset", povertyLength);

    // Dots for wage
    g.selectAll(".wage-dot")
      .data(brazilData)
      .enter()
      .append("circle")
      .attr("class", "wage-dot")
      .attr("cx", d => xScale(d.year))
      .attr("cy", d => yScaleWage(d.minWage))
      .attr("r", 0)
      .attr("fill", "var(--color-for-primary)")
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
      })
      .on("mouseleave", () => {
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      });

    // Axes
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d3.format("d"))
        .ticks(12)
      );

    // Left Y axis (Wage)
    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScaleWage)
        .tickFormat(d => `R$${d}`)
        .ticks(6)
      );

    // Right Y axis (Poverty)
    g.append("g")
      .attr("class", "axis axis-y-right")
      .attr("transform", `translate(${width}, 0)`)
      .call(d3.axisRight(yScalePoverty)
        .tickFormat(d => `${d}%`)
        .ticks(6)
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
      .attr("y", -55)
      .attr("fill", "var(--color-for-primary)")
      .text("Minimum Wage (R$/month)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(90)")
      .attr("x", height / 2)
      .attr("y", -width - 55)
      .attr("fill", "var(--color-against-primary)")
      .text("Poverty Rate (%)");

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left + 20}, 15)`);

    legend.append("line")
      .attr("x1", 0).attr("x2", 25)
      .attr("y1", 0).attr("y2", 0)
      .attr("stroke", "var(--color-for-primary)")
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 32).attr("y", 4)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Minimum Wage");

    legend.append("line")
      .attr("x1", 140).attr("x2", 165)
      .attr("y1", 0).attr("y2", 0)
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 3)
      .attr("stroke-dasharray", "8,4");

    legend.append("text")
      .attr("x", 172).attr("y", 4)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Poverty Rate");

    // Key annotations
    const annotations = [
      { year: 2003, text: "Lula takes office", y: 30 },
      { year: 2010, text: "Record growth 7.5%", y: 60 },
    ];

    annotations.forEach(ann => {
      g.append("line")
        .attr("x1", xScale(ann.year))
        .attr("x2", xScale(ann.year))
        .attr("y1", ann.y)
        .attr("y2", ann.y + 30)
        .attr("stroke", "var(--color-text-muted)")
        .attr("stroke-dasharray", "3,3")
        .attr("opacity", 0)
        .attr("class", "annotation-line");

      g.append("text")
        .attr("x", xScale(ann.year))
        .attr("y", ann.y - 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("fill", "var(--color-text-muted)")
        .attr("opacity", 0)
        .attr("class", "annotation-text")
        .text(ann.text);
    });

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate wage line
          wagePath.transition()
            .duration(1500)
            .ease(d3.easeCubicInOut)
            .attr("stroke-dashoffset", 0);

          // Animate poverty line
          povertyPath.transition()
            .delay(300)
            .duration(1500)
            .ease(d3.easeCubicInOut)
            .attr("stroke-dashoffset", 0);

          // Animate area
          gsap.to(".poverty-area", {
            opacity: 0.15,
            duration: 1,
            delay: 1
          });

          // Animate dots
          g.selectAll(".wage-dot")
            .transition()
            .delay((d, i) => 800 + i * 80)
            .duration(300)
            .attr("r", 5);

          // Animate annotations
          gsap.to(".annotation-line, .annotation-text", {
            opacity: 1,
            duration: 0.5,
            delay: 2,
            stagger: 0.2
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
          <div className="tooltip-year">{tooltip.data.year}</div>
          <div className="tooltip-row">
            <span className="tooltip-label">Min Wage:</span>
            <span className="tooltip-value">R${tooltip.data.minWage}</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">Poverty:</span>
            <span className="tooltip-value">{tooltip.data.povertyRate}%</span>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-label">GDP Growth:</span>
            <span className={`tooltip-value ${tooltip.data.gdpGrowth > 0 ? 'change-positive' : 'change-negative'}`}>
              {tooltip.data.gdpGrowth > 0 ? '+' : ''}{tooltip.data.gdpGrowth}%
            </span>
          </div>
        </div>
      )}

      <div className="chart-insight">
        <span className="insight-icon">🇧🇷</span>
        <p>
          During Brazil's "Golden Age" (2003-2014), minimum wage increased <strong>3x in real terms</strong> while 
          poverty dropped from 36% to 13%. Over <strong>40 million Brazilians</strong> rose out of poverty 
          as wages and social programs expanded together.
        </p>
      </div>
    </div>
  );
};

export default BrazilTimeline;
