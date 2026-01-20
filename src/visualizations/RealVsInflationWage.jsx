import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

/**
 * RealVsInflationWage - Animated line chart showing nominal vs real minimum wage
 * Responds to currentStep prop to progressively reveal the chart
 * Loads data from CSV file

 */
const RealVsInflationWage = ({ currentStep = 0 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [wageData, setWageData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from CSV
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await d3.csv('/data/minimum_wage_1938_2025_nominal_and_2025dollars.csv');
        
        // Transform data
        const transformedData = data.map(d => ({
          year: +d.Year,
          nominal: +d.Unadjusted_Minimum_Wage_Current_Dollars,
          real: +d.Adjusted_Minimum_Wage_2025_Dollars
        }));
        
        setWageData(transformedData);
        setIsLoading(false);
        console.log(`RealVsInflationWage: Loaded ${transformedData.length} rows from CSV`);
      } catch (error) {
        console.error('Error loading wage data:', error);
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Find peak year for reference (computed from loaded data)
  const peakYear = useMemo(() => {
    if (wageData.length === 0) return null;
    return wageData.reduce((max, d) => d.real > max.real ? d : max, wageData[0]);
  }, [wageData]);

  // Define which data points to show at each step
  const stepData = useMemo(() => {
    if (wageData.length === 0) {
      return { nominal: [], real: [], showGap: false, annotation: null };
    }
    
    const steps = {
      0: { nominal: [], real: [], showGap: false, annotation: null },
      1: { 
        nominal: wageData.filter(d => d.year <= 1968), 
        real: [], 
        showGap: false,
        annotation: null 
      },
      2: { 
        nominal: wageData.filter(d => d.year <= 1968), 
        real: wageData.filter(d => d.year <= 1968), 
        showGap: false,
        annotation: { year: 1968, text: `Peak: $${peakYear?.real.toFixed(2) || '15.81'}`, type: "peak" }
      },
      3: { 
        nominal: wageData.filter(d => d.year <= 1997), 
        real: wageData.filter(d => d.year <= 1997), 
        showGap: false,
        annotation: null
      },
      4: { 
        nominal: wageData, 
        real: wageData, 
        showGap: false,
        annotation: { year: 2009, text: "Last increase", type: "last" }
      },
      5: { 
        nominal: wageData, 
        real: wageData, 
        showGap: true,
        annotation: { year: 2025, text: "-54% purchasing power", type: "gap" }
      },
    };
    return steps[Math.min(currentStep, 5)] || steps[0];
  }, [currentStep, wageData, peakYear]);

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

  // Draw/update chart
  useEffect(() => {
    if (!svgRef.current || dimensions.width === 0 || wageData.length === 0) return;

    const svg = d3.select(svgRef.current);
    const margin = { top: 50, right: 120, bottom: 60, left: 70 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    // Clear previous content
    svg.selectAll("*").remove();

    // Set SVG dimensions
    svg
      .attr("width", dimensions.width)
      .attr("height", dimensions.height);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales - always use full data extent for consistent axes
    const xScale = d3.scaleLinear()
      .domain([1938, 2025])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, 18])
      .range([height, 0]);

    // Grid lines
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale)
        .tickSize(-width)
        .tickFormat("")
        .ticks(9)
      )
      .selectAll("line")
      .attr("stroke", "var(--color-border)")
      .attr("stroke-opacity", 0.5)
      .attr("stroke-dasharray", "2,2");

    g.selectAll(".grid .domain").remove();

    // Draw axes
    const xAxis = g.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale)
        .tickFormat(d3.format("d"))
        .tickValues([1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2025])
      );

    const yAxis = g.append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(yScale)
        .tickFormat(d => `$${d}`)
        .ticks(9)
      );

    // Style axes
    xAxis.selectAll("text").attr("fill", "var(--color-text-secondary)");
    yAxis.selectAll("text").attr("fill", "var(--color-text-secondary)");
    xAxis.selectAll("line, path").attr("stroke", "var(--color-border-dark)");
    yAxis.selectAll("line, path").attr("stroke", "var(--color-border-dark)");

    // Axis labels
    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + 45)
      .attr("fill", "var(--color-text-secondary)")
      .attr("font-size", "13px")
      .text("Year");

    g.append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .attr("fill", "var(--color-text-secondary)")
      .attr("font-size", "13px")
      .text("Hourly Wage ($)");

    // Title
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 25)
      .attr("font-family", "var(--font-display)")
      .attr("font-size", "18px")
      .attr("font-weight", "700")
      .attr("fill", "var(--color-text-primary)")
      .text("Federal Minimum Wage: Nominal vs Real Value");

    // Line generators
    const lineNominal = d3.line()
      .x(d => xScale(d.year))
      .y(d => yScale(d.nominal))
      .curve(d3.curveMonotoneX);

    const lineReal = d3.line()
      .x(d => xScale(d.year))
      .y(d => yScale(d.real))
      .curve(d3.curveMonotoneX);

    // Area between lines for gap visualization
    if (stepData.showGap && stepData.nominal.length > 0) {
      const area = d3.area()
        .x(d => xScale(d.year))
        .y0(d => yScale(d.nominal))
        .y1(d => yScale(d.real))
        .curve(d3.curveMonotoneX);

      g.append("path")
        .datum(wageData.filter(d => d.year >= 1968))
        .attr("fill", "var(--color-against-primary)")
        .attr("opacity", 0)
        .attr("d", area)
        .transition()
        .duration(800)
        .attr("opacity", 0.15);
    }

    // Draw nominal wage line
    if (stepData.nominal.length > 0) {
      const nominalPath = g.append("path")
        .datum(stepData.nominal)
        .attr("fill", "none")
        .attr("stroke", "var(--color-text-muted)")
        .attr("stroke-width", 2.5)
        .attr("stroke-dasharray", "6,4")
        .attr("d", lineNominal);

      // Animate the line drawing
      const nominalLength = nominalPath.node().getTotalLength();
      nominalPath
        .attr("stroke-dasharray", nominalLength)
        .attr("stroke-dashoffset", nominalLength)
        .transition()
        .duration(1500)
        .ease(d3.easeCubicInOut)
        .attr("stroke-dashoffset", 0)
        .on("end", function() {
          d3.select(this).attr("stroke-dasharray", "6,4");
        });

      // Dots for nominal (only key years to avoid clutter)
      const keyYearsNominal = stepData.nominal.filter(d => 
        [1938, 1950, 1961, 1968, 1978, 1991, 1997, 2007, 2009, 2025].includes(d.year)
      );
      g.selectAll(".dot-nominal")
        .data(keyYearsNominal)
        .enter()
        .append("circle")
        .attr("class", "dot-nominal")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.nominal))
        .attr("r", 0)
        .attr("fill", "var(--color-text-muted)")
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .transition()
        .delay((d, i) => 1000 + i * 50)
        .duration(300)
        .attr("r", 4);
    }

    // Draw real (inflation-adjusted) wage line
    if (stepData.real.length > 0) {
      const realPath = g.append("path")
        .datum(stepData.real)
        .attr("fill", "none")
        .attr("stroke", "var(--color-for-primary)")
        .attr("stroke-width", 3)
        .attr("d", lineReal);

      // Animate the line drawing
      const realLength = realPath.node().getTotalLength();
      realPath
        .attr("stroke-dasharray", realLength)
        .attr("stroke-dashoffset", realLength)
        .transition()
        .duration(1500)
        .ease(d3.easeCubicInOut)
        .attr("stroke-dashoffset", 0)
        .on("end", function() {
          d3.select(this).attr("stroke-dasharray", "none");
        });

      // Dots for real wage (only key years)
      const keyYearsReal = stepData.real.filter(d => 
        [1938, 1950, 1961, 1968, 1978, 1991, 1997, 2007, 2009, 2025].includes(d.year)
      );
      g.selectAll(".dot-real")
        .data(keyYearsReal)
        .enter()
        .append("circle")
        .attr("class", "dot-real")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.real))
        .attr("r", 0)
        .attr("fill", "var(--color-for-primary)")
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .transition()
        .delay((d, i) => 1200 + i * 50)
        .duration(300)
        .attr("r", 5);
    }

    // Annotation
    if (stepData.annotation) {
      const ann = stepData.annotation;
      const dataPoint = wageData.find(d => d.year === ann.year);
      if (dataPoint) {
        const x = xScale(ann.year);
        const y = yScale(dataPoint.real);

        // Annotation line
        g.append("line")
          .attr("x1", x)
          .attr("x2", x)
          .attr("y1", y - 10)
          .attr("y2", y - 50)
          .attr("stroke", ann.type === "gap" ? "var(--color-against-primary)" : "var(--color-for-primary)")
          .attr("stroke-width", 2)
          .attr("stroke-dasharray", "4,2")
          .attr("opacity", 0)
          .transition()
          .delay(1800)
          .duration(500)
          .attr("opacity", 1);

        // Annotation text
        g.append("text")
          .attr("x", x)
          .attr("y", y - 58)
          .attr("text-anchor", "middle")
          .attr("font-size", "12px")
          .attr("font-weight", "600")
          .attr("fill", ann.type === "gap" ? "var(--color-against-primary)" : "var(--color-for-primary)")
          .attr("opacity", 0)
          .text(ann.text)
          .transition()
          .delay(2000)
          .duration(500)
          .attr("opacity", 1);

        // Highlight circle
        g.append("circle")
          .attr("cx", x)
          .attr("cy", y)
          .attr("r", 0)
          .attr("fill", "none")
          .attr("stroke", ann.type === "gap" ? "var(--color-against-primary)" : "var(--color-for-primary)")
          .attr("stroke-width", 3)
          .transition()
          .delay(1600)
          .duration(500)
          .attr("r", 12);
      }
    }

    // Legend
    const legend = g.append("g")
      .attr("transform", `translate(${width - 100}, 10)`);

    if (currentStep >= 1) {
      legend.append("line")
        .attr("x1", 0)
        .attr("x2", 25)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", "var(--color-text-muted)")
        .attr("stroke-width", 2.5)
        .attr("stroke-dasharray", "6,4")
        .attr("opacity", 0)
        .transition()
        .duration(500)
        .attr("opacity", 1);

      legend.append("text")
        .attr("x", 32)
        .attr("y", 4)
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .attr("opacity", 0)
        .text("Nominal")
        .transition()
        .duration(500)
        .attr("opacity", 1);
    }

    if (currentStep >= 2) {
      legend.append("line")
        .attr("x1", 0)
        .attr("x2", 25)
        .attr("y1", 20)
        .attr("y2", 20)
        .attr("stroke", "var(--color-for-primary)")
        .attr("stroke-width", 3)
        .attr("opacity", 0)
        .transition()
        .duration(500)
        .attr("opacity", 1);

      legend.append("text")
        .attr("x", 32)
        .attr("y", 24)
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .attr("opacity", 0)
        .text("Real (2025$)")
        .transition()
        .duration(500)
        .attr("opacity", 1);
    }

  }, [dimensions, stepData, currentStep, wageData]);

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

export default RealVsInflationWage;
