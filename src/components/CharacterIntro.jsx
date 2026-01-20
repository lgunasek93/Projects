import './CharacterIntro.css';

const CharacterIntro = ({ character, side, debateNumber }) => {
  const isFor = side === 'for';

  return (
    <div className={`character-intro ${isFor ? 'character-for' : 'character-against'}`}>
      <div className="character-container">
        {/* Side indicator */}
        <div className="character-side-indicator">
          <span className={`side-badge ${isFor ? 'badge-for' : 'badge-against'}`}>
            {isFor ? 'For Raising Minimum Wage' : 'Against Raising Minimum Wage'}
          </span>
        </div>

        {/* Character Card */}
        <div className="character-card">
          <div className="character-avatar-container">
            <div className={`character-avatar ${isFor ? 'avatar-for' : 'avatar-against'}`}>
              <span className="avatar-emoji">{character.image}</span>
            </div>
            {/* Decorative ring */}
            <div className={`avatar-ring ${isFor ? 'ring-for' : 'ring-against'}`}></div>
          </div>

          <div className="character-info">
            <h3 className="character-name">{character.name}</h3>
            {character.age && (
              <span className="character-age">Age {character.age}</span>
            )}
            <span className="character-role">{character.role}</span>
            {character.location && (
              <span className="character-location">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path 
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" 
                    stroke="currentColor" 
                    strokeWidth="2"
                    fill="none"
                  />
                  <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" fill="none"/>
                </svg>
                {character.location}
              </span>
            )}
          </div>
        </div>

        {/* Quote */}
        <blockquote className="character-quote">
          <span className="quote-mark">"</span>
          <p>{character.quote}</p>
          <span className="quote-mark quote-mark-end">"</span>
        </blockquote>

        {/* Story */}
        <p className="character-story">{character.story}</p>
      </div>
    </div>
  );
};

export default CharacterIntro;
