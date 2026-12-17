"use client";

import { useEffect, useRef, useState } from "react";

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ≈ 213.6

interface Props {
  seconds: number;         // total seconds to count down from
  onExpire?: () => void;
  strokeColor?: string;    // ring fill colour (theme-dependent)
  trackColor?: string;     // background ring colour
  size?: number;           // SVG square size in px (default 80)
}

export function CountdownRing({
  seconds,
  onExpire,
  strokeColor = "currentColor",
  trackColor = "rgba(255,255,255,0.15)",
  size = 80,
}: Props) {
  const [remaining, setRemaining] = useState(seconds);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(seconds);
    expiredRef.current = false;
  }, [seconds]);

  useEffect(() => {
    if (remaining <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        onExpire?.();
      }
      return;
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining, onExpire]);

  const progress = Math.max(0, remaining / seconds);
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const label = mins > 0
    ? `${mins}:${String(secs).padStart(2, "0")}`
    : `${remaining}s`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="timer"
      aria-label={`${remaining} seconds remaining`}
      style={{ transform: "rotate(-90deg)" }}
    >
      {/* Background track */}
      <circle
        cx="40" cy="40" r={RADIUS}
        fill="none"
        stroke={trackColor}
        strokeWidth="6"
      />
      {/* Progress arc */}
      <circle
        cx="40" cy="40" r={RADIUS}
        fill="none"
        stroke={strokeColor}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        style={{ transition: "stroke-dashoffset 0.9s linear" }}
      />
      {/* Label — rotated back to read correctly */}
      <text
        x="40" y="40"
        dominantBaseline="middle"
        textAnchor="middle"
        fill={strokeColor}
        fontSize="13"
        fontWeight="700"
        fontFamily="var(--font-space-mono, monospace)"
        style={{ transform: "rotate(90deg)", transformOrigin: "40px 40px" }}
      >
        {label}
      </text>
    </svg>
  );
}
