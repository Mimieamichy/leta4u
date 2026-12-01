"use client";

import React from "react";

interface GirlWritingSceneProps {
  motionActive: boolean;
}

export function GirlWritingScene({ motionActive }: GirlWritingSceneProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#2E2B1A] via-[#15273B] to-[#0B1520]"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id="roomGlow" cx="72%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#F3C178" stopOpacity="0.34" />
            <stop offset="45%" stopColor="#D69249" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#2E2B1A" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="lampCone" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#FBE0A6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F3C178" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="windowSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0C1724" />
            <stop offset="100%" stopColor="#1D354E" />
          </linearGradient>

          <linearGradient id="deskWood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2A201D" />
            <stop offset="50%" stopColor="#3B2B25" />
            <stop offset="100%" stopColor="#241B18" />
          </linearGradient>
        </defs>

        {/* Room wall & warm ambient glow */}
        <rect width="1440" height="900" fill="#112031" />
        <rect
          width="1440"
          height="900"
          fill="url(#roomGlow)"
          className={motionActive ? "animate-lamp-glow" : ""}
        />

        {/* Evening Window on the right-back */}
        <g transform="translate(880, 110)">
          <rect
            x="0"
            y="0"
            width="290"
            height="360"
            rx="145"
            fill="url(#windowSky)"
            stroke="#243C56"
            strokeWidth="12"
          />
          {/* Crescent Moon */}
          <path
            d="M 210 85 A 28 28 0 1 0 238 124 A 22 22 0 1 1 210 85 Z"
            fill="#F0E5DB"
            fillOpacity="0.85"
          />
          {/* Twinkling Stars */}
          <circle
            cx="78"
            cy="110"
            r="2.5"
            fill="#F0E5DB"
            className={motionActive ? "animate-twinkle-star" : ""}
          />
          <circle
            cx="145"
            cy="72"
            r="2"
            fill="#F0E5DB"
            style={{ animationDelay: "0.9s" }}
            className={motionActive ? "animate-twinkle-star" : ""}
          />
          <circle
            cx="112"
            cy="168"
            r="2"
            fill="#F0E5DB"
            style={{ animationDelay: "1.6s" }}
            className={motionActive ? "animate-twinkle-star" : ""}
          />
          <circle
            cx="215"
            cy="185"
            r="2.2"
            fill="#F0E5DB"
            style={{ animationDelay: "2.1s" }}
            className={motionActive ? "animate-twinkle-star" : ""}
          />
          {/* Window mullions */}
          <line
            x1="145"
            y1="6"
            x2="145"
            y2="354"
            stroke="#243C56"
            strokeWidth="6"
          />
          <line
            x1="6"
            y1="210"
            x2="284"
            y2="210"
            stroke="#243C56"
            strokeWidth="6"
          />
        </g>

        {/* Subtle bookshelf silhouette on left */}
        <g opacity="0.45">
          <rect x="70" y="180" width="180" height="10" rx="4" fill="#1D334A" />
          <rect x="92" y="120" width="22" height="60" rx="2" fill="#2A4663" />
          <rect x="118" y="130" width="18" height="50" rx="2" fill="#3A5B7C" />
          <rect x="140" y="114" width="24" height="66" rx="2" fill="#233B54" />
          <rect x="180" y="142" width="32" height="38" rx="6" fill="#2C4966" />
        </g>

        {/* Desk Lamp */}
        <g transform="translate(1150, 390)">
          <polygon points="35,45 -140,260 150,260" fill="url(#lampCone)" />
          <path
            d="M 55 250 L 55 90 Q 55 30 20 35"
            fill="none"
            stroke="#D2A76E"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <ellipse cx="55" cy="252" rx="34" ry="8" fill="#B98A4E" />
          <path d="M -5 50 L 55 50 L 38 15 L 12 15 Z" fill="#E9C48A" />
        </g>

        {/* Wooden Desk */}
        <rect x="0" y="640" width="1440" height="260" fill="url(#deskWood)" />
        <line
          x1="0"
          y1="640"
          x2="1440"
          y2="640"
          stroke="#5A4237"
          strokeWidth="4"
        />

        {/* Steaming Mug on the desk */}
        <g transform="translate(1130, 588)">
          <rect x="0" y="16" width="44" height="42" rx="8" fill="#F0E5DB" />
          <path
            d="M 44 24 C 58 24 58 46 44 46"
            fill="none"
            stroke="#F0E5DB"
            strokeWidth="5"
          />
          <path
            d="M 14 6 Q 8 -6 16 -16"
            fill="none"
            stroke="#F0E5DB"
            strokeWidth="2.5"
            strokeLinecap="round"
            className={motionActive ? "animate-steam-rise" : ""}
          />
          <path
            d="M 28 8 Q 34 -4 26 -14"
            fill="none"
            stroke="#F0E5DB"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ animationDelay: "1.4s" }}
            className={motionActive ? "animate-steam-rise" : ""}
          />
        </g>

        {/* Open Journal Book on Desk */}
        <g transform="translate(835, 608)">
          {/* Book cover */}
          <path
            d="M -10 38 L 125 22 L 260 38 L 250 56 L 125 42 L 0 56 Z"
            fill="#474329"
          />
          {/* Left & Right Cream Pages */}
          <path
            d="M 4 36 Q 65 22 125 32 L 125 44 Q 65 34 4 46 Z"
            fill="#F0E5DB"
          />
          <path
            d="M 125 32 Q 185 22 246 36 L 246 46 Q 185 34 125 44 Z"
            fill="#E6D9CC"
          />
          {/* Faint written lines */}
          <line
            x1="28"
            y1="34"
            x2="105"
            y2="31"
            stroke="#8C8668"
            strokeWidth="1.5"
            strokeOpacity="0.6"
          />
          <line
            x1="142"
            y1="31"
            x2="215"
            y2="34"
            stroke="#8C8668"
            strokeWidth="1.5"
            strokeOpacity="0.6"
          />
        </g>

        {/* Black Girl Writing at the Desk */}
        <g
          transform="translate(875, 360)"
          className={motionActive ? "animate-gentle-breathe" : ""}
        >
          {/* Natural Afro Puffs / Hair */}
          <circle cx="138" cy="48" r="34" fill="#1B1311" />
          <circle cx="96" cy="76" r="30" fill="#1B1311" />
          <circle cx="145" cy="84" r="36" fill="#1B1311" />

          {/* Cozy Sweater Torso */}
          <path
            d="M 65 160 Q 125 142 178 168 L 205 280 L 45 280 Z"
            fill="#C98A6B"
          />
          {/* Sweater collar */}
          <path
            d="M 96 154 Q 125 168 152 156"
            fill="none"
            stroke="#F0E5DB"
            strokeOpacity="0.3"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Neck & Head (warm deep brown skin tone) */}
          <rect x="108" y="126" width="26" height="32" rx="10" fill="#6D432D" />
          <ellipse
            cx="116"
            cy="96"
            rx="34"
            ry="38"
            transform="rotate(-12 116 96)"
            fill="#7B4C34"
          />
          {/* Soft highlight & calm closed/downward gaze */}
          <path
            d="M 94 98 Q 101 103 108 98"
            fill="none"
            stroke="#2B1911"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M 98 114 Q 106 118 113 114"
            fill="none"
            stroke="#4A2B1B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Left resting arm on book */}
          <path
            d="M 75 182 Q 46 235 82 268 L 116 266"
            fill="none"
            stroke="#C98A6B"
            strokeWidth="28"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="118" cy="268" rx="14" ry="9" fill="#7B4C34" />

          {/* Right Writing Arm, Hand & Pen (2D Animated Writing Motion) */}
          <g className={motionActive ? "animate-write-hand" : ""}>
            <path
              d="M 162 184 Q 186 235 142 264"
              fill="none"
              stroke="#B87859"
              strokeWidth="26"
              strokeLinecap="round"
            />
            <ellipse cx="136" cy="265" rx="14" ry="9" fill="#7B4C34" />
            {/* Fountain Pen */}
            <line
              x1="138"
              y1="262"
              x2="112"
              y2="278"
              stroke="#F0E5DB"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="111" cy="279" r="2" fill="#E9C48A" />
          </g>
        </g>
      </svg>

      {/* Soft readability scrim (stronger on left/center where text sits) */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2E2B1A]/85 via-[#2E2B1A]/55 to-[#2E2B1A]/35" />
    </div>
  );
}
