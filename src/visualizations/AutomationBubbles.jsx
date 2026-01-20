import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import './AutomationBubbles.css';

/**
 * AutomationBubbles - Interactive force-directed bubble visualization
 * Shows relationship between automation risk, wages, and employment
 * Multiple view modes: Overview, Wage Sort, Scatter, Split
 */

const AutomationBubbles = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const simulationRef = useRef(null);
  const nodesRef = useRef([]);
  const circlesRef = useRef(null);
  
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMode, setActiveMode] = useState('overview');
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });
  const [insight, setInsight] = useState({ title: 'Overview', text: 'Each bubble represents a job category. Size = number of workers, Color = automation risk (red = high risk).' });

  // Color scale: Green (low risk) -> Yellow -> Red (high risk)
  const colorScale = d3.scaleLinear()
    .domain([0, 0.5, 1])
    .range(["#22c55e", "#eab308", "#ef4444"]);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const csvData = await d3.csv('/data/automation_risk_data.csv');
        const parsed = csvData.map(d => ({
          occupation: d.occupation,
          automation_risk: +d.automation_risk,
          mean_hourly_wage: +d.mean_hourly_wage,
          national_employment: +d.national_employment,
          low_wage_flag: +d.low_wage_flag
        }));
        setData(parsed);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading automation data:', error);
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Initialize visualization
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height);

    svg.selectAll("*").remove();

    // Create groups
    const annotationGroup = svg.append("g").attr("class", "annotations");
    const axisGroup = svg.append("g").attr("class", "axis-group");
    const bubbleGroup = svg.append("g").attr("class", "bubbles");

    // Radius scale
    const maxEmployment = d3.max(data, d => d.national_employment);
    const radiusScale = d3.scaleSqrt()
      .domain([0, maxEmployment])
      .range([8, 50]);

    // Create nodes
    nodesRef.current = data.map(d => ({
      ...d,
      radius: radiusScale(d.national_employment),
      x: width / 2 + (Math.random() - 0.5) * 100,
      y: height / 2 + (Math.random() - 0.5) * 100
    }));

    // Create simulation
    simulationRef.current = d3.forceSimulation(nodesRef.current)
      .velocityDecay(0.25)
      .force("charge", d3.forceManyBody().strength(5))
      .force("collide", d3.forceCollide().radius(d => d.radius + 3).strength(0.8))
      .on("tick", () => {
        if (circlesRef.current) {
          circlesRef.current
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);
        }
      });

    // Drag behavior
    const drag = d3.drag()
      .on("start", function(event, d) {
        if (!event.active) simulationRef.current.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
        d3.select(this).raise().attr("stroke", "#1f2937").attr("stroke-width", 3);
      })
      .on("drag", function(event, d) {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", function(event, d) {
        if (!event.active) simulationRef.current.alphaTarget(0);
        // Release the node - let it spring back
        d.fx = null;
        d.fy = null;
        d3.select(this).attr("stroke", "#fff").attr("stroke-width", 2);
      });

    // Draw bubbles
    circlesRef.current = bubbleGroup.selectAll(".bubble")
      .data(nodesRef.current)
      .enter()
      .append("circle")
      .attr("class", "bubble")
      .attr("r", d => d.radius)
      .attr("fill", d => colorScale(d.automation_risk))
      .attr("stroke", "#fff")
      .attr("stroke-width", 2)
      .attr("opacity", 0.9)
      .style("cursor", "grab")
      .call(drag)
      .on("mouseenter", function(event, d) {
        if (!d.fx) { // Only change stroke if not being dragged
          d3.select(this)
            .attr("stroke", "#1f2937")
            .attr("stroke-width", 3);
        }
        
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          data: d
        });
      })
      .on("mouseleave", function(event, d) {
        if (!d.fx) { // Only reset stroke if not being dragged
          d3.select(this)
            .attr("stroke", "#fff")
            .attr("stroke-width", 2);
        }
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      });

    // Initial mode
    applyMode('overview', width, height, svg);

    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
      }
    };
  }, [data]);

  // Apply mode changes
  const applyMode = useCallback((mode, width, height, svg) => {
    if (!simulationRef.current || !svg) return;

    const simulation = simulationRef.current;
    const annotationGroup = svg.select(".annotations");
    const axisGroup = svg.select(".axis-group");

    // Clear annotations and axes
    annotationGroup.selectAll("*").remove();
    axisGroup.selectAll("*").remove();

    switch (mode) {
      case 'overview':
        simulation.force("x", d3.forceX(width / 2).strength(0.05));
        simulation.force("y", d3.forceY(height / 2).strength(0.05));
        
        annotationGroup.append("text")
          .attr("x", width / 2)
          .attr("y", 30)
          .attr("text-anchor", "middle")
          .attr("fill", "#4b5563")
          .attr("font-size", "14px")
          .attr("font-weight", "600")
          .text("Each bubble = One Job Category");
        
        annotationGroup.append("text")
          .attr("x", width / 2)
          .attr("y", 50)
          .attr("text-anchor", "middle")
          .attr("fill", "#9ca3af")
          .attr("font-size", "12px")
          .text("Size = Workers, Color = Automation Risk");

        setInsight({
          title: 'Overview',
          text: 'Jobs are clustered to show relative workforce sizes. Notice how many large bubbles are red (high automation risk) - these represent millions of workers in vulnerable occupations.'
        });
        break;

      case 'wage':
        const xWageScale = d3.scaleLinear()
          .domain([0, 100])
          .range([60, width - 40]);

        simulation.force("x", d3.forceX(d => xWageScale(d.mean_hourly_wage)).strength(0.12));
        simulation.force("y", d3.forceY(height / 2).strength(0.05));

        // Draw axis
        const wageAxis = d3.axisBottom(xWageScale).ticks(5).tickFormat(d => `$${d}`);
        axisGroup.append("g")
          .attr("transform", `translate(0, ${height - 40})`)
          .call(wageAxis)
          .selectAll("text")
          .attr("fill", "#6b7280");

        axisGroup.append("text")
          .attr("x", width / 2)
          .attr("y", height - 10)
          .attr("text-anchor", "middle")
          .attr("fill", "#6b7280")
          .attr("font-size", "12px")
          .text("Hourly Wage ($)");

        annotationGroup.append("text")
          .attr("x", 70)
          .attr("y", 35)
          .attr("fill", "#ef4444")
          .attr("font-size", "12px")
          .text("← Lower Wages");

        annotationGroup.append("text")
          .attr("x", width - 70)
          .attr("y", 35)
          .attr("text-anchor", "end")
          .attr("fill", "#22c55e")
          .attr("font-size", "12px")
          .text("Higher Wages →");

        setInsight({
          title: 'Wage Distribution',
          text: 'Jobs sorted by hourly wage. High-paying jobs (right) tend to be green (safer), while low-paying jobs (left) cluster red. The correlation is stark.'
        });
        break;

      case 'scatter':
        const xScatterScale = d3.scaleLinear()
          .domain([0, 100])
          .range([70, width - 50]);
        
        const yRiskScale = d3.scaleLinear()
          .domain([0, 1])
          .range([height - 60, 80]);

        simulation.force("x", d3.forceX(d => xScatterScale(d.mean_hourly_wage)).strength(0.12));
        simulation.force("y", d3.forceY(d => yRiskScale(d.automation_risk)).strength(0.12));

        // X axis
        const scatterXAxis = d3.axisBottom(xScatterScale).ticks(5).tickFormat(d => `$${d}`);
        axisGroup.append("g")
          .attr("transform", `translate(0, ${height - 50})`)
          .call(scatterXAxis)
          .selectAll("text")
          .attr("fill", "#6b7280");

        // Y axis
        axisGroup.append("line")
          .attr("x1", 60)
          .attr("y1", 80)
          .attr("x2", 60)
          .attr("y2", height - 50)
          .attr("stroke", "#e5e7eb");

        axisGroup.append("text")
          .attr("transform", "rotate(-90)")
          .attr("x", -height / 2)
          .attr("y", 18)
          .attr("text-anchor", "middle")
          .attr("fill", "#6b7280")
          .attr("font-size", "11px")
          .text("Automation Risk");

        annotationGroup.append("text")
          .attr("x", 80)
          .attr("y", 100)
          .attr("fill", "#ef4444")
          .attr("font-size", "11px")
          .attr("font-weight", "600")
          .text("⚠️ Danger Zone");

        annotationGroup.append("text")
          .attr("x", width - 70)
          .attr("y", height - 80)
          .attr("text-anchor", "end")
          .attr("fill", "#22c55e")
          .attr("font-size", "11px")
          .attr("font-weight", "600")
          .text("🛡️ Safe Zone");

        setInsight({
          title: 'Risk vs. Wage',
          text: 'A clear negative correlation: lower wages = higher automation risk. The upper-left "Danger Zone" contains millions of workers in low-wage, high-risk jobs.'
        });
        break;

      case 'split':
        const centerL = width * 0.28;
        const centerR = width * 0.72;

        simulation.force("x", d3.forceX(d => d.low_wage_flag === 1 ? centerL : centerR).strength(0.12));
        simulation.force("y", d3.forceY(height / 2).strength(0.05));

        // Divider line
        axisGroup.append("line")
          .attr("x1", width / 2)
          .attr("y1", 60)
          .attr("x2", width / 2)
          .attr("y2", height - 40)
          .attr("stroke", "#d1d5db")
          .attr("stroke-width", 2)
          .attr("stroke-dasharray", "8,4");

        annotationGroup.append("text")
          .attr("x", centerL)
          .attr("y", 35)
          .attr("text-anchor", "middle")
          .attr("fill", "#ef4444")
          .attr("font-size", "14px")
          .attr("font-weight", "700")
          .text("Low Wage Jobs (≤$15)");

        annotationGroup.append("text")
          .attr("x", centerL)
          .attr("y", 55)
          .attr("text-anchor", "middle")
          .attr("fill", "#6b7280")
          .attr("font-size", "11px")
          .text("Mostly High Risk");

        annotationGroup.append("text")
          .attr("x", centerR)
          .attr("y", 35)
          .attr("text-anchor", "middle")
          .attr("fill", "#22c55e")
          .attr("font-size", "14px")
          .attr("font-weight", "700")
          .text("Higher Wage Jobs (>$15)");

        annotationGroup.append("text")
          .attr("x", centerR)
          .attr("y", 55)
          .attr("text-anchor", "middle")
          .attr("fill", "#6b7280")
          .attr("font-size", "11px")
          .text("Mixed/Lower Risk");

        setInsight({
          title: 'The Wage Gap',
          text: 'Splitting at $15/hr reveals a stark divide. The low-wage cluster is dominated by red (high-risk) bubbles - these workers face the double threat of low pay AND automation.'
        });
        break;
    }

    simulation.alpha(0.6).restart();
  }, []);

  // Handle mode change
  const handleModeChange = (mode) => {
    setActiveMode(mode);
    if (svgRef.current && containerRef.current) {
      const width = containerRef.current.clientWidth;
      const height = 450;
      const svg = d3.select(svgRef.current);
      applyMode(mode, width, height, svg);
    }
  };

  if (isLoading) {
    return <div className="ab-loading">Loading data...</div>;
  }

  return (
    <div ref={containerRef} className="ab-container">
      {/* Controls */}
      <div className="ab-controls">
        <button 
          className={activeMode === 'overview' ? 'active' : ''} 
          onClick={() => handleModeChange('overview')}
        >
          All Jobs
        </button>
        <button 
          className={activeMode === 'wage' ? 'active' : ''} 
          onClick={() => handleModeChange('wage')}
        >
          Sort by Wage
        </button>
        <button 
          className={activeMode === 'scatter' ? 'active' : ''} 
          onClick={() => handleModeChange('scatter')}
        >
          Risk vs. Wage
        </button>
        <button 
          className={activeMode === 'split' ? 'active' : ''} 
          onClick={() => handleModeChange('split')}
        >
          The Wage Gap
        </button>
        <span className="ab-drag-hint">✋ Drag bubbles to explore!</span>
      </div>

      {/* Chart */}
      <div className="ab-chart-area">
        <svg ref={svgRef}></svg>

        {/* Legend */}
        <div className="ab-legend">
          <div className="ab-legend-section">
            <span className="ab-legend-title">Risk:</span>
            <div className="ab-gradient"></div>
            <div className="ab-gradient-labels">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>
          <div className="ab-legend-section">
            <div className="ab-size-legend">
              <div className="ab-circle-sm"></div>
              <div className="ab-circle-lg"></div>
              <span>= Workers</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div 
          className="ab-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="ab-tooltip-title">{tooltip.data.occupation}</div>
          <div className="ab-tooltip-row">
            <span>Hourly Wage:</span>
            <strong>${tooltip.data.mean_hourly_wage.toFixed(2)}</strong>
          </div>
          <div className="ab-tooltip-row">
            <span>Workers:</span>
            <strong>{d3.format(",")(tooltip.data.national_employment)}</strong>
          </div>
          <div className="ab-tooltip-row">
            <span>Risk Score:</span>
            <strong className={tooltip.data.automation_risk > 0.7 ? 'high-risk' : ''}>
              {Math.round(tooltip.data.automation_risk * 100)}%
            </strong>
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="ab-insights">
        <div className="ab-insight-title">{insight.title}</div>
        <p>{insight.text}</p>
      </div>
    </div>
  );
};

export default AutomationBubbles;
