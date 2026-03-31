import { useEffect, useRef, useState } from "react";

export default function FloatingButterfly() {
  const [pos, setPos] = useState({ x: window.innerWidth - 120, y: window.innerHeight - 160 });
  const [flipped, setFlipped] = useState(false);
  const [moving, setMoving] = useState(false);
  const posRef = useRef(pos);
  const targetRef = useRef({ x: window.innerWidth - 120, y: window.innerHeight - 160 });
  const animRef = useRef<number>();
  const moveTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX + 30, y: e.clientY - 60 };
      setMoving(true);
      clearTimeout(moveTimerRef.current);
      moveTimerRef.current = setTimeout(() => setMoving(false), 200);
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  useEffect(() => {
    const loop = () => {
      const cur = posRef.current;
      const tgt = targetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;
      const newPos = { x: cur.x + dx * 0.07, y: cur.y + dy * 0.07 };
      posRef.current = newPos;
      setPos({ ...newPos });
      if (Math.abs(dx) > 3) setFlipped(dx < 0);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current!);
  }, []);

  return (
    <>
      <style>{`
        @keyframes idleFloat {
          0%, 100% { transform: translateY(0px) rotate(-3deg); }
          50% { transform: translateY(-8px) rotate(3deg); }
        }
        @keyframes wingFlapFast {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.75); }
        }
        .bf-idle { animation: idleFloat 2.5s ease-in-out infinite; }
        .bf-moving { animation: wingFlapFast 0.25s ease-in-out infinite; }
      `}</style>
      <div
        style={{
          position: "fixed",
          left: pos.x,
          top: pos.y,
          zIndex: 9999,
          pointerEvents: "none",
          transform: `scaleX(${flipped ? -1 : 1})`,
          transformOrigin: "center",
          willChange: "left, top",
        }}
      >
        <img
          src="/butterfly-mascot.png"
          alt="BabyNemo"
          className={moving ? "bf-moving" : "bf-idle"}
          style={{
            width: "100px",
            height: "100px",
            objectFit: "contain",
            filter: "drop-shadow(0 0 14px rgba(0,212,255,0.9))",
            display: "block",
          }}
        />
      </div>
    </>
  );
}
