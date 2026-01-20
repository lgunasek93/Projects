import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Factors that influence poverty rates (variance explained)
const factorsData = [
  { factor: "Education Level", variance: 28, color: "#3B82F6" },
  { factor: "Healthcare Access", variance: 18, color: "#8B5CF6" },
  { factor: "Cost of Living", variance: 16, color: "#EC4899" },
  { factor: "Employment Rate", variance: 14, color: "#F97316" },
  { factor: "Industry Mix", variance: 10, color: "#EAB308" },
  { factor: "Minimum Wage", variance: 8, color: "#22C55E" },
  { factor: "Other Factors", variance: 6, color: "#6B7280" },
];

const PovertyFactors = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [selectedFactor, setSelectedFactor] = useState(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 450;
    const height = 450;
    const radius = Math.min(width, height) / 2 - 40;
    const innerRadius = radius * 0.4;

    const g = svg
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);

    // Pie generator
    const pie = d3.pie()
      .value(d => d.variance)
      .sort(null)
      .padAngle(0.02);

    // Arc generator
    const arc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(radius)
      .cornerRadius(4);

    const arcHover = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(radius + 10)
      .cornerRadius(4);

    // Create arcs
    const arcs = g.selectAll(".arc")
      .data(pie(factorsData))
      .enter()
      .append("g")
      .attr("class", "arc");

    // Draw paths
    arcs.append("path")
      .attr("d", arc)
      .attr("fill", d => d.data.color)
      .attr("opacity", 0)
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("mouseenter", function(event, d) {
        setSelectedFactor(d.data);
        d3.select(this)
          .transition()
          .duration(200)
          .attr("d", arcHover)
          .attr("opacity", 1);
        
        // Dim other segments
        arcs.selectAll("path")
          .filter(p => p !== d)
          .transition()
          .duration(200)
          .attr("opacity", 0.4);
      })
      .on("mouseleave", function(event, d) {
        setSelectedFactor(null);
        d3.select(this)
          .transition()
          .duration(200)
          .attr("d", arc);
        
        // Restore all segments
        arcs.selectAll("path")
          .transition()
          .duration(200)
          .attr("opacity", 0.85);
      });

    // Labels on arcs
    arcs.append("text")
      .attr("transform", d => {
        const [x, y] = arc.centroid(d);
        const angle = (d.startAngle + d.endAngle) / 2;
        const labelRadius = radius + 25;
        return `translate(${Math.cos(angle - Math.PI/2) * labelRadius}, ${Math.sin(angle - Math.PI/2) * labelRadius})`;
      })
      .attr("text-anchor", d => {
        const angle = (d.startAngle + d.endAngle) / 2;
        return angle > Math.PI ? "end" : "start";
      })
      .attr("font-size", "11px")
      .attr("fill", "var(--color-text-secondary)")
      .attr("opacity", 0)
      .attr("class", "factor-label")
      .text(d => `${d.data.factor} (${d.data.variance}%)`);

    // Center text
    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "-0.5em")
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-muted)")
      .text("Variance in");

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.8em")
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-muted)")
      .text("Poverty Rates");

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "2.2em")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-text-muted)")
      .text("Explained by Factor");

    // Highlight minimum wage segment
    const minWageArc = arcs.filter(d => d.data.factor === "Minimum Wage");
    minWageArc.select("path")
      .attr("stroke", "var(--color-for-dark)")
      .attr("stroke-width", 3);

    // Animation
    ScrollTrigger.create({
      trigger: container,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate arcs appearing
          arcs.selectAll("path")
            .transition()
            .delay((d, i) => i * 100)
            .duration(600)
            .attrTween("d", function(d) {
              const interpolate = d3.interpolate(
                { startAngle: 0, endAngle: 0 },
                { startAngle: d.startAngle, endAngle: d.endAngle }
              );
              return t => arc(interpolate(t));
            })
            .attr("opacity", 0.85);

          // Animate labels
          g.selectAll(".factor-label")
            .transition()
            .delay((d, i) => 600 + i * 80)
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
    <div ref={containerRef} className="chart-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg ref={svgRef}></svg>

      {/* Detail panel */}
      {selectedFactor && (
        <div className="factor-detail" style={{
          position: 'absolute',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--color-bg-card)',
          padding: '1rem 1.5rem',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          textAlign: 'center',
          minWidth: '200px'
        }}>
          <div style={{ 
            fontSize: '0.85rem', 
            color: 'var(--color-text-muted)',
            marginBottom: '0.25rem'
          }}>
            {selectedFactor.factor}
          </div>
          <div style={{ 
            fontSize: '2rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-display)',
            color: selectedFactor.color 
          }}>
            {selectedFactor.variance}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            of variance explained
          </div>
        </div>
      )}

      <div className="chart-insight" style={{ marginTop: 'auto' }}>
        <span className="insight-icon">📊</span>
        <p>
          Minimum wage explains only <strong>~8%</strong> of the variance in state poverty rates. 
          Education level ({factorsData[0].variance}%) and healthcare access ({factorsData[1].variance}%) 
          are far more predictive—suggesting poverty requires multi-faceted solutions.
        </p>
      </div>
    </div>
  );
};

export default PovertyFactors;
