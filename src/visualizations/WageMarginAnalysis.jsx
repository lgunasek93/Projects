import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Analysis of economic capacity to absorb wage increases
const marginData = [
  { scenario: "Current ($7.25)", wage: 7.25, empEffect: 0, margin: 0 },
  { scenario: "$9.00", wage: 9.00, empEffect: -0.2, margin: 85 },
  { scenario: "$10.00", wage: 10.00, empEffect: -0.5, margin: 75 },
  { scenario: "$12.00", wage: 12.00, empEffect: -1.2, margin: 60 },
  { scenario: "$15.00", wage: 15.00, empEffect: -2.5, margin: 40 },
  { scenario: "$17.00", wage: 17.00, empEffect: -4.0, margin: 25 },
  { scenario: "$20.00", wage: 20.00, empEffect: -6.5, margin: 10 },
];

const WageMarginAnalysis = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [selectedWage, setSelectedWage] = useState(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 50, right: 100, bottom: 80, left: 70 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const g = svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain([7, 21])
      .range([0, width]);

    const yScaleMargin = d3.scaleLinear()
      .domain([0, 100])
      .range([height, 0]);

    const yScaleEmp = d3.scaleLinear()
      .domain([-8, 2])
      .range([height, 0]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScaleMargin)
        .tickSize(-width)
        .tickFormat("")
        .ticks(5)
      );

    // "Safe zone" gradient
    const gradient = g.append("defs")
      .append("linearGradient")
      .attr("id", "safeZoneGradient")
      .attr("x1", "0%")
      .attr("y1", "100%")
      .attr("x2", "0%")
      .attr("y2", "0%");

    gradient.append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "var(--color-against-primary)")
      .attr("stop-opacity", 0.2);

    gradient.append("stop")
      .attr("offset", "50%")
      .attr("stop-color", "var(--color-accent-gold)")
      .attr("stop-opacity", 0.15);

    gradient.append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "var(--color-for-primary)")
      .attr("stop-opacity", 0.2);

    // Background showing safe zone
    g.append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", width)
      .attr("height", height)
      .attr("fill", "url(#safeZoneGradient)")
      .attr("opacity", 0);

    // Zone labels
    g.append("text")
      .attr("x", xScale(9))
      .attr("y", yScaleMargin(90))
      .attr("font-size", "11px")
      .attr("fill", "var(--color-for-primary)")
      .attr("opacity", 0)
      .attr("class", "zone-label")
      .text("Safe to Increase");

    g.append("text")
      .attr("x", xScale(14))
      .attr("y", yScaleMargin(50))
      .attr("font-size", "11px")
      .attr("fill", "var(--color-accent-gold)")
      .attr("opacity", 0)
      .attr("class", "zone-label")
      .text("Moderate Risk");

    g.append("text")
      .attr("x", xScale(18))
      .attr("y", yScaleMargin(20))
      .attr("font-size", "11px")
      .attr("fill", "var(--color-against-primary)")
      .attr("opacity", 0)
      .attr("class", "zone-label")
      .text("High Risk");

    // Line generators
    const lineMargin = d3.line()
      .x(d => xScale(d.wage))
      .y(d => yScaleMargin(d.margin))
      .curve(d3.curveMonotoneX);

    const lineEmp = d3.line()
      .x(d => xScale(d.wage))
      .y(d => yScaleEmp(d.empEffect))
      .curve(d3.curveMonotoneX);

    // Area under margin line
    const areaMargin = d3.area()
      .x(d => xScale(d.wage))
      .y0(height)
      .y1(d => yScaleMargin(d.margin))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(marginData)
      .attr("fill", "var(--color-for-primary)")
      .attr("opacity", 0)
      .attr("class", "margin-area")
      .attr("d", areaMargin);

    // Draw lines
    const marginPath = g.append("path")
      .datum(marginData)
      .attr("fill", "none")
      .attr("stroke", "var(--color-for-primary)")
      .attr("stroke-width", 3)
      .attr("d", lineMargin);

    const empPath = g.append("path")
      .datum(marginData)
      .attr("fill", "none")
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "6,4")
      .attr("d", lineEmp);

    // Set up animation
    const marginLength = marginPath.node().getTotalLength();
    const empLength = empPath.node().getTotalLength();

    marginPath
      .attr("stroke-dasharray", marginLength)
      .attr("stroke-dashoffset", marginLength);

    empPath
      .attr("stroke-dasharray", `${empLength} ${empLength}`)
      .attr("stroke-dashoffset", empLength);

    // Interactive dots
    g.selectAll(".margin-dot")
      .data(marginData)
      .enter()
      .append("circle")
      .attr("class", "margin-dot")
      .attr("cx", d => xScale(d.wage))
      .attr("cy", d => yScaleMargin(d.margin))
      .attr("r", 0)
      .attr("fill", "var(--color-for-primary)")
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("mouseenter", (event, d) => {
        setSelectedWage(d);
        d3.select(event.target).transition().duration(200).attr("r", 10);
      })
      .on("mouseleave", (event) => {
        setSelectedWage(null);
        d3.select(event.target).transition().duration(200).attr("r", 6);
      });

    // "Sweet spot" annotation
    g.append("line")
      .attr("x1", xScale(12))
      .attr("x2", xScale(12))
      .attr("y1", yScaleMargin(60))
      .attr("y2", yScaleMargin(60) - 40)
      .attr("stroke", "var(--color-for-dark)")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "4,4")
      .attr("opacity", 0)
      .attr("class", "sweet-spot-line");

    g.append("text")
      .attr("x", xScale(12))
      .attr("y", yScaleMargin(60) - 50)
      .attr("text-anchor", "middle")
      .attr("font-size", "12px")
      .attr("font-weight", "600")
      .attr("fill", "var(--color-for-dark)")
      .attr("opacity", 0)
      .attr("class", "sweet-spot-label")
      .text("$12 Sweet Spot");

    // Axes
    g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d => `$${d}`)
        .ticks(7)
      );

    g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScaleMargin)
        .tickFormat(d => `${d}%`)
        .ticks(5)
      );

    g.append("g")
      .attr("class", "axis axis-y-right")
      .attr("transform", `translate(${width}, 0)`)
      .call(d3.axisRight(yScaleEmp)
        .tickFormat(d => `${d > 0 ? '+' : ''}${d}%`)
        .ticks(5)
      );

    // Axis labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 55)
      .text("Minimum Wage Level ($/hour)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .attr("fill", "var(--color-for-primary)")
      .text("Policy Margin (% of safe capacity)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(90)")
      .attr("x", height / 2)
      .attr("y", -width - 65)
      .attr("fill", "var(--color-against-primary)")
      .text("Est. Employment Effect (%)");

    // Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left}, 20)`);

    legend.append("line")
      .attr("x1", 0).attr("x2", 25)
      .attr("y1", 0).attr("y2", 0)
      .attr("stroke", "var(--color-for-primary)")
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 32).attr("y", 4)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Policy Margin");

    legend.append("line")
      .attr("x1", 130).attr("x2", 155)
      .attr("y1", 0).attr("y2", 0)
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "6,4");

    legend.append("text")
      .attr("x", 162).attr("y", 4)
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Employment Effect");

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Show background
          g.select("rect")
            .transition()
            .duration(800)
            .attr("opacity", 1);

          // Animate margin line
          marginPath.transition()
            .duration(1500)
            .attr("stroke-dashoffset", 0);

          // Animate area
          gsap.to(".margin-area", {
            opacity: 0.2,
            duration: 1,
            delay: 0.8
          });

          // Animate emp line
          empPath.transition()
            .delay(500)
            .duration(1200)
            .attr("stroke-dashoffset", 0);

          // Animate dots
          g.selectAll(".margin-dot")
            .transition()
            .delay((d, i) => 800 + i * 100)
            .duration(300)
            .attr("r", 6);

          // Zone labels
          gsap.to(".zone-label", {
            opacity: 0.8,
            duration: 0.5,
            delay: 1.5,
            stagger: 0.2
          });

          // Sweet spot annotation
          gsap.to(".sweet-spot-line, .sweet-spot-label", {
            opacity: 1,
            duration: 0.5,
            delay: 2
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

      {selectedWage && (
        <div 
          className="chart-tooltip"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '120px',
            transform: 'translateX(-50%)',
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            padding: '12px 16px',
            borderRadius: '8px',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          <div style={{ fontWeight: '600', marginBottom: '8px' }}>{selectedWage.scenario}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            Policy Margin: <span style={{ color: 'var(--color-for-primary)', fontWeight: '600' }}>{selectedWage.margin}%</span>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            Employment Effect: <span style={{ color: selectedWage.empEffect < -2 ? 'var(--color-against-primary)' : 'var(--color-text-primary)', fontWeight: '600' }}>
              {selectedWage.empEffect}%
            </span>
          </div>
        </div>
      )}

      <div className="chart-insight">
        <span className="insight-icon">📈</span>
        <p>
          Economic modeling suggests a "sweet spot" around <strong>$12/hour</strong> where 
          the policy margin remains high (60%) and employment effects are minimal (-1.2%). 
          This analysis supports gradual increases while monitoring labor market impacts.
        </p>
      </div>
    </div>
  );
};

export default WageMarginAnalysis;
