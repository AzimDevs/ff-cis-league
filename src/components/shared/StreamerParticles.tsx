const PARTICLES = Array.from({ length: 8 }, (_, index) => index);

export function StreamerParticles() {
  return (
    <span className="fx-particles" aria-hidden="true">
      {PARTICLES.map((particle) => (
        <span className="fx-particle" key={particle} />
      ))}
    </span>
  );
}
