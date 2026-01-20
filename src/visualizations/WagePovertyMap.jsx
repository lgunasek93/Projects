import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import './WagePovertyMap.css';

/**
 * WagePovertyMap - Scrollytelling US Map visualization
 * Shows relationship between minimum wage changes and poverty rate changes
 * Includes K-Means clustering capability
 */

const stateNameMap = {
  "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
  "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
  "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID",
  "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS",
  "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD",
  "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS",
  "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV",
  "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
  "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
  "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT",
  "Vermont": "VT", "Virginia": "VA", "Washington": "WA", "West Virginia": "WV",
  "Wisconsin": "WI", "Wyoming": "WY", "District of Columbia": "DC"
};

const stateAbbrMap = Object.fromEntries(Object.entries(stateNameMap).map(([k, v]) => [v, k]));

const clusterColors = [
  "#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#8b5cf6",
  "#06b6d4", "#ec4899", "#64748b", "#14b8a6", "#dc2626"
];

const scrollySteps = [
  {
    id: 'intro',
    mapColor: 'grey',
    title: 'The States',
    content: 'We analyzed minimum wage increases and their relationship to poverty rate changes across all 50 states over several decades.'
  },
  {
    id: 'wage',
    mapColor: 'wage',
    title: 'Minimum Wage Increases',
    content: 'States varied widely in how much they raised their minimum wage. Darker blue indicates larger average increases. California and Washington led with the biggest jumps.'
  },
  {
    id: 'poverty',
    mapColor: 'poverty',
    title: 'Poverty Rate Changes',
    content: 'But here\'s the paradox: darker red shows states where poverty increased despite wage hikes. Some states that raised wages the most still saw poverty rise.'
  },
  {
    id: 'cluster',
    mapColor: 'cluster',
    title: 'Patterns Emerge',
    content: 'K-Means clustering reveals groups of states with similar outcomes. The relationship between wages and poverty is far from straightforward—other factors clearly play a role.'
  }
];

