import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import './BenefitCliffScrolly.css';

/**
 * BenefitCliffScrolly - Scrollytelling visualization showing benefit cliffs
 * Layout: Steps on LEFT, Sticky chart on RIGHT (opposite of ScrollySection)
 */

const scrollySteps = [
  {
    id: 'step-0',
    wage: 0,
    highlight: 'all',
    title: 'Unemployment',
    content: 'At $0 income, a resident is eligible for most safety net programs: Medicaid & SNAP.'
  },
  {
    id: 'step-1',
    wage: 1500,
    highlight: 'all',
    title: 'Part-Time Work',
    content: 'At $1,500/mo ($18k/yr), you are working part-time. You qualify for all benefits, maintaining stability while earning income.'
  },
  {
    id: 'step-2',
    wage: 1750,
    highlight: 'Medicaid (AZ)',
    title: 'The Medicaid Cliff',
    content: 'Crossing $1,735 is the first cliff. A small raise causes the total loss of Medicaid, often costing more in insurance premiums than the raise itself.'
  },
  {
    id: 'step-3',
    wage: 2450,
    highlight: 'SNAP (Food)',
    title: 'The SNAP Cliff',
    content: 'At $2,412, SNAP (food stamp) eligibility ends. The household must now absorb full food costs.'
  },
  {
    id: 'step-4',
    wage: 5300,
    highlight: 'ACA Subsidies',
    title: 'The ACA Cliff',
    content: 'Eventually, at $5,220, ACA subsidies phase out entirely. You are now fully independent of federal assistance.'
  }
];

