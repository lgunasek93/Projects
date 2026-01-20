import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger);

const Hero = () => {
  const heroRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Initial entrance animation
      const tl = gsap.timeline();
      
      tl.from('.hero-overline', {
        opacity: 0,
        y: 20,
        duration: 0.8,
        ease: 'power3.out'
      })
      .from('.hero-title', {
        opacity: 0,
        y: 40,
        duration: 1,
        ease: 'power3.out'
      }, '-=0.4')
      .from('.hero-subtitle', {
        opacity: 0,
        y: 20,
        duration: 0.8,
        ease: 'power3.out'
      }, '-=0.6')
      .from('.hero-divider', {
        scaleX: 0,
        duration: 0.8,
        ease: 'power2.inOut'
      }, '-=0.4')
      .from('.hero-intro', {
        opacity: 0,
        y: 20,
        duration: 0.8,
        ease: 'power3.out'
      }, '-=0.4')
      .from('.hero-team', {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power3.out'
      }, '-=0.3')
      .from('.hero-scroll-indicator', {
        opacity: 0,
        y: -20,
        duration: 0.6,
        ease: 'power3.out'
      }, '-=0.2');

      // Parallax effect on scroll
      gsap.to('.hero-bg-element', {
        y: 200,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });

      // Fade out hero on scroll
      gsap.to(contentRef.current, {
        opacity: 0,
        y: -50,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'center top',
          end: 'bottom top',
          scrub: true
        }
      });

    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={heroRef} className="hero">
      {/* Background Elements */}
      <div className="hero-bg">
        <div className="hero-bg-element hero-bg-gradient"></div>
        <div className="hero-bg-element hero-bg-pattern"></div>
        <div className="hero-bg-noise"></div>
      </div>

      {/* Content */}
      <div ref={contentRef} className="hero-content">
        <span className="hero-overline">A Visual Data Story</span>
        
        <h1 className="hero-title">
          <span className="title-line">The Minimum</span>
          <span className="title-line title-emphasis">Wage Debate</span>
        </h1>
        
        <p className="hero-subtitle">
          Two perspectives. Six debates. One crucial question for America.
        </p>
        
        <div className="hero-divider"></div>
        
        <p className="hero-intro">
          Should the United States raise its federal minimum wage? This question has 
          divided economists, policymakers, and workers for decades. Through data 
          visualization and personal stories, we explore both sides of this 
          consequential debate—from individual workers to global case studies.
        </p>

        <div className="hero-team">
          <span className="team-label">Research Team</span>
          <div className="team-members">
            <span className="team-member">Lahiru Gunasekara</span>
            <span className="team-divider">•</span>
            <span className="team-member">Mohammed Alghamdi</span>
            <span className="team-divider">•</span>
            <span className="team-member">Varshini Muniswaran</span>
            <span className="team-divider">•</span>
            <span className="team-member">Deepak Vellanki</span>
            <span className="team-divider">•</span>
            <span className="team-member">Abdullah Alshahrani</span>
            <span className="team-divider">•</span>
            <span className="team-member">Saakshi Gupta</span>
          </div>
        </div>

        <div className="hero-scroll-indicator">
          <span className="scroll-text">Scroll to explore</span>
          <div className="scroll-arrow">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path 
                d="M12 5v14M5 12l7 7 7-7" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Side indicators */}
      <div className="hero-side-labels">
        <div className="side-label side-label-for">
          <span className="side-dot"></span>
          <span>For Raising</span>
        </div>
        <div className="side-label side-label-against">
          <span className="side-dot"></span>
          <span>Against Raising</span>
        </div>
      </div>
    </section>
  );
};

export default Hero;
