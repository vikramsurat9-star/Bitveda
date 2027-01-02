import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { computeTiltAngles } from '../utils/scene3d';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  glareOpacity?: number;
}

export function TiltCard3D({
  children,
  className = '',
  maxTilt = 2.6,
  glare = true,
  glareOpacity = 0.14,
}: TiltCard3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [transform, setTransform] = useState('perspective(1200px) rotateX(0deg) rotateY(0deg)');
  const [glarePos, setGlarePos] = useState({ x: 50, y: 20, active: false });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const { rotateX, rotateY } = computeTiltAngles(normX, normY, maxTilt);

      setTransform(
        `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(0)`
      );
      if (glare) {
        setGlarePos({
          x: ((event.clientX - rect.left) / rect.width) * 100,
          y: ((event.clientY - rect.top) / rect.height) * 100,
          active: true,
        });
      }
    },
    [glare, maxTilt, reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    setTransform('perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0)');
    setGlarePos((prev) => ({ ...prev, active: false }));
  }, []);

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: reducedMotion ? undefined : transform,
        transformStyle: 'preserve-3d',
        transition: glarePos.active
          ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)'
          : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {glare && !reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <div
            className="h-full w-full transition-opacity duration-300"
            style={{
              opacity: glarePos.active ? glareOpacity : 0,
              background: `radial-gradient(circle 280px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.85), rgba(255,255,255,0) 70%)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
