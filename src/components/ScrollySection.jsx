import { useEffect, useRef, useState } from 'react';
import './ScrollySection.css';

/**
 * ScrollySection - A scrollytelling component where the chart stays sticky
 * and narrative steps scroll over it, triggering chart updates.
 * 
 * Uses Intersection Observer instead of GSAP ScrollTrigger for reliability.
 * 
 * Props:
 * - steps: Array of { id, content, trigger } objects for narrative steps
 * - children: The visualization component (receives currentStep prop)
 * - side: 'for' or 'against' for styling
 */
const ScrollySection = ({ steps, children, side = 'for', onStepChange }) => {
  const sectionRef = useRef(null);
  const stepsRef = useRef(null);
  const [currentStep, setCurrentStep] = useState(0);
  
  // Generate a unique ID for debugging
  const sectionId = useRef(`scrolly-${side}-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    const stepsContainer = stepsRef.current;
    if (!stepsContainer) return;

    const stepElements = stepsContainer.querySelectorAll('.scrolly-step');
    console.log(`[${sectionId.current}] Setting up IntersectionObserver for ${stepElements.length} steps`);

    // Create Intersection Observer
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const stepIndex = parseInt(entry.target.dataset.step, 10);
            console.log(`[${sectionId.current}] Step ${stepIndex} intersecting`);
            setCurrentStep(stepIndex);
            if (onStepChange) onStepChange(stepIndex);
          }
        });
      },
      {
        root: null, // viewport
        rootMargin: '-40% 0px -40% 0px', // trigger when step is in middle 20% of viewport
        threshold: 0,
      }
    );

    // Observe all step elements
    stepElements.forEach((step) => {
      observer.observe(step);
    });

    return () => {
      stepElements.forEach((step) => {
        observer.unobserve(step);
      });
    };
  }, [steps, onStepChange]);

  return (
    <section ref={sectionRef} className={`scrolly-section scrolly-${side}`}>
      {/* Sticky Chart Container */}
      <div className="scrolly-chart-container">
        <div className="scrolly-chart-inner">
          {/* Pass currentStep to the visualization */}
          {typeof children === 'function' ? children(currentStep) : children}
        </div>
      </div>

      {/* Scrolling Narrative Steps */}
      <div ref={stepsRef} className="scrolly-steps-container">
        {steps.map((step, index) => (
          <div 
            key={step.id} 
            className={`scrolly-step ${currentStep === index ? 'active' : ''}`}
            data-step={index}
          >
            <div className={`step-card step-card-${side}`}>
              {step.content}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ScrollySection;
