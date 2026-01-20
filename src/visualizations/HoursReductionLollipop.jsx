import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

/**
 * HoursReductionLollipop - "The Weight of Wages" visualization
 * Shows how minimum wage increases correlate with changes in working hours
 * Data loaded from CSV file
 * Static visualization with scroll-triggered animation
 */
const HoursReductionLollipop = () => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });

  // Load data from CSV
  useEffect(() => {
    const loadData = async () => {
      try {
        const csvData = await d3.csv('/data/wage_data.csv');
        
        // Parse data
        const parsedData = csvData.map(d => ({
          region: d.region,
          wageInc: +d.wageInc,
          hoursChange: +d.hoursChange
        }));
        
        setData(parsedData);
        setIsLoading(false);
        console.log(`HoursReductionLollipop: Loaded ${parsedData.length} rows from CSV`);
      } catch (error) {
        console.error('Error loading wage data:', error);
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Set up Intersection Observer for scroll-triggered animation
  useEffect(() => {
    if (!containerRef.current || hasAnimated) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
          }
        });
      },
      {
        root: null,
        rootMargin: '-20% 0px -20% 0px',
        threshold: 0,
      }
    );

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [hasAnimated]);

  // Draw chart when data is loaded
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return;

    const container = containerRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Dimensions - use full container width
    const margin = { top: 40, right: 40, bottom: 60, left: 70 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 480 - margin.top - margin.bottom;

    svg
      .attr("width", container.clientWidth)
      .attr("height", 480);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain([0, 45])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([-12, 4])
      .range([height, 0]);

    // Color Scale
    const colorScale = d3.scaleOrdinal()
      .domain(["Seattle", "Ireland"])
      .range(["#e74c3c", "#3498db"]);

    // Jitter logic to prevent overlapping points
    const jitterMap = {};
    data.forEach(d => {
      const key = d.wageInc;
      if (!jitterMap[key]) jitterMap[key] = 0;
      jitterMap[key]++;
    });

    const currentCount = {};
    const jitteredData = data.map(d => {
      const key = d.wageInc;
      if (!currentCount[key]) currentCount[key] = 0;
      
      const count = jitterMap[key];
      const index = currentCount[key];
      
      let spread = 0;
      if (count > 1) {
        spread = (index - (count - 1) / 2) * 2.5;
      }
      
      currentCount[key]++;
      return { ...d, xJitter: d.wageInc + spread };
    });

    // 1. Grid lines
    const gridGroup = g.append("g")
      .attr("class", "grid-line");

    const yTicks = yScale.ticks();
    gridGroup.selectAll("line")
      .data(yTicks)
      .enter()
      .append("line")
      .attr("x1", 0)
      .attr("x2", width)
      .attr("y1", d => yScale(d))
      .attr("y2", d => yScale(d))
      .style("stroke", "#e0e0e0")
      .style("stroke-opacity", 0.5)
      .style("shape-rendering", "crispEdges");

    // 2. Axes
    // X-Axis (baseline at Y=0)
    const xAxis = d3.axisBottom(xScale)
      .tickFormat(d => d + "%")
      .tickSizeOuter(0);

    g.append("g")
      .attr("class", "axis axis-x baseline")
      .attr("transform", `translate(0,${yScale(0)})`)
      .call(xAxis)
      .selectAll("path, line")
      .style("stroke", "#333")
      .style("stroke-width", 1.5)
      .style("shape-rendering", "crispEdges");

    // Y-Axis
    const yAxis = d3.axisLeft(yScale)
      .tickFormat(d => (d > 0 ? "+" : "") + d + "%")
      .tickSize(0)
      .tickPadding(10)
      .tickSizeOuter(0);

    g.append("g")
      .attr("class", "axis axis-y")
      .call(yAxis);

    // Axis Labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("x", width / 2)
      .attr("y", height + 45)
      .style("text-anchor", "middle")
      .style("font-size", "12px")
      .style("fill", "#7f8c8d")
      .style("font-weight", "600")
      .text("Statutory Minimum Wage Increase (%)");

    g.append("text")
      .attr("class", "axis-label")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .style("text-anchor", "middle")
      .style("font-size", "12px")
      .style("fill", "#7f8c8d")
      .style("font-weight", "600")
      .text("Change in Hours Worked (%)");

    // 3. Connector lines (stems) - start at baseline
    const stems = g.selectAll(".connector-line")
      .data(jitteredData)
      .enter()
      .append("line")
      .attr("class", "connector-line")
      .attr("x1", d => xScale(d.xJitter))
      .attr("x2", d => xScale(d.xJitter))
      .attr("y1", yScale(0))
      .attr("y2", yScale(0))
      .style("stroke", "#95a5a6")
      .style("stroke-width", 1.5)
      .style("shape-rendering", "crispEdges");

    // 4. Data points - start at baseline with r=0
    const dots = g.selectAll(".data-point")
      .data(jitteredData)
      .enter()
      .append("circle")
      .attr("class", "data-point")
      .attr("cx", d => xScale(d.xJitter))
      .attr("cy", yScale(0))
      .attr("r", 0)
      .attr("fill", d => colorScale(d.region))
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .style("filter", "drop-shadow(0px 2px 3px rgba(0,0,0,0.2))");

    // Add mouse events for tooltips
    dots.on("mouseenter", function(event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("r", 10)
          .attr("stroke", "#333");
        
        const rect = container.getBoundingClientRect();
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          data: d
        });
      })
      .on("mousemove", function(event) {
        const rect = container.getBoundingClientRect();
        setTooltip(prev => ({
          ...prev,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top
        }));
      })
      .on("mouseleave", function() {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("r", 7)
          .attr("stroke", "white");
        
        setTooltip({ visible: false, x: 0, y: 0, data: null });
      });

    // 5. Legend
    const legend = svg.append("g")
      .attr("transform", `translate(${margin.left + width / 2 - 80}, 20)`);

    const locations = ["Seattle", "Ireland"];
    locations.forEach((loc, i) => {
      const legendItem = legend.append("g")
        .attr("transform", `translate(${i * 120}, 0)`);
      
      legendItem.append("circle")
        .attr("cx", 0)
        .attr("cy", 0)
        .attr("r", 6)
        .attr("fill", colorScale(loc));

      legendItem.append("text")
        .attr("x", 12)
        .attr("y", 4)
        .style("font-size", "13px")
        .style("fill", "#555")
        .text(loc);
    });

    // Animate when hasAnimated becomes true
    if (hasAnimated) {
      stems.transition()
        .duration(1000)
        .delay((d, i) => i * 100)
        .attr("y2", d => yScale(d.hoursChange));

      dots.transition()
        .duration(1000)
        .delay((d, i) => i * 100)
        .attr("cy", d => yScale(d.hoursChange))
        .attr("r", 7);
    }

  }, [data, hasAnimated]);

  if (isLoading) {
    return (
      <div ref={containerRef} className="chart-container lollipop-chart" style={{ width: '100%', minHeight: '500px' }}>
        <div className="loading-message">Loading data...</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="chart-container lollipop-chart" style={{ width: '100%', position: 'relative' }}>
      <svg ref={svgRef} style={{ width: '100%', display: 'block' }}></svg>
      
      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div 
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y - 80,
            transform: 'translateX(-50%)',
            position: 'absolute',
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            border: '1px solid #ddd',
            borderRadius: '8px',
            padding: '12px 16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            pointerEvents: 'none',
            fontSize: '0.9em',
            zIndex: 1000,
            minWidth: '160px'
          }}
        >
          <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '1.1em', color: tooltip.data.region === 'Seattle' ? '#e74c3c' : '#3498db' }}>
            {tooltip.data.region}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ color: '#666' }}>Wage Increase:</span>
            <strong style={{ marginLeft: '10px' }}>{tooltip.data.wageInc}%</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#666' }}>Hours Change:</span>
            <strong style={{ marginLeft: '10px', color: tooltip.data.hoursChange < 0 ? '#e74c3c' : '#27ae60' }}>
              {tooltip.data.hoursChange > 0 ? '+' : ''}{tooltip.data.hoursChange}%
            </strong>
          </div>
        </div>
      )}

      {/* Insight callout */}
      <div className="chart-insight insight-against">
        <span className="insight-icon">⚠️</span>
        <p>
          Research from Seattle and Ireland shows that larger minimum wage increases 
          tend to correlate with <strong>reduced working hours</strong> for low-wage workers, 
          potentially offsetting some or all of the intended wage gains.
        </p>
      </div>
    </div>
  );
};

export default HoursReductionLollipop;
