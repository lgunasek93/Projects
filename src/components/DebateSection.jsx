import './DebateSection.css';

const DebateSection = ({ debate, index, children }) => {
  // Alternate background colors for visual rhythm
  const isEven = index % 2 === 0;

  return (
    <section 
      className={`debate-section ${isEven ? 'bg-light' : 'bg-lighter'}`}
      id={`debate-${debate.id}`}
      data-debate-number={debate.number}
    >
      {/* Section Header */}
      <div className="debate-header">
        <div className="debate-header-content">
          <div className="debate-number-container">
            <span className="debate-label">Debate</span>
            <span className="debate-number">{debate.number}</span>
          </div>
          <div className="debate-title-container">
            <h2 className="debate-title">{debate.title}</h2>
            <p className="debate-subtitle">{debate.subtitle}</p>
          </div>
        </div>
        <div className="debate-header-decoration">
          <div className="decoration-line decoration-line-for"></div>
          <div className="decoration-line decoration-line-against"></div>
        </div>
      </div>

      {/* Debate Content (children = CharacterIntro + Visualizations) */}
      <div className="debate-content">
        {children}
      </div>

      {/* Section Divider */}
      {index < 5 && (
        <div className="section-divider">
          <div className="divider-content">
            <span className="divider-text">Next Debate</span>
            <svg className="divider-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none">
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
      )}
    </section>
  );
};

export default DebateSection;
