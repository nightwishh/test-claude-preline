import './StarterAnimation.css';

const StarterAnimation = () => {
  return (
    <div className="breathing-grid-container">
      {/* Rainbow background layer */}
      <div className="rainbow-background"></div>

      {/* Much lighter breathing grid using CSS pseudo-elements */}
      <div className="breathing-grid-optimized"></div>

      {/* Thinking Core - AI consciousness center with subtle activity */}
      <div className="thinking-core">
        <div className="core-halo"></div>
        <div className="energy-ripple"></div>
        <div className="inner-glow"></div>

        {/* Random energy spikes around the core */}
        <div className="energy-spikes">
          {Array.from({ length: 15 }, (_, i) => (
            <div
              key={i}
              className="spike"
              style={{
                '--i': i,
                '--spike-variation': Math.random(),
                transform: `rotate(${i * 24}deg)`,
                animationDelay: `${Math.random() * 4}s`,
              } as React.CSSProperties}
            ></div>
          ))}
        </div>
      </div>

      {/* Subtle overlay for depth */}
      <div className="ambient-overlay"></div>
    </div>
  );
};

export default StarterAnimation;