const WagePovertyMap = () => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const stepsRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [aggregatedData, setAggregatedData] = useState([]);
  const [usStates, setUsStates] = useState(null);
  const [clusters, setClusters] = useState([]);
  const [clusterCount, setClusterCount] = useState(3);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, data: null });
  const [wageColorScale, setWageColorScale] = useState(null);
  const [povertyColorScale, setPovertyColorScale] = useState(null);
  const stateDataMapRef = useRef({});

  // K-Means clustering implementation
  const euclideanDistance = (p1, p2) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  };

  const kMeans = useCallback((data, k, maxIterations = 100) => {
    const points = data.map(d => ({
      x: d.avg_delta_min_wage,
      y: d.avg_delta_pov_rate,
      state: d.state
    }));

    if (points.length < k) return { clusters: [], iterations: 0 };

    let centroids = d3.shuffle([...points]).slice(0, k).map(p => ({ x: p.x, y: p.y }));
    let assignments = Array(points.length).fill(0);
    let iterations = 0;

    while (iterations < maxIterations) {
      let newAssignments = Array(points.length);
      let clusterSums = Array(k).fill(0).map(() => ({ x: 0, y: 0, count: 0 }));
      let changes = 0;

      points.forEach((p, i) => {
        let minDistance = Infinity;
        let assignment = 0;

        centroids.forEach((c, j) => {
          const dist = euclideanDistance(p, c);
          if (dist < minDistance) {
            minDistance = dist;
            assignment = j;
          }
        });

        newAssignments[i] = assignment;
        clusterSums[assignment].x += p.x;
        clusterSums[assignment].y += p.y;
        clusterSums[assignment].count += 1;

        if (assignment !== assignments[i]) changes++;
      });

      assignments = newAssignments;

      centroids = clusterSums.map((sum, i) => 
        sum.count > 0 
          ? { x: sum.x / sum.count, y: sum.y / sum.count }
          : centroids[i]
      );

      if (changes === 0) break;
      iterations++;
    }

    return {
      clusters: points.map((p, i) => ({ state: p.state, cluster: assignments[i] })),
      centroids,
      iterations
    };
  }, []);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [csvData, usTopoJson] = await Promise.all([
          d3.csv('/data/min_wage_poverty_deltas.csv'),
          d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')
        ]);

        const states = topojson.feature(usTopoJson, usTopoJson.objects.states);
        setUsStates(states);

        // Aggregate data by state
        const nestedData = d3.group(csvData, d => d.State);
        const processed = Array.from(nestedData, ([state, values]) => {
          const deltaMinWages = values.map(d => parseFloat(d['Delta Min Wage'])).filter(v => !isNaN(v));
          const deltaPovRates = values.map(d => parseFloat(d['Delta Pov Rate'])).filter(v => !isNaN(v));

          return {
            state: state,
            state_abbr: stateNameMap[state] || 'NA',
            count: values.length,
            avg_delta_min_wage: d3.mean(deltaMinWages),
            avg_delta_pov_rate: d3.mean(deltaPovRates),
          };
        }).filter(d => d.count > 0 && d.avg_delta_min_wage !== undefined && d.avg_delta_pov_rate !== undefined);

        // Create lookup map
        const dataMap = {};
        processed.forEach(d => {
          dataMap[d.state] = d;
          dataMap[d.state_abbr] = d;
        });
        stateDataMapRef.current = dataMap;

        // Color scales
        const maxWage = d3.max(processed, d => d.avg_delta_min_wage);
        const minWage = d3.min(processed, d => d.avg_delta_min_wage);
        const maxPov = d3.max(processed, d => d.avg_delta_pov_rate);
        const minPov = d3.min(processed, d => d.avg_delta_pov_rate);

        setWageColorScale(() => d3.scaleSequential()
          .domain([minWage, maxWage])
          .interpolator(d3.interpolateBlues));

        setPovertyColorScale(() => d3.scaleSequential()
          .domain([minPov, maxPov])
          .interpolator(d3.interpolateReds));

        // Initial clustering
        const clusteringResult = kMeans(processed, 3);
        processed.forEach(state => {
          const cluster = clusteringResult.clusters.find(c => c.state === state.state);
          if (cluster) state.cluster = cluster.cluster;
        });
        setClusters(clusteringResult.clusters);

        setAggregatedData(processed);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading data:', error);
        setIsLoading(false);
      }
    };
    loadData();
  }, [kMeans]);

  // Intersection Observer for steps
  useEffect(() => {
    if (!stepsRef.current || isLoading) return;

    const stepElements = stepsRef.current.querySelectorAll('.wpm-step');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const stepIndex = parseInt(entry.target.dataset.step, 10);
            setCurrentStep(stepIndex);
          }
        });
      },
      { root: null, rootMargin: '-40% 0px -40% 0px', threshold: 0 }
    );

    stepElements.forEach((step) => observer.observe(step));
    return () => stepElements.forEach((step) => observer.unobserve(step));
  }, [isLoading]);

  // Update clusters
  const handleUpdateClusters = () => {
    if (clusterCount < 2 || clusterCount > 10) return;
    
    const result = kMeans(aggregatedData, clusterCount);
    const updated = [...aggregatedData];
    updated.forEach(state => {
      const cluster = result.clusters.find(c => c.state === state.state);
      if (cluster) state.cluster = cluster.cluster;
    });
    setClusters(result.clusters);
    setAggregatedData(updated);
  };

  // Get color for state
  const getStateColor = useCallback((stateName, colorBy) => {
    const d = stateDataMapRef.current[stateName];
    if (!d) return '#e5e7eb';

    if (colorBy === 'grey') return '#cbd5e1';
    if (colorBy === 'wage' && wageColorScale) return wageColorScale(d.avg_delta_min_wage);
    if (colorBy === 'poverty' && povertyColorScale) return povertyColorScale(d.avg_delta_pov_rate);
    if (colorBy === 'cluster' && d.cluster !== undefined) return clusterColors[d.cluster % clusterColors.length];
    
    return '#e5e7eb';
  }, [wageColorScale, povertyColorScale]);

  const currentColorBy = scrollySteps[currentStep]?.mapColor || 'grey';

  if (isLoading) {
    return <div className="wpm-loading">Loading map data...</div>;
  }

  return (
    <div ref={containerRef} className="wpm-wrapper">
      <div className="wpm-header">
        <span className="wpm-label">Counter Evidence</span>
        <h3 className="wpm-title">State by State: A Complicated Picture</h3>
        <p className="wpm-description">Higher minimum wages don't always mean lower poverty rates.</p>
      </div>

      <section className="wpm-section">
        {/* Steps on LEFT */}
        <div ref={stepsRef} className="wpm-steps-container">
          {scrollySteps.map((step, index) => (
            <div 
              key={step.id}
              className={`wpm-step ${currentStep === index ? 'active' : ''}`}
              data-step={index}
            >
              <div className="wpm-step-card">
                <h4>{step.title}</h4>
                <p>{step.content}</p>
                
                {step.mapColor === 'cluster' && (
                  <div className="wpm-cluster-controls">
                    <label>
                      Clusters: 
                      <input 
                        type="number" 
                        min="2" 
                        max="10" 
                        value={clusterCount}
                        onChange={(e) => setClusterCount(parseInt(e.target.value) || 3)}
                      />
                    </label>
                    <button onClick={handleUpdateClusters}>Update</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Map on RIGHT */}
        <div className="wpm-map-container">
          <div className="wpm-map-inner">
            <div className="wpm-map-title">
              {currentColorBy === 'wage' && 'Avg. Minimum Wage Increase ($)'}
              {currentColorBy === 'poverty' && 'Avg. Poverty Rate Change (pp)'}
              {currentColorBy === 'cluster' && `K-Means Clusters (k=${clusterCount})`}
              {currentColorBy === 'grey' && 'US States'}
            </div>
            
            <svg ref={mapRef} className="wpm-svg" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid meet">
              <defs>
                <pattern id="pattern-nodata" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="2" height="8" fill="#d1d5db"/>
                </pattern>
              </defs>
              
              {usStates && usStates.features.map((feature, i) => {
                const stateName = feature.properties.name;
                const stateData = stateDataMapRef.current[stateName];
                const fillColor = getStateColor(stateName, currentColorBy);
                
                // Create path using d3.geoPath with AlbersUsa projection
                const projection = d3.geoAlbersUsa().scale(1280).translate([480, 300]);
                const pathGenerator = d3.geoPath().projection(projection);
                const pathD = pathGenerator(feature);
                
                // Skip if path can't be generated (e.g., for territories outside projection)
                if (!pathD) return null;
                
                return (
                  <path
                    key={i}
                    d={pathD}
                    className={`wpm-state ${!stateData ? 'no-data' : ''}`}
                    fill={stateData ? fillColor : 'url(#pattern-nodata)'}
                    onMouseEnter={(e) => {
                      if (stateData) {
                        const rect = containerRef.current.getBoundingClientRect();
                        setTooltip({
                          visible: true,
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          data: stateData
                        });
                      }
                    }}
                    onMouseMove={(e) => {
                      if (stateData) {
                        const rect = containerRef.current.getBoundingClientRect();
                        setTooltip(prev => ({
                          ...prev,
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top
                        }));
                      }
                    }}
                    onMouseLeave={() => setTooltip({ visible: false, x: 0, y: 0, data: null })}
                  />
                );
              })}
            </svg>

            {/* Legend */}
            <div className="wpm-legend">
              {currentColorBy === 'wage' && wageColorScale && (
                <>
                  <span className="wpm-legend-label">Low</span>
                  <div className="wpm-legend-gradient wage-gradient"></div>
                  <span className="wpm-legend-label">High</span>
                </>
              )}
              {currentColorBy === 'poverty' && povertyColorScale && (
                <>
                  <span className="wpm-legend-label">Decrease</span>
                  <div className="wpm-legend-gradient poverty-gradient"></div>
                  <span className="wpm-legend-label">Increase</span>
                </>
              )}
              {currentColorBy === 'cluster' && (
                <div className="wpm-cluster-legend">
                  {Array.from(new Set(clusters.map(c => c.cluster))).sort().map(clusterId => (
                    <div key={clusterId} className="wpm-cluster-item">
                      <span className="wpm-cluster-dot" style={{ background: clusterColors[clusterId] }}></span>
                      <span>Cluster {clusterId + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div 
          className="wpm-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="wpm-tooltip-title">{tooltip.data.state}</div>
          <div className="wpm-tooltip-row">
            <span>Δ Min Wage:</span>
            <strong>${tooltip.data.avg_delta_min_wage.toFixed(2)}</strong>
          </div>
          <div className="wpm-tooltip-row">
            <span>Δ Poverty Rate:</span>
            <strong className={tooltip.data.avg_delta_pov_rate > 0 ? 'negative' : 'positive'}>
              {tooltip.data.avg_delta_pov_rate > 0 ? '+' : ''}{tooltip.data.avg_delta_pov_rate.toFixed(2)} pp
            </strong>
          </div>
          <div className="wpm-tooltip-row small">
            <span>Observations:</span>
            <span>{tooltip.data.count}</span>
          </div>
          {tooltip.data.cluster !== undefined && (
            <div className="wpm-tooltip-cluster">
              <span className="wpm-cluster-dot" style={{ background: clusterColors[tooltip.data.cluster] }}></span>
              Cluster {tooltip.data.cluster + 1}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WagePovertyMap;
