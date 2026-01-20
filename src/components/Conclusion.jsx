import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Conclusion.css';

gsap.registerPlugin(ScrollTrigger);

const Conclusion = () => {
  const sectionRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.conclusion-content > *', {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 70%',
          toggleActions: 'play none none reverse'
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="conclusion">
      <div className="conclusion-bg">
        <div className="conclusion-gradient"></div>
      </div>
      
      <div className="conclusion-content">
        <span className="conclusion-label">Conclusion</span>
        
        <h2 className="conclusion-title">
          The Debate Continues
        </h2>
        
        <div className="conclusion-divider">
          <div className="divider-segment divider-for"></div>
          <div className="divider-segment divider-against"></div>
        </div>
        
        <div className="conclusion-text">
          <p>
            The minimum wage debate doesn't have a simple answer. As we've seen through 
            the stories of Marcus, the Rodriguez family, Linda, and others, the impacts 
            of wage policy ripple through every level of society—from individual workers 
            to small businesses, from state economies to international case studies.
          </p>
          <p>
            <strong>What's clear is this:</strong> policy decisions about the minimum wage 
            involve real trade-offs. Higher wages can lift workers out of poverty and 
            stimulate consumer spending, but they can also lead to reduced hours, business 
            closures, and accelerated automation. The challenge for policymakers is 
            finding the balance.
          </p>
          <p>
            We encourage you to explore the data further, consider multiple perspectives, 
            and engage in informed discussions about the future of work in America.
          </p>
        </div>

        <div className="conclusion-summary">
          <div className="summary-card summary-for">
            <h4>Arguments For</h4>
            <ul>
              <li>Increased purchasing power</li>
              <li>Expanded benefits eligibility</li>
              <li>Reduced employee turnover</li>
              <li>Poverty reduction potential</li>
              <li>Room for gradual increases</li>
            </ul>
          </div>
          <div className="summary-card summary-against">
            <h4>Arguments Against</h4>
            <ul>
              <li>Reduced working hours</li>
              <li>Benefits cliff effects</li>
              <li>Small business strain</li>
              <li>Complex poverty factors</li>
              <li>Automation acceleration</li>
            </ul>
          </div>
        </div>

        <div className="conclusion-cta">
          <p className="cta-text">
            The data is here. The stories are real. The decision is yours.
          </p>
        </div>

        <footer className="conclusion-footer">
          <div className="footer-content">
            <p className="footer-course">CSE 578 - Data Visualization</p>
            <p className="footer-university">Arizona State University</p>
            <p className="footer-date">Fall 2025</p>
          </div>
        </footer>
      </div>
    </section>
  );
};

export default Conclusion;
