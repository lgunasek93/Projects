import { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import './visualizations.css';

// Data from minimum_wage_cpi_fpl_analysis.csv
const cpiFplData = [
  { year: 1980, minWage: 3.10, cpi: 82.4, fpl: 4190 },
  { year: 1981, minWage: 3.35, cpi: 90.9, fpl: 4620 },
  { year: 1982, minWage: 3.35, cpi: 96.5, fpl: 5100 },
  { year: 1983, minWage: 3.35, cpi: 99.6, fpl: 5440 },
  { year: 1984, minWage: 3.35, cpi: 103.9, fpl: 5780 },
  { year: 1985, minWage: 3.35, cpi: 107.6, fpl: 6100 },
  { year: 1986, minWage: 3.35, cpi: 109.6, fpl: 6162 },
  { year: 1987, minWage: 3.35, cpi: 113.6, fpl: 6520 },
  { year: 1988, minWage: 3.35, cpi: 118.3, fpl: 6880 },
  { year: 1989, minWage: 3.35, cpi: 124.0, fpl: 7160 },
  { year: 1990, minWage: 3.80, cpi: 130.7, fpl: 7412 },
  { year: 1991, minWage: 4.25, cpi: 136.2, fpl: 7920 },
  { year: 1992, minWage: 4.25, cpi: 140.3, fpl: 8420 },
  { year: 1993, minWage: 4.25, cpi: 144.5, fpl: 8740 },
  { year: 1994, minWage: 4.25, cpi: 148.2, fpl: 8794 },
  { year: 1995, minWage: 4.25, cpi: 152.4, fpl: 9310 },
  { year: 1996, minWage: 4.75, cpi: 156.9, fpl: 9882 },
  { year: 1997, minWage: 5.15, cpi: 160.5, fpl: 10211 },
  { year: 1998, minWage: 5.15, cpi: 163.0, fpl: 10472 },
  { year: 1999, minWage: 5.15, cpi: 166.6, fpl: 10160 },
  { year: 2000, minWage: 5.15, cpi: 172.2, fpl: 10418 },
  { year: 2001, minWage: 5.15, cpi: 177.1, fpl: 11060 },
  { year: 2002, minWage: 5.15, cpi: 179.9, fpl: 11284 },
  { year: 2003, minWage: 5.15, cpi: 184.0, fpl: 11500 },
  { year: 2004, minWage: 5.15, cpi: 188.9, fpl: 11945 },
  { year: 2005, minWage: 5.15, cpi: 195.3, fpl: 12490 },
  { year: 2006, minWage: 5.15, cpi: 201.6, fpl: 12943 },
  { year: 2007, minWage: 5.85, cpi: 207.3, fpl: 13283 },
  { year: 2008, minWage: 6.55, cpi: 215.4, fpl: 13550 },
  { year: 2009, minWage: 7.25, cpi: 214.5, fpl: 13575 },
  { year: 2010, minWage: 7.25, cpi: 218.1, fpl: 13838 },
  { year: 2011, minWage: 7.25, cpi: 224.9, fpl: 14128 },
  { year: 2012, minWage: 7.25, cpi: 229.6, fpl: 14457 },
  { year: 2013, minWage: 7.25, cpi: 233.0, fpl: 14888 },
  { year: 2014, minWage: 7.25, cpi: 236.7, fpl: 15391 },
  { year: 2015, minWage: 7.25, cpi: 240.0, fpl: 15956 },
  { year: 2016, minWage: 7.25, cpi: 241.4, fpl: 16394 },
  { year: 2017, minWage: 7.25, cpi: 250.5, fpl: 16813 },
  { year: 2018, minWage: 7.25, cpi: 258.0, fpl: 17420 },
  { year: 2019, minWage: 7.25, cpi: 259.9, fpl: 17959 },
  { year: 2020, minWage: 7.25, cpi: 271.0, fpl: 18769 },
  { year: 2021, minWage: 7.25, cpi: 288.8, fpl: 19720 },
  { year: 2022, minWage: 7.25, cpi: 299.3, fpl: 21008 },
  { year: 2023, minWage: 7.25, cpi: 313.5, fpl: 22433 },
  { year: 2024, minWage: 7.25, cpi: 319.4, fpl: 23550 },
];

// Normalize data to 1980 baseline (index = 100)
const normalizedData = cpiFplData.map(d => ({
  ...d,
  minWageIndex: (d.minWage / cpiFplData[0].minWage) * 100,
  cpiIndex: (d.cpi / cpiFplData[0].cpi) * 100,
  fplIndex: (d.fpl / cpiFplData[0].fpl) * 100,
  // Annual wage assuming 40hrs/week, 52 weeks
  annualWage: d.minWage * 40 * 52,
  // Wage as % of FPL
  wageToFplRatio: ((d.minWage * 40 * 52) / d.fpl) * 100,
}));

const BenefitBloom = ({ currentStep = 0 }) => {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Data to show at each step
  const stepConfig = useMemo(() => {
    const configs = {
      0: { showWage: false, showCpi: false, showFpl: false, showGap: false, showRatio: false },
      1: { showWage: true, showCpi: false, showFpl: false, showGap: false, showRatio: false },
      2: { showWage: true, showCpi: true, showFpl: false, showGap: false, showRatio: false },
      3: { showWage: true, showCpi: true, showFpl: true, showGap: false, showRatio: false },
      4: { showWage: true, showCpi: true, showFpl: true, showGap: true, showRatio: false },
      5: { showWage: true, showCpi: true, showFpl: true, showGap: true, showRatio: true },
    };
    return configs[Math.min(currentStep, 5)] || configs[0];
  }, [currentStep]);

  // Handle resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const { width, height } = container.getBoundingClientRect();
      setDimensions({ width, height: Math.min(height, 550) });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Draw chart
  useEffect(() => {
    if (!svgRef.current || dimensions.width === 0) return;

    const svg = d3.select(svgRef.current);
    const margin = { top: 60, right: 140, bottom: 60, left: 70 };
    const width = dimensions.width - margin.left - margin.right;
    const height = dimensions.height - margin.top - margin.bottom;

    svg.selectAll("*").remove();
    svg.attr("width", dimensions.width).attr("height", dimensions.height);

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain([1980, 2024])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, 450])
      .range([height, 0]);

    // Grid
    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(yScale).tickSize(-width).tickFormat("").ticks(9))
      .selectAll("line")
      .attr("stroke", "var(--color-border)")
      .attr("stroke-opacity", 0.5)
      .attr("stroke-dasharray", "2,2");
    g.selectAll(".grid .domain").remove();

    // 100 baseline reference
    g.append("line")
      .attr("x1", 0)
      .attr("x2", width)
      .attr("y1", yScale(100))
      .attr("y2", yScale(100))
      .attr("stroke", "var(--color-text-muted)")
      .attr("stroke-width", 1)
      .attr("stroke-dasharray", "8,4")
      .attr("opacity", 0.7);

    g.append("text")
      .attr("x", -10)
      .attr("y", yScale(100))
      .attr("text-anchor", "end")
      .attr("dominant-baseline", "middle")
      .attr("font-size", "10px")
      .attr("fill", "var(--color-text-muted)")
      .text("1980 baseline");

    // Axes
    const xAxis = g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickFormat(d3.format("d")).tickValues([1980, 1990, 2000, 2010, 2020]));
    
    const yAxis = g.append("g")
      .call(d3.axisLeft(yScale).tickFormat(d => d).ticks(9));

    xAxis.selectAll("text, line, path").attr("stroke", "var(--color-border-dark)").attr("fill", "var(--color-text-secondary)");
    yAxis.selectAll("text, line, path").attr("stroke", "var(--color-border-dark)").attr("fill", "var(--color-text-secondary)");

    // Axis labels
    g.append("text")
      .attr("x", width / 2)
      .attr("y", height + 45)
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Year");

    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -50)
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("fill", "var(--color-text-secondary)")
      .text("Index (1980 = 100)");

    // Title
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 25)
      .attr("font-family", "var(--font-display)")
      .attr("font-size", "18px")
      .attr("font-weight", "700")
      .attr("fill", "var(--color-text-primary)")
      .text("The Race: Wages vs. Inflation vs. Poverty Line");

    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 45)
      .attr("font-size", "12px")
      .attr("fill", "var(--color-text-muted)")
      .text("All values indexed to 1980 = 100");

    // Line generators
    const lineMW = d3.line().x(d => xScale(d.year)).y(d => yScale(d.minWageIndex)).curve(d3.curveMonotoneX);
    const lineCPI = d3.line().x(d => xScale(d.year)).y(d => yScale(d.cpiIndex)).curve(d3.curveMonotoneX);
    const lineFPL = d3.line().x(d => xScale(d.year)).y(d => yScale(d.fplIndex)).curve(d3.curveMonotoneX);

    // Colors
    const colors = {
      wage: "#22C55E",      // Green - the "good" metric
      cpi: "#EF4444",       // Red - inflation
      fpl: "#F97316",       // Orange - poverty line
    };

    // Gap area between wage and CPI/FPL
    if (stepConfig.showGap) {
      const areaGap = d3.area()
        .x(d => xScale(d.year))
        .y0(d => yScale(d.minWageIndex))
        .y1(d => yScale(d.cpiIndex))
        .curve(d3.curveMonotoneX);

      g.append("path")
        .datum(normalizedData)
        .attr("fill", colors.cpi)
        .attr("d", areaGap)
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .attr("opacity", 0.15);

      // Gap annotation
      const lastData = normalizedData[normalizedData.length - 1];
      const gapSize = lastData.cpiIndex - lastData.minWageIndex;
      
      g.append("line")
        .attr("x1", xScale(2024) + 10)
        .attr("x2", xScale(2024) + 10)
        .attr("y1", yScale(lastData.minWageIndex))
        .attr("y2", yScale(lastData.cpiIndex))
        .attr("stroke", colors.cpi)
        .attr("stroke-width", 2)
        .attr("opacity", 0)
        .transition()
        .delay(800)
        .duration(500)
        .attr("opacity", 1);

      g.append("text")
        .attr("x", xScale(2024) + 20)
        .attr("y", yScale((lastData.minWageIndex + lastData.cpiIndex) / 2))
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .attr("fill", colors.cpi)
        .attr("opacity", 0)
        .text(`${gapSize.toFixed(0)} pts gap`)
        .transition()
        .delay(1000)
        .duration(500)
        .attr("opacity", 1);
    }

    // Draw lines with animation
    const drawLine = (data, lineGen, color, delay, label, showDots = true) => {
      const path = g.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", 3)
        .attr("d", lineGen);

      const pathLength = path.node().getTotalLength();
      path
        .attr("stroke-dasharray", pathLength)
        .attr("stroke-dashoffset", pathLength)
        .transition()
        .delay(delay)
        .duration(1500)
        .ease(d3.easeCubicInOut)
        .attr("stroke-dashoffset", 0);

      // End label
      const lastPoint = data[data.length - 1];
      const yValue = label === "Wage" ? lastPoint.minWageIndex : 
                     label === "CPI" ? lastPoint.cpiIndex : lastPoint.fplIndex;

      g.append("text")
        .attr("x", xScale(2024) + 8)
        .attr("y", yScale(yValue))
        .attr("dominant-baseline", "middle")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .attr("fill", color)
        .attr("opacity", 0)
        .text(`${label}: ${yValue.toFixed(0)}`)
        .transition()
        .delay(delay + 1200)
        .duration(500)
        .attr("opacity", 1);

      // Key year dots
      if (showDots) {
        const keyYears = [1990, 2000, 2009, 2024];
        keyYears.forEach((year, i) => {
          const d = data.find(p => p.year === year);
          if (d) {
            const yVal = label === "Wage" ? d.minWageIndex : 
                        label === "CPI" ? d.cpiIndex : d.fplIndex;
            g.append("circle")
              .attr("cx", xScale(year))
              .attr("cy", yScale(yVal))
              .attr("r", 0)
              .attr("fill", color)
              .attr("stroke", "white")
              .attr("stroke-width", 2)
              .transition()
              .delay(delay + 1000 + i * 100)
              .duration(300)
              .attr("r", 5);
          }
        });
      }
    };

    // Draw lines based on current step
    if (stepConfig.showWage) {
      drawLine(normalizedData, lineMW, colors.wage, 0, "Wage");
    }
    if (stepConfig.showCpi) {
      drawLine(normalizedData, lineCPI, colors.cpi, 300, "CPI");
    }
    if (stepConfig.showFpl) {
      drawLine(normalizedData, lineFPL, colors.fpl, 600, "FPL");
    }

    // Show wage-to-FPL ratio insight
    if (stepConfig.showRatio) {
      const firstRatio = normalizedData[0].wageToFplRatio;
      const lastRatio = normalizedData[normalizedData.length - 1].wageToFplRatio;
      
      // Ratio box
      const ratioBox = g.append("g")
        .attr("transform", `translate(${width - 180}, ${height - 120})`);

      ratioBox.append("rect")
        .attr("width", 170)
        .attr("height", 100)
        .attr("rx", 8)
        .attr("fill", "white")
        .attr("stroke", "var(--color-border)")
        .attr("opacity", 0)
        .transition()
        .delay(1500)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 85)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("fill", "var(--color-text-muted)")
        .attr("opacity", 0)
        .text("Full-time MW as % of FPL")
        .transition()
        .delay(1700)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 45)
        .attr("y", 50)
        .attr("text-anchor", "middle")
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .attr("opacity", 0)
        .text("1980:")
        .transition()
        .delay(1800)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 45)
        .attr("y", 70)
        .attr("text-anchor", "middle")
        .attr("font-size", "18px")
        .attr("font-weight", "700")
        .attr("fill", colors.wage)
        .attr("opacity", 0)
        .text(`${firstRatio.toFixed(0)}%`)
        .transition()
        .delay(1900)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 125)
        .attr("y", 50)
        .attr("text-anchor", "middle")
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .attr("opacity", 0)
        .text("2024:")
        .transition()
        .delay(2000)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 125)
        .attr("y", 70)
        .attr("text-anchor", "middle")
        .attr("font-size", "18px")
        .attr("font-weight", "700")
        .attr("fill", colors.cpi)
        .attr("opacity", 0)
        .text(`${lastRatio.toFixed(0)}%`)
        .transition()
        .delay(2100)
        .duration(500)
        .attr("opacity", 1);

      ratioBox.append("text")
        .attr("x", 85)
        .attr("y", 92)
        .attr("text-anchor", "middle")
        .attr("font-size", "9px")
        .attr("fill", "var(--color-against-primary)")
        .attr("opacity", 0)
        .text(`↓ ${((1 - lastRatio/firstRatio) * 100).toFixed(0)}% decline`)
        .transition()
        .delay(2200)
        .duration(500)
        .attr("opacity", 1);
    }

    // Legend
    const legend = g.append("g")
      .attr("transform", `translate(10, 10)`);

    const legendItems = [
      { color: colors.wage, label: "Min Wage Growth", show: stepConfig.showWage },
      { color: colors.cpi, label: "CPI Inflation", show: stepConfig.showCpi },
      { color: colors.fpl, label: "Poverty Line", show: stepConfig.showFpl },
    ].filter(d => d.show);

    legendItems.forEach((item, i) => {
      const lg = legend.append("g")
        .attr("transform", `translate(${i * 130}, 0)`)
        .attr("opacity", 0);

      lg.append("line")
        .attr("x1", 0).attr("x2", 20)
        .attr("y1", 0).attr("y2", 0)
        .attr("stroke", item.color)
        .attr("stroke-width", 3);

      lg.append("text")
        .attr("x", 26)
        .attr("y", 4)
        .attr("font-size", "11px")
        .attr("fill", "var(--color-text-secondary)")
        .text(item.label);

      lg.transition()
        .delay(i * 200)
        .duration(500)
        .attr("opacity", 1);
    });

  }, [dimensions, stepConfig, currentStep]);

  return (
    <div ref={containerRef} className="chart-container scrolly-chart">
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default BenefitBloom;
