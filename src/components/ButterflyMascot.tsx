import { useEffect, useRef, useState } from "react";

interface Props {
  size?: number;
  interactive?: boolean;
}

export default function ButterflyMascot({ size = 160, interactive = true }: Props) {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Eyes follow mouse
  useEffect(() => {
    if (!interactive) return;
    const handleMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = 3;
      setEyeOffset({
        x: (dx / Math.max(dist, 1)) * Math.min(dist / 40, maxDist),
        y: (dy / Math.max(dist, 1)) * Math.min(dist / 40, maxDist),
      });
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, [interactive]);

  // Auto blink
  useEffect(() => {
    const interval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
    }, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, []);

  const s = size;
  const cx = s / 2;
  const cy = s / 2;

  return (
    <div ref={ref} style={{ width: s, height: s, display: "inline-block", cursor: "none" }}>
      <style>{`
        @keyframes wingFlap {
          0%, 100% { transform-origin: center; transform: scaleX(1) rotateY(0deg); }
          50% { transform: scaleX(0.85) rotateY(8deg); }
        }
        @keyframes wingFlapR {
          0%, 100% { transform-origin: center; transform: scaleX(1) rotateY(0deg); }
          50% { transform: scaleX(0.85) rotateY(-8deg); }
        }
        @keyframes bodyFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes glowPulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes antennae {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(3deg); }
        }
        .wing-left { animation: wingFlap 1.8s ease-in-out infinite; transform-origin: right center; }
        .wing-right { animation: wingFlapR 1.8s ease-in-out infinite; transform-origin: left center; }
        .body-group { animation: bodyFloat 3s ease-in-out infinite; }
        .glow-filter { animation: glowPulse 2s ease-in-out infinite; }
        .ant-left { animation: antennae 2s ease-in-out infinite; transform-origin: bottom center; }
        .ant-right { animation: antennae 2s ease-in-out infinite reverse; transform-origin: bottom center; }
      `}</style>

      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="wingGradL" cx="60%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#7B2FFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#0B0F19" stopOpacity="0.3" />
          </radialGradient>
          <radialGradient id="wingGradR" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#7B2FFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#0B0F19" stopOpacity="0.3" />
          </radialGradient>
          <radialGradient id="bodyGrad" cx="40%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#1E3A5F" />
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="softGlow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Outer glow */}
        <ellipse className="glow-filter" cx={cx} cy={cy} rx={s * 0.42} ry={s * 0.38} fill="rgba(0,212,255,0.06)" filter="url(#softGlow)" />

        {/* LEFT WING */}
        <g className="wing-left">
          <path
            d={`M ${cx} ${cy - 5}
               C ${cx - s*0.08} ${cy - s*0.32}
                 ${cx - s*0.38} ${cy - s*0.36}
                 ${cx - s*0.42} ${cy - s*0.08}
               C ${cx - s*0.44} ${cy + s*0.12}
                 ${cx - s*0.28} ${cy + s*0.22}
                 ${cx} ${cy + s*0.08} Z`}
            fill="url(#wingGradL)"
            stroke="#00D4FF"
            strokeWidth="0.8"
            opacity="0.92"
            filter="url(#glow)"
          />
          {/* Wing lower */}
          <path
            d={`M ${cx} ${cy + s*0.08}
               C ${cx - s*0.18} ${cy + s*0.14}
                 ${cx - s*0.32} ${cy + s*0.28}
                 ${cx - s*0.22} ${cy + s*0.34}
               C ${cx - s*0.1} ${cy + s*0.38}
                 ${cx - s*0.04} ${cy + s*0.28}
                 ${cx} ${cy + s*0.08} Z`}
            fill="url(#wingGradL)"
            stroke="#7B2FFF"
            strokeWidth="0.6"
            opacity="0.8"
          />
          {/* Wing veins */}
          <line x1={cx - s*0.04} y1={cy - s*0.02} x2={cx - s*0.32} y2={cy - s*0.22} stroke="#00D4FF" strokeWidth="0.6" opacity="0.5" />
          <line x1={cx - s*0.04} y1={cy + s*0.02} x2={cx - s*0.28} y2={cy + s*0.14} stroke="#00D4FF" strokeWidth="0.6" opacity="0.5" />
          {/* Wing circle detail */}
          <circle cx={cx - s*0.28} cy={cy - s*0.1} r={s*0.04} fill="none" stroke="#00D4FF" strokeWidth="1" opacity="0.7" />
          <circle cx={cx - s*0.28} cy={cy - s*0.1} r={s*0.015} fill="#00D4FF" opacity="0.9" />
        </g>

        {/* RIGHT WING */}
        <g className="wing-right">
          <path
            d={`M ${cx} ${cy - 5}
               C ${cx + s*0.08} ${cy - s*0.32}
                 ${cx + s*0.38} ${cy - s*0.36}
                 ${cx + s*0.42} ${cy - s*0.08}
               C ${cx + s*0.44} ${cy + s*0.12}
                 ${cx + s*0.28} ${cy + s*0.22}
                 ${cx} ${cy + s*0.08} Z`}
            fill="url(#wingGradR)"
            stroke="#00D4FF"
            strokeWidth="0.8"
            opacity="0.92"
            filter="url(#glow)"
          />
          <path
            d={`M ${cx} ${cy + s*0.08}
               C ${cx + s*0.18} ${cy + s*0.14}
                 ${cx + s*0.32} ${cy + s*0.28}
                 ${cx + s*0.22} ${cy + s*0.34}
               C ${cx + s*0.1} ${cy + s*0.38}
                 ${cx + s*0.04} ${cy + s*0.28}
                 ${cx} ${cy + s*0.08} Z`}
            fill="url(#wingGradR)"
            stroke="#7B2FFF"
            strokeWidth="0.6"
            opacity="0.8"
          />
          <line x1={cx + s*0.04} y1={cy - s*0.02} x2={cx + s*0.32} y2={cy - s*0.22} stroke="#00D4FF" strokeWidth="0.6" opacity="0.5" />
          <line x1={cx + s*0.04} y1={cy + s*0.02} x2={cx + s*0.28} y2={cy + s*0.14} stroke="#00D4FF" strokeWidth="0.6" opacity="0.5" />
          <circle cx={cx + s*0.28} cy={cy - s*0.1} r={s*0.04} fill="none" stroke="#00D4FF" strokeWidth="1" opacity="0.7" />
          <circle cx={cx + s*0.28} cy={cy - s*0.1} r={s*0.015} fill="#00D4FF" opacity="0.9" />
        </g>

        {/* BODY GROUP */}
        <g className="body-group">
          {/* Antennae */}
          <g className="ant-left">
            <line x1={cx - s*0.04} y1={cy - s*0.18} x2={cx - s*0.14} y2={cy - s*0.38} stroke="#00D4FF" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
            <circle cx={cx - s*0.14} cy={cy - s*0.38} r={s*0.025} fill="#00D4FF" filter="url(#glow)" />
          </g>
          <g className="ant-right">
            <line x1={cx + s*0.04} y1={cy - s*0.18} x2={cx + s*0.14} y2={cy - s*0.38} stroke="#00D4FF" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
            <circle cx={cx + s*0.14} cy={cy - s*0.38} r={s*0.025} fill="#00D4FF" filter="url(#glow)" />
          </g>

          {/* Head */}
          <circle cx={cx} cy={cy - s*0.1} r={s*0.14} fill="url(#bodyGrad)" stroke="#00D4FF" strokeWidth="0.8" />

          {/* Eyes */}
          <g>
            {/* Left eye white */}
            <ellipse cx={cx - s*0.055} cy={cy - s*0.115} rx={s*0.038} ry={blink ? s*0.004 : s*0.042} fill="white" />
            {/* Left pupil */}
            {!blink && <circle cx={cx - s*0.055 + eyeOffset.x} cy={cy - s*0.115 + eyeOffset.y} r={s*0.022} fill="#7B2FFF" />}
            {!blink && <circle cx={cx - s*0.055 + eyeOffset.x} cy={cy - s*0.115 + eyeOffset.y} r={s*0.01} fill="#00D4FF" />}
            {!blink && <circle cx={cx - s*0.048 + eyeOffset.x} cy={cy - s*0.125 + eyeOffset.y} r={s*0.006} fill="white" opacity="0.8" />}

            {/* Right eye white */}
            <ellipse cx={cx + s*0.055} cy={cy - s*0.115} rx={s*0.038} ry={blink ? s*0.004 : s*0.042} fill="white" />
            {/* Right pupil */}
            {!blink && <circle cx={cx + s*0.055 + eyeOffset.x} cy={cy - s*0.115 + eyeOffset.y} r={s*0.022} fill="#7B2FFF" />}
            {!blink && <circle cx={cx + s*0.055 + eyeOffset.x} cy={cy - s*0.115 + eyeOffset.y} r={s*0.01} fill="#00D4FF" />}
            {!blink && <circle cx={cx + s*0.062 + eyeOffset.x} cy={cy - s*0.125 + eyeOffset.y} r={s*0.006} fill="white" opacity="0.8" />}
          </g>

          {/* Smile */}
          <path d={`M ${cx - s*0.04} ${cy - s*0.055} Q ${cx} ${cy - s*0.03} ${cx + s*0.04} ${cy - s*0.055}`} stroke="#00D4FF" strokeWidth="1.2" fill="none" strokeLinecap="round" />

          {/* Body */}
          <ellipse cx={cx} cy={cy + s*0.1} rx={s*0.055} ry={s*0.12} fill="url(#bodyGrad)" stroke="#00D4FF" strokeWidth="0.6" />

          {/* Body segments */}
          <line x1={cx - s*0.04} y1={cy + s*0.08} x2={cx + s*0.04} y2={cy + s*0.08} stroke="#00D4FF" strokeWidth="0.5" opacity="0.5" />
          <line x1={cx - s*0.04} y1={cy + s*0.14} x2={cx + s*0.04} y2={cy + s*0.14} stroke="#00D4FF" strokeWidth="0.5" opacity="0.5" />
        </g>
      </svg>
    </div>
  );
}
