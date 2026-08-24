/**
 * WeatherSense AI - Dynamic Weather Particle Canvas Engine
 * High-performance 60fps canvas particle simulation for rain, lightning, clouds, snow, and sunbeams.
 */

export class WeatherCanvasFX {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.animationId = null;
    this.condition = 'rain'; // 'rain', 'thunderstorm', 'snow', 'clouds', 'clear', 'fog'
    this.particles = [];
    this.lightningTimer = 0;
    this.flashOpacity = 0;

    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);

    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = this.canvas.width = rect.width;
    this.height = this.canvas.height = rect.height;
    this.initParticles();
  }

  setCondition(wmoCode) {
    // Determine condition from WMO code
    if ([95, 96, 99].includes(wmoCode)) {
      this.condition = 'thunderstorm';
    } else if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(wmoCode)) {
      this.condition = 'rain';
    } else if ([71, 73, 75, 85, 86].includes(wmoCode)) {
      this.condition = 'snow';
    } else if ([45, 48].includes(wmoCode)) {
      this.condition = 'fog';
    } else if ([1, 2, 3].includes(wmoCode)) {
      this.condition = 'clouds';
    } else {
      this.condition = 'clear';
    }

    this.initParticles();
  }

  initParticles() {
    this.particles = [];
    const count = this.condition === 'rain' || this.condition === 'thunderstorm' 
      ? Math.min(80, Math.floor(this.width / 8)) 
      : (this.condition === 'snow' ? 50 : 25);

    for (let i = 0; i < count; i++) {
      this.particles.push(this.createParticle());
    }
  }

  createParticle() {
    if (this.condition === 'rain' || this.condition === 'thunderstorm') {
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        length: 12 + Math.random() * 16,
        speed: 8 + Math.random() * 7,
        thickness: 1 + Math.random() * 1.5,
        opacity: 0.3 + Math.random() * 0.4
      };
    } else if (this.condition === 'snow') {
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1.5 + Math.random() * 2.5,
        speedY: 0.8 + Math.random() * 1.5,
        speedX: (Math.random() - 0.5) * 0.8,
        opacity: 0.4 + Math.random() * 0.5
      };
    } else if (this.condition === 'clouds' || this.condition === 'fog') {
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 40 + Math.random() * 60,
        speedX: 0.2 + Math.random() * 0.3,
        opacity: 0.05 + Math.random() * 0.08
      };
    } else {
      // Clear / Sunny Sunbeam particles
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1 + Math.random() * 2,
        speedY: -0.3 - Math.random() * 0.4,
        speedX: (Math.random() - 0.5) * 0.4,
        opacity: 0.2 + Math.random() * 0.4
      };
    }
  }

  start() {
    if (!this.animationId) {
      this.animate();
    }
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  animate() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Lightning Flash in Thunderstorm
    if (this.condition === 'thunderstorm') {
      this.lightningTimer++;
      if (this.lightningTimer > 180 && Math.random() < 0.03) {
        this.flashOpacity = 0.65;
        this.lightningTimer = 0;
      }
      if (this.flashOpacity > 0) {
        this.ctx.fillStyle = `rgba(220, 235, 255, ${this.flashOpacity})`;
        this.ctx.fillRect(0, 0, this.width, this.height);
        this.flashOpacity -= 0.05;
      }
    }

    // Render Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      if (this.condition === 'rain' || this.condition === 'thunderstorm') {
        this.ctx.strokeStyle = `rgba(180, 215, 255, ${p.opacity})`;
        this.ctx.lineWidth = p.thickness;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x - 2, p.y + p.length);
        this.ctx.stroke();

        p.y += p.speed;
        p.x -= 0.8; // subtle wind angle

        if (p.y > this.height) {
          p.y = -p.length;
          p.x = Math.random() * this.width;
        }
      } else if (this.condition === 'snow') {
        this.ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y > this.height) {
          p.y = -p.radius;
          p.x = Math.random() * this.width;
        }
      } else if (this.condition === 'clouds' || this.condition === 'fog') {
        const gradient = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        gradient.addColorStop(0, `rgba(255, 255, 255, ${p.opacity})`);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();

        p.x += p.speedX;
        if (p.x - p.radius > this.width) {
          p.x = -p.radius;
          p.y = Math.random() * this.height;
        }
      } else {
        // Sunbeam mote
        this.ctx.fillStyle = `rgba(255, 240, 180, ${p.opacity})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y < 0) {
          p.y = this.height + p.radius;
          p.x = Math.random() * this.width;
        }
      }
    }

    this.animationId = requestAnimationFrame(this.animate);
  }
}
