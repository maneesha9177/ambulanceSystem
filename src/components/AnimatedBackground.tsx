import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  alphaSpeed: number;
}

export const AnimatedBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Check reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Palette: Sky blue (#62C4F2), Baby pink (#F6B8D0), Mint green (#8BE0B1), Light orange (#FFBF86), Warm yellow (#FFE27A)
    const colors = [
      'rgba(98, 196, 242, ',   // Sky Blue
      'rgba(246, 184, 208, ',  // Baby Pink
      'rgba(139, 224, 177, ',  // Mint Green
      'rgba(255, 191, 134, ',  // Soft Orange
      'rgba(255, 226, 122, ',  // Warm Yellow
    ];

    const particleCount = prefersReducedMotion ? 12 : Math.min(30, Math.floor(width / 45));
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: prefersReducedMotion ? 0 : (Math.random() - 0.5) * 0.3,
        vy: prefersReducedMotion ? 0 : (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 3 + 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: Math.random() * 0.4 + 0.15,
        alphaSpeed: prefersReducedMotion ? 0 : (Math.random() - 0.5) * 0.006,
      });
    }

    let time = 0;

    const render = () => {
      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
        time += 0.008;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Slow-moving soft ambient radial gradients behind content
      // Sky Blue (top-left quadrant)
      const grad1 = ctx.createRadialGradient(
        width * 0.2 + (prefersReducedMotion ? 0 : Math.sin(time * 0.3) * 60),
        height * 0.2 + (prefersReducedMotion ? 0 : Math.cos(time * 0.25) * 50),
        20,
        width * 0.2,
        height * 0.2,
        width * 0.45
      );
      grad1.addColorStop(0, 'rgba(98, 196, 242, 0.08)');
      grad1.addColorStop(1, 'rgba(98, 196, 242, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      // Baby Pink (top-right quadrant)
      const grad2 = ctx.createRadialGradient(
        width * 0.8 + (prefersReducedMotion ? 0 : Math.cos(time * 0.35) * 50),
        height * 0.3 + (prefersReducedMotion ? 0 : Math.sin(time * 0.3) * 40),
        20,
        width * 0.8,
        height * 0.3,
        width * 0.4
      );
      grad2.addColorStop(0, 'rgba(246, 184, 208, 0.08)');
      grad2.addColorStop(1, 'rgba(246, 184, 208, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // Mint Green & Soft Orange (bottom quadrant)
      const grad3 = ctx.createRadialGradient(
        width * 0.5 + (prefersReducedMotion ? 0 : Math.sin(time * 0.25) * 70),
        height * 0.8 + (prefersReducedMotion ? 0 : Math.cos(time * 0.3) * 40),
        20,
        width * 0.5,
        height * 0.8,
        width * 0.45
      );
      grad3.addColorStop(0, 'rgba(139, 224, 177, 0.07)');
      grad3.addColorStop(0.5, 'rgba(255, 191, 134, 0.04)');
      grad3.addColorStop(1, 'rgba(139, 224, 177, 0)');
      ctx.fillStyle = grad3;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle medical pulse wave line across bottom
      ctx.beginPath();
      const waveY = height * 0.92;
      ctx.moveTo(0, waveY);
      for (let x = 0; x < width; x += 6) {
        const pulse = Math.sin((x / 140) + time * 1.5);
        const yOffset = Math.sin(x / 40) * 4 + pulse * 2;
        ctx.lineTo(x, waveY + yOffset);
      }
      ctx.strokeStyle = 'rgba(98, 196, 242, 0.06)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 3. Floating soft particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha += p.alphaSpeed;

        if (p.alpha > 0.55 || p.alpha < 0.12) {
          p.alphaSpeed = -p.alphaSpeed;
        }

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.alpha})`;
        ctx.fill();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};
