import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './visualizations.css';

gsap.registerPlugin(ScrollTrigger);

// Jobs at risk of automation with wage sensitivity
const automationData = [
  { job: "Cashiers", workers: 3500000, automationRisk: 97, avgWage: 12.50, wageThreshold: 15 },
  { job: "Food Prep Workers", workers: 3200000, automationRisk: 87, avgWage: 11.80, wageThreshold: 14 },
  { job: "Retail Salespersons", workers: 4200000, automationRisk: 92, avgWage: 13.20, wageThreshold: 16 },
  { job: "Stock Clerks", workers: 1800000, automationRisk: 84, avgWage: 13.50, wageThreshold: 15 },
  { job: "Waiters/Waitresses", workers: 2400000, automationRisk: 77, avgWage: 12.00, wageThreshold: 17 },
  { job: "Janitors", workers: 2300000, automationRisk: 66, avgWage: 13.80, wageThreshold: 18 },
  { job: "Truck Drivers", workers: 1900000, automationRisk: 79, avgWage: 22.00, wageThreshold: 28 },
  { job: "Office Clerks", workers: 2800000, automationRisk: 96, avgWage: 17.50, wageThreshold: 22 },
];

const AutomationRisk = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [minWageLevel, setMinWageLevel] = useState(7.25);
  const [hoveredJob, setHoveredJob] = useState(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 650;
    const height = 480;
    const centerX = width / 2;
    const centerY = height / 2;

    const g = svg
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${centerX},${centerY})`);

    // Size scale (workers)
    const sizeScale = d3.scaleSqrt()
      .domain([0, d3.max(automationData, d => d.workers)])
      .range([25, 65]);

    // Color scale (automation risk)
    const colorScale = d3.scaleSequential()
      .domain([60, 100])
      .interpolator(d3.interpolateYlOrRd);

    // Calculate positions in a circle
    const angleStep = (2 * Math.PI) / automationData.length;
    const baseRadius = 150;

    // Draw connections to center (the "robot")
    automationData.forEach((job, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const x = Math.cos(angle) * baseRadius;
      const y = Math.sin(angle) * baseRadius;

      g.append("line")
        .attr("class", `connection connection-${i}`)
        .attr("x1", 0)
        .attr("y1", 0)
        .attr("x2", x)
        .attr("y2", y)
        .attr("stroke", "var(--color-border)")
        .attr("stroke-width", 1)
        .attr("stroke-dasharray", "4,4")
        .attr("opacity", 0);
    });

    // Center "robot" node
    g.append("circle")
      .attr("cx", 0)
      .attr("cy", 0)
      .attr("r", 40)
      .attr("fill", "var(--color-bg-dark)")
      .attr("stroke", "var(--color-against-primary)")
      .attr("stroke-width", 3);

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", -3)
      .attr("font-size", "24px")
      .text("🤖");

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", 22)
      .attr("font-size", "9px")
      .attr("fill", "var(--color-text-inverse)")
      .text("Automation");

    // Job bubbles
    automationData.forEach((job, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const x = Math.cos(angle) * baseRadius;
      const y = Math.sin(angle) * baseRadius;
      const radius = sizeScale(job.workers);

      const jobGroup = g.append("g")
        .attr("class", `job-bubble job-${i}`)
        .attr("transform", `translate(${x}, ${y})`)
        .style("cursor", "pointer")
        .on("mouseenter", () => setHoveredJob(job))
        .on("mouseleave", () => setHoveredJob(null));

      // Bubble
      jobGroup.append("circle")
        .attr("r", 0)
        .attr("fill", colorScale(job.automationRisk))
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .attr("class", "job-circle")
        .attr("opacity", 0.9);

      // Job label positioned outside
      const labelDistance = radius + 12;
      const labelX = Math.cos(angle) * labelDistance;
      const labelY = Math.sin(angle) * labelDistance;

      jobGroup.append("text")
        .attr("x", 0)
        .attr("y", labelY > 0 ? radius + 15 : -radius - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", "9px")
        .attr("font-weight", "500")
        .attr("fill", "var(--color-text-secondary)")
        .attr("opacity", 0)
        .attr("class", "job-label")
        .text(job.job);

      // Workers count inside bubble
      jobGroup.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", 4)
        .attr("font-size", "10px")
        .attr("font-weight", "600")
        .attr("fill", "white")
        .attr("opacity", 0)
        .attr("class", "worker-count")
        .text(`${(job.workers / 1000000).toFixed(1)}M`);
    });

    // Legend for color
    const legendColor = svg.append("g")
      .attr("transform", `translate(${width - 130}, 20)`);

    legendColor.append("text")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-text-muted)")
      .text("Automation Risk");

    const gradientWidth = 100;
    const gradientHeight = 10;

    const defs = svg.append("defs");
    const linearGradient = defs.append("linearGradient")
      .attr("id", "riskGradient")
      .attr("x1", "0%")
      .attr("x2", "100%");

    linearGradient.append("stop")
      .attr("offset", "0%")
      .attr("stop-color", colorScale(60));

    linearGradient.append("stop")
      .attr("offset", "100%")
      .attr("stop-color", colorScale(100));

    legendColor.append("rect")
      .attr("y", 8)
      .attr("width", gradientWidth)
      .attr("height", gradientHeight)
      .attr("fill", "url(#riskGradient)")
      .attr("rx", 2);

    legendColor.append("text")
      .attr("y", 30)
      .attr("font-size", "9px")
      .attr("fill", "var(--color-text-muted)")
      .text("60%");

    legendColor.append("text")
      .attr("x", gradientWidth)
      .attr("y", 30)
      .attr("text-anchor", "end")
      .attr("font-size", "9px")
      .attr("fill", "var(--color-text-muted)")
      .text("100%");

    // Size legend
    svg.append("text")
      .attr("x", 20)
      .attr("y", height - 20)
      .attr("font-size", "9px")
      .attr("fill", "var(--color-text-muted)")
      .text("Bubble size = Number of workers");

    // Animation
    ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top 70%",
      onEnter: () => {
        if (!hasAnimated) {
          setHasAnimated(true);

          // Animate connections
          g.selectAll(".connection")
            .transition()
            .delay((d, i) => i * 60)
            .duration(400)
            .attr("opacity", 0.5);

          // Animate bubbles
          automationData.forEach((job, i) => {
            g.select(`.job-${i} .job-circle`)
              .transition()
              .delay(200 + i * 80)
              .duration(500)
              .ease(d3.easeElasticOut.amplitude(1).period(0.6))
              .attr("r", sizeScale(job.workers));

            g.select(`.job-${i} .job-label`)
              .transition()
              .delay(500 + i * 80)
              .duration(300)
              .attr("opacity", 1);

            g.select(`.job-${i} .worker-count`)
              .transition()
              .delay(600 + i * 80)
              .duration(300)
              .attr("opacity", 1);
          });
        }
      }
    });

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, [hasAnimated]);

  // Update visualization when wage changes
  useEffect(() => {
    if (!hasAnimated) return;

    const svg = d3.select(svgRef.current);
    
    automationData.forEach((job, i) => {
      const isAtRisk = minWageLevel >= job.wageThreshold;
      
      svg.select(`.connection-${i}`)
        .transition()
        .duration(300)
        .attr("stroke", isAtRisk ? "var(--color-against-primary)" : "var(--color-border)")
        .attr("stroke-width", isAtRisk ? 3 : 1)
        .attr("stroke-dasharray", isAtRisk ? "none" : "4,4")
        .attr("opacity", isAtRisk ? 0.8 : 0.5);

      svg.select(`.job-${i} .job-circle`)
        .transition()
        .duration(300)
        .attr("stroke", isAtRisk ? "var(--color-against-primary)" : "white")
        .attr("stroke-width", isAtRisk ? 4 : 2);
    });
  }, [minWageLevel, hasAnimated]);

  const jobsAtRisk = automationData.filter(j => minWageLevel >= j.wageThreshold);
  const workersAtRisk = jobsAtRisk.reduce((sum, j) => sum + j.workers, 0);

  return (
    <div ref={containerRef} className="chart-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Wage slider control */}
      <div style={{ 
        width: '100%', 
        maxWidth: '380px', 
        marginBottom: '0.5rem',
        padding: '1rem',
        background: 'var(--color-bg-secondary)',
        borderRadius: 'var(--radius-lg)'
      }}>
        <label style={{ 
          display: 'block',
          fontSize: '0.85rem',
          fontWeight: '600',
          marginBottom: '0.5rem'
        }}>
          Simulate Minimum Wage Level
        </label>
        <input
          type="range"
          min="7.25"
          max="25"
          step="0.25"
          value={minWageLevel}
          onChange={(e) => setMinWageLevel(parseFloat(e.target.value))}
          style={{ width: '100%' }}
          className="slider"
        />
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--color-text-muted)',
          marginTop: '0.25rem'
        }}>
          <span>$7.25</span>
          <span style={{ 
            fontFamily: 'var(--font-mono)',
            fontSize: '1.25rem',
            fontWeight: '700',
            color: minWageLevel >= 15 ? 'var(--color-against-primary)' : 'var(--color-for-primary)'
          }}>
            ${minWageLevel.toFixed(2)}
          </span>
          <span>$25.00</span>
        </div>
        
        {/* Impact summary */}
        <div style={{
          marginTop: '0.75rem',
          padding: '0.5rem',
          background: jobsAtRisk.length > 0 ? 'var(--color-against-light)' : 'var(--color-for-light)',
          borderRadius: 'var(--radius-md)',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
            Jobs at Automation Risk
          </div>
          <div style={{ 
            fontSize: '1.25rem', 
            fontWeight: '700',
            color: jobsAtRisk.length > 0 ? 'var(--color-against-primary)' : 'var(--color-for-primary)'
          }}>
            {jobsAtRisk.length} categories ({(workersAtRisk / 1000000).toFixed(1)}M workers)
          </div>
        </div>
      </div>

      <svg ref={svgRef}></svg>

      {/* Hover detail */}
      {hoveredJob && (
        <div style={{
          position: 'absolute',
          bottom: '100px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--color-bg-card)',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          minWidth: '180px',
          textAlign: 'center',
          zIndex: 10
        }}>
          <div style={{ fontWeight: '600', marginBottom: '0.25rem', fontSize: '0.95rem' }}>{hoveredJob.job}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
            Workers: <strong>{(hoveredJob.workers / 1000000).toFixed(1)}M</strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
            Automation Risk: <strong style={{ color: hoveredJob.automationRisk > 85 ? 'var(--color-against-primary)' : 'inherit' }}>
              {hoveredJob.automationRisk}%
            </strong>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
            Wage Threshold: <strong>${hoveredJob.wageThreshold}/hr</strong>
          </div>
          <div style={{ 
            fontSize: '0.7rem', 
            color: minWageLevel >= hoveredJob.wageThreshold ? 'var(--color-against-primary)' : 'var(--color-for-primary)',
            marginTop: '0.25rem',
            fontWeight: '600'
          }}>
            {minWageLevel >= hoveredJob.wageThreshold 
              ? '⚠️ At automation risk'
              : '✓ Below threshold'
            }
          </div>
        </div>
      )}

      <div className="chart-insight insight-against" style={{ marginTop: '0.5rem' }}>
        <span className="insight-icon">🤖</span>
        <p>
          <strong>Interactive:</strong> Drag the slider to see how wage levels affect automation incentives. 
          At $15/hr, <strong>over 10 million jobs</strong> cross into the automation risk zone where 
          replacing workers with machines becomes cost-effective.
        </p>
      </div>
    </div>
  );
};

export default AutomationRisk;
