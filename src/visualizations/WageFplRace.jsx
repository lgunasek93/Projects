import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

/**
 * WageFplRace - Animated bar race showing MW annual income vs FPL over time
 * Uses D3 v7 for all animations
 * Loads data from CSV file
 
 */
const WageFplRace = ({ currentStep = 0 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [raceData, setRaceData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const prevStepRef = useRef(currentStep);

  // Load data from CSV
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await d3.csv('/data/minimum_wage_cpi_fpl_analysis.csv');
        
        // Transform and filter data (1980-2024)
        const transformedData = data
          .filter(d => +d.Year >= 1980)
          .map(d => ({
            year: +d.Year,
            minWage: +d['Minimum_Wage_$/hr'],
            fpl: +d['FPL_Individual_Threshold_$'],
            mwAnnual: +d['Minimum_Wage_$/hr'] * 40 * 52,
            ratio: ((+d['Minimum_Wage_$/hr'] * 40 * 52) / +d['FPL_Individual_Threshold_$'] * 100).toFixed(0)
          }));
        
        setRaceData(transformedData);
        setIsLoading(false);
        console.log(`WageFplRace: Loaded ${transformedData.length} rows from CSV`);
      } catch (error) {
        console.error('Error loading wage/FPL data:', error);
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Handle resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const { width, height } = container.getBoundingClientRect();
      setDimensions({ width, height: Math.min(height, 500) });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Draw chart - runs when dimensions OR currentStep changes
  useEffect(() => {
    if (!svgRef.current || dimensions.width === 0 || raceData.length === 0) return;

    // Compute step config directly here
    const configs = {
      0: { endYear: 1980, showInsight: false, insightText: "" },
      1: { endYear: 1997, showInsight: true, insightText: "When wages rise, FPL rises too" },
      2: { endYear: 2009, showInsight: true, insightText: "Last federal wage increase: 2009" },
      3: { endYear: 2024, showInsight: true, insightText: "FPL keeps rising, wages frozen" },
      4: { endYear: 2024, showInsight: true, insightText: "MW income: 154% → 100% of FPL" },
    };
    const stepConfig = configs[Math.min(currentStep, 4)] || configs[0];
    
    console.log(`WageFplRace rendering step ${currentStep}, endYear: ${stepConfig.endYear}`);
    prevStepRef.current = currentStep;

    const svg = d3.select(svgRef.current);
    const margin = { top: 60, right: 40, bottom: 80, left: 60 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    // Clear previous
    svg.selectAll("*").remove();

    svg
      .attr("width", dimensions.width)
      .attr("height", dimensions.height);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Filter data based on current step
    const visibleData = raceData.filter(d => d.year <= stepConfig.endYear);
    
    // Scales
    const xScale = d3.scaleBand()
      .domain(raceData.map(d => d.year))
      .range([0, width])
      .padding(0.3);

    const maxValue = Math.max(
      d3.max(raceData, d => d.mwAnnual),
      d3.max(raceData, d => d.fpl)
    ) * 1.1;

    const yScale = d3.scaleLinear()
      .domain([0, maxValue])
      .range([height, 0]);

    // Grid lines
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale)
        .tickSize(-width)
        .tickFormat("")
        .ticks(6)
      )
      .selectAll("line")
      .attr("stroke", "#e2e8f0")
      .attr("stroke-opacity", 0.7);

    g.selectAll(".grid .domain").remove();

    // X Axis - show only certain years
    const xAxisYears = [1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024];
    const xAxis = g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickValues(xAxisYears)
        .tickFormat(d3.format("d"))
      );

    xAxis.selectAll("text")
      .attr("fill", "#64748b")
      .attr("font-size", "11px")
      .attr("transform", "rotate(-45)")
      .attr("text-anchor", "end")
      .attr("dx", "-0.5em")
      .attr("dy", "0.5em");

    xAxis.selectAll("line, path").attr("stroke", "#cbd5e1");

    // Y Axis
    const yAxis = g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScale)
        .tickFormat(d => `$${(d/1000).toFixed(0)}k`)
        .ticks(6)
      );

    yAxis.selectAll("text").attr("fill", "#64748b").attr("font-size", "11px");
    yAxis.selectAll("line, path").attr("stroke", "#cbd5e1");

    // Y Axis label
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -45)
      .attr("text-anchor", "middle")
      .attr("fill", "#64748b")
      .attr("font-size", "12px")
      .text("Annual Amount ($)");

    // Title
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 25)
      .attr("font-family", "var(--font-display)")
      .attr("font-size", "18px")
      .attr("font-weight", "700")
      .attr("fill", "#1e293b")
      .text("The Race: Minimum Wage Income vs Federal Poverty Level");

    // Subtitle with current year
    const currentYearData = visibleData[visibleData.length - 1];
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 45)
      .attr("font-size", "13px")
      .attr("fill", "#64748b")
      .text(`Year: ${currentYearData?.year || 1980}`);

    // Draw bars for MW Annual Income
    const barWidth = xScale.bandwidth() / 2 - 2;

    // MW Income bars (green)
    g.selectAll(".bar-mw")
      .data(visibleData)
      .enter()
      .append("rect")
      .attr("class", "bar-mw")
      .attr("x", d => xScale(d.year))
      .attr("y", height)
      .attr("width", barWidth)
      .attr("height", 0)
      .attr("fill", "#22c55e")
      .attr("rx", 2)
      .transition()
      .duration(800)
      .delay((d, i) => i * 15)
      .attr("y", d => yScale(d.mwAnnual))
      .attr("height", d => height - yScale(d.mwAnnual));

    // FPL bars (red/orange)
    g.selectAll(".bar-fpl")
      .data(visibleData)
      .enter()
      .append("rect")
      .attr("class", "bar-fpl")
      .attr("x", d => xScale(d.year) + barWidth + 4)
      .attr("y", height)
      .attr("width", barWidth)
      .attr("height", 0)
      .attr("fill", "#f97316")
      .attr("rx", 2)
      .transition()
      .duration(800)
      .delay((d, i) => i * 15 + 100)
      .attr("y", d => yScale(d.fpl))
      .attr("height", d => height - yScale(d.fpl));

    // Highlight the last data point
    if (currentYearData && currentStep >= 1) {
      const highlightX = xScale(currentYearData.year);
      
      // Highlight box
      g.append("rect")
        .attr("x", highlightX - 5)
        .attr("y", Math.min(yScale(currentYearData.mwAnnual), yScale(currentYearData.fpl)) - 10)
        .attr("width", xScale.bandwidth() + 10)
        .attr("height", height - Math.min(yScale(currentYearData.mwAnnual), yScale(currentYearData.fpl)) + 15)
        .attr("fill", "none")
        .attr("stroke", "#3b82f6")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "4,2")
        .attr("rx", 4)
        .attr("opacity", 0)
        .transition()
        .delay(800)
        .duration(500)
        .attr("opacity", 1);

      // Ratio annotation
      g.append("text")
        .attr("x", highlightX + xScale.bandwidth() / 2)
        .attr("y", yScale(Math.max(currentYearData.mwAnnual, currentYearData.fpl)) - 20)
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "600")
        .attr("fill", "#3b82f6")
        .attr("opacity", 0)
        .text(`${currentYearData.ratio}% of FPL`)
        .transition()
        .delay(1000)
        .duration(500)
        .attr("opacity", 1);
    }

    // Legend
    const legend = g.append("g")
      .attr("transform", `translate(${width - 180}, -30)`);

    // MW legend
    legend.append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", 16)
      .attr("height", 16)
      .attr("fill", "#22c55e")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 22)
      .attr("y", 12)
      .attr("font-size", "11px")
      .attr("fill", "#475569")
      .text("MW Annual Income");

    // FPL legend
    legend.append("rect")
      .attr("x", 130)
      .attr("y", 0)
      .attr("width", 16)
      .attr("height", 16)
      .attr("fill", "#f97316")
      .attr("rx", 2);

    legend.append("text")
      .attr("x", 152)
      .attr("y", 12)
      .attr("font-size", "11px")
      .attr("fill", "#475569")
      .text("FPL");

    // Insight box
    if (stepConfig.showInsight && stepConfig.insightText) {
      const insightG = g.append("g")
        .attr("transform", `translate(${width / 2}, ${height + 55})`);

      insightG.append("rect")
        .attr("x", -150)
        .attr("y", -15)
        .attr("width", 300)
        .attr("height", 30)
        .attr("fill", "#eff6ff")
        .attr("stroke", "#3b82f6")
        .attr("stroke-width", 1)
        .attr("rx", 6)
        .attr("opacity", 0)
        .transition()
        .delay(1200)
        .duration(500)
        .attr("opacity", 1);

      insightG.append("text")
        .attr("x", 0)
        .attr("y", 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "600")
        .attr("fill", "#1e40af")
        .attr("opacity", 0)
        .text(stepConfig.insightText)
        .transition()
        .delay(1300)
        .duration(500)
        .attr("opacity", 1);
    }

  }, [dimensions, currentStep, raceData]);

  if (isLoading) {
    return (
      <div ref={containerRef} className="chart-container scrolly-chart">
        <div className="loading-message">Loading data...</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="chart-container scrolly-chart">
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default WageFplRace;