const BenefitCliffScrolly = () => {
  const sectionRef = useRef(null);
  const stepsRef = useRef(null);
  const chartRef = useRef(null);
  const svgRef = useRef(null);
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);

  const currentWage = scrollySteps[currentStep]?.wage || 0;
  const currentHighlight = scrollySteps[currentStep]?.highlight || 'all';

  // Load data from CSV
  useEffect(() => {
    const loadData = async () => {
      try {
        const csvData = await d3.csv('/data/benefit_cliff_data.csv');
        const parsedData = csvData.map(d => ({
          name: d.name,
          limit: +d.limit,
          min: +d.min,
          color: d.color
        }));
        setData(parsedData);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading benefit cliff data:', error);
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Intersection Observer for steps - same as ScrollySection
  useEffect(() => {
    if (!stepsRef.current || isLoading) return;

    const stepElements = stepsRef.current.querySelectorAll('.bc-step');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const stepIndex = parseInt(entry.target.dataset.step, 10);
            setCurrentStep(stepIndex);
          }
        });
      },
      {
        root: null,
        rootMargin: '-40% 0px -40% 0px',
        threshold: 0,
      }
    );

    stepElements.forEach((step) => observer.observe(step));
    return () => stepElements.forEach((step) => observer.unobserve(step));
  }, [isLoading]);

  // Draw chart
  useEffect(() => {
    if (!svgRef.current || !chartRef.current || data.length === 0) return;

    const container = chartRef.current;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = container.clientWidth;
    const height = 350;
    const margin = { top: 20, right: 30, bottom: 50, left: 130 };

    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const x = d3.scaleLinear().domain([0, 6000]).range([0, innerWidth]);
    const y = d3.scaleBand().range([0, innerHeight]).domain(data.map(d => d.name)).padding(0.4);

    // Grid
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x).tickSize(-innerHeight).ticks(5).tickFormat(""))
      .selectAll("line").style("stroke", "#f0f0f0");

    // X Axis
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat(d => "$" + d))
      .selectAll("text").style("font-size", "12px");

    // Y Axis
    g.append("g")
      .call(d3.axisLeft(y).tickSize(0))
      .selectAll("text").style("font-weight", "600").style("font-size", "13px");

    g.selectAll(".domain").style("display", "none");

    // Bars
    g.selectAll(".benefit-bar")
      .data(data)
      .enter()
      .append("rect")
      .attr("class", "benefit-bar")
      .attr("x", d => x(d.min))
      .attr("y", d => y(d.name))
      .attr("width", d => x(d.limit) - x(d.min))
      .attr("height", y.bandwidth())
      .attr("fill", d => d.color)
      .attr("rx", 4);

    // Cliff lines
    g.selectAll(".cliff-line")
      .data(data)
      .enter()
      .append("line")
      .attr("x1", d => x(d.limit))
      .attr("x2", d => x(d.limit))
      .attr("y1", -10)
      .attr("y2", innerHeight)
      .style("stroke", "#ef4444")
      .style("stroke-width", 1.5)
      .style("opacity", 0.6);

    // Cursor line
    g.append("line")
      .attr("class", "cursor-line")
      .attr("x1", x(0))
      .attr("x2", x(0))
      .attr("y1", -10)
      .attr("y2", innerHeight)
      .style("stroke", "#2c3e50")
      .style("stroke-width", 2)
      .style("stroke-dasharray", "4,4");

  }, [data]);

  // Update chart on step change
  useEffect(() => {
    if (!svgRef.current || !chartRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = chartRef.current.clientWidth;
    const margin = { left: 130, right: 30 };
    const innerWidth = width - margin.left - margin.right;

    const x = d3.scaleLinear().domain([0, 6000]).range([0, innerWidth]);

    svg.select(".cursor-line")
      .transition()
      .duration(400)
      .attr("x1", x(currentWage))
      .attr("x2", x(currentWage));

    svg.selectAll(".benefit-bar")
      .transition()
      .duration(400)
      .style("opacity", d => {
        if (currentHighlight === 'all') return 1;
        return d.name === currentHighlight ? 1 : 0.2;
      });
  }, [currentWage, currentHighlight, data]);

  const getEligibilityStatus = useCallback((benefit) => {
    return currentWage >= benefit.min && currentWage <= benefit.limit;
  }, [currentWage]);

  const getAlertMessage = useCallback(() => {
    for (const benefit of data) {
      if (currentWage > benefit.limit && currentWage < benefit.limit + 250) {
        return `⚠️ At $${currentWage.toLocaleString()}, you lose ${benefit.name}.`;
      }
    }
    return null;
  }, [currentWage, data]);

  if (isLoading) {
    return <div style={{ minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading data...</div>;
  }

  const alertMessage = getAlertMessage();

  return (
    <div className="bc-wrapper">
      {/* Header */}
      <div className="bc-header">
        <span className="bc-label">Counter Evidence</span>
        <h3 className="bc-title">The Benefits Cliff</h3>
        <p className="bc-description">Families can lose more in benefits than they gain in wages when crossing income thresholds.</p>
      </div>
      
      <section ref={sectionRef} className="bc-section">
      {/* Sticky Chart - In DOM first for sticky to work, visually on RIGHT via CSS order */}
      <div className="bc-chart-container">
        <div className="bc-chart-inner">
          <div className="bc-chart-header">
            <div className="bc-income-display">
              <span className="bc-income-label">CURRENT MONTHLY INCOME</span>
              <span className="bc-income-value">${currentWage.toLocaleString()}</span>
            </div>
            <div className="bc-status-badges">
              {data.map(benefit => (
                <span 
                  key={benefit.name}
                  className={`bc-badge ${getEligibilityStatus(benefit) ? 'eligible' : 'lost'}`}
                >
                  {benefit.name}
                </span>
              ))}
            </div>
          </div>
          
          <div ref={chartRef} className="bc-chart-area">
            <svg ref={svgRef} style={{ width: '100%', height: '350px' }}></svg>
          </div>

          {alertMessage && (
            <div className="bc-alert">{alertMessage}</div>
          )}
        </div>
      </div>

      {/* Scrolling Steps - In DOM second, visually on LEFT via CSS order */}
      <div ref={stepsRef} className="bc-steps-container">
        {scrollySteps.map((step, index) => (
          <div 
            key={step.id}
            className={`bc-step ${currentStep === index ? 'active' : ''}`}
            data-step={index}
          >
            <div className="bc-step-card">
              <div className="bc-step-marker"></div>
              <div className="bc-step-body">
                <h4>{step.title}</h4>
                <p>{step.content}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
    </div>
  );
};

export default BenefitCliffScrolly;
