import type { CSSProperties } from "react";

type ParticleStyle = CSSProperties & {
  "--particle-x": string;
  "--particle-bottom": string;
  "--particle-duration": string;
  "--particle-delay": string;
  "--particle-rise": string;
  "--particle-size": string;
};

const PARTICLES = Array.from({ length: 24 }, (_, index) => ({
  index,
  style: {
    "--particle-x": `${(index * 41 + 8) % 94}%`,
    "--particle-bottom": `${(index * 17) % 66}%`,
    "--particle-duration": `${2.8 + (index % 5) * 0.45}s`,
    "--particle-delay": `${-((index * 0.83) % 4.5)}s`,
    "--particle-rise": `${120 + (index % 5) * 52}px`,
    "--particle-size": `${index % 6 === 0 ? 6 : index % 3 === 0 ? 4 : 3}px`,
  } as ParticleStyle,
}));

export function StreamerParticles() {
  return (
    <span className="fx-particles" aria-hidden="true">
      {PARTICLES.map((particle) => (
        <span
          className="fx-particle"
          key={particle.index}
          style={particle.style}
        />
      ))}
    </span>
  );
}
