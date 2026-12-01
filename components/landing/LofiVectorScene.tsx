"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface LofiVectorSceneProps {
  reducedMotion: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

export function LofiVectorScene({
  reducedMotion,
  scrollContainerRef,
}: LofiVectorSceneProps) {
  const sceneGroupRef = useRef<SVGGElement>(null);
  const characterGroupRef = useRef<SVGGElement>(null);
  const writingArmRef = useRef<SVGGElement>(null);
  const inkLine1Ref = useRef<SVGLineElement>(null);
  const inkLine2Ref = useRef<SVGLineElement>(null);
  const leafLeftRef = useRef<SVGPathElement>(null);
  const leafMidRef = useRef<SVGPathElement>(null);
  const leafRightRef = useRef<SVGPathElement>(null);
  const starsRef = useRef<SVGGElement>(null);
  const wallArtRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      // Seamless looping breathing / posture sway
      if (characterGroupRef.current) {
        gsap.to(characterGroupRef.current, {
          y: -4,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // Graceful looping pen & hand writing motion across the open journal
      if (writingArmRef.current) {
        const writeTl = gsap.timeline({ repeat: -1 });
        writeTl
          .to(writingArmRef.current, {
            x: 16,
            y: -3,
            rotation: -3,
            duration: 1.4,
            ease: "sine.inOut",
          })
          .to(writingArmRef.current, {
            x: 28,
            y: 2,
            rotation: 2,
            duration: 1.3,
            ease: "sine.inOut",
          })
          .to(writingArmRef.current, {
            x: 6,
            y: 4,
            rotation: -1,
            duration: 1.1,
            ease: "sine.inOut",
          })
          .to(writingArmRef.current, {
            x: 0,
            y: 0,
            rotation: 0,
            duration: 1.2,
            ease: "sine.inOut",
          });
      }

      // Subtle writing ink shimmer
      if (inkLine1Ref.current && inkLine2Ref.current) {
        gsap.fromTo(
          [inkLine1Ref.current, inkLine2Ref.current],
          { strokeDashoffset: 60 },
          {
            strokeDashoffset: 0,
            duration: 2.5,
            stagger: 0.9,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          }
        );
      }

      // Minimalist plant leaves swaying gently in the background
      [
        { ref: leafLeftRef, rot: -4, dur: 4.2 },
        { ref: leafMidRef, rot: 3, dur: 5.0 },
        { ref: leafRightRef, rot: 5, dur: 3.8 },
      ].forEach(({ ref, rot, dur }) => {
        if (!ref.current) return;
        gsap.to(ref.current, {
          rotation: rot,
          transformOrigin: "bottom center",
          duration: dur,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      });

      // Twinkling lofi stars & dots
      if (starsRef.current) {
        gsap.to(starsRef.current.children, {
          opacity: 0.45,
          scale: 0.85,
          transformOrigin: "center",
          duration: 2.2,
          stagger: { each: 0.35, from: "random" },
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // ScrollTrigger subtle parallax & storytelling zoom
      const triggerEl = scrollContainerRef.current;
      if (triggerEl && sceneGroupRef.current && wallArtRef.current) {
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: triggerEl,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.1,
          },
        });

        scrollTl
          .to(sceneGroupRef.current, {
            scale: 1.08,
            x: -35,
            y: -15,
            transformOrigin: "70% 55%",
            ease: "none",
          })
          .to(
            wallArtRef.current,
            {
              y: -28,
              ease: "none",
            },
            "<"
          );
      }
    });

    return () => ctx.revert();
  }, [reducedMotion, scrollContainerRef]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#FAF1E6]"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        {/* Soft Cream Background & Warm Organic Shapes */}
        <rect width="1440" height="900" fill="#FAF1E6" />
        <path
          d="M 560 540 C 560 310 790 190 1030 220 C 1270 250 1390 420 1360 640 C 1330 820 1100 860 880 840 C 680 820 560 720 560 540 Z"
          fill="#F4E2D0"
        />

        <g ref={sceneGroupRef}>
          {/* Framed Geometric Wall Art (Corporate Memphis aesthetic) */}
          <g ref={wallArtRef}>
            <rect
              x="720"
              y="70"
              width="250"
              height="210"
              rx="8"
              fill="#F5E7D8"
              stroke="#474329"
              strokeOpacity="0.12"
              strokeWidth="2"
            />
            <path
              d="M 760 115 Q 845 90 925 160 L 925 250 L 760 250 Z"
              fill="#D96B43"
              fillOpacity="0.85"
            />
            <circle cx="885" cy="145" r="34" fill="#474329" />

            <rect
              x="1005"
              y="95"
              width="175"
              height="185"
              rx="8"
              fill="#F5E7D8"
              stroke="#474329"
              strokeOpacity="0.12"
              strokeWidth="2"
            />
            <path
              d="M 1045 245 C 1045 170 1135 165 1140 245 Z"
              fill="#E5A93C"
            />
            <circle cx="1095" cy="155" r="22" fill="#2A5B63" />
          </g>

          {/* Minimalist Potted Plant (swaying leaves) */}
          <g transform="translate(650, 340)">
            {/* Leaves */}
            <path
              ref={leafLeftRef}
              d="M 95 280 C 45 200 18 110 42 50 C 78 95 102 180 105 280 Z"
              fill="#5C7A58"
            />
            <path
              ref={leafMidRef}
              d="M 105 280 C 90 170 96 75 128 22 C 152 80 148 180 120 280 Z"
              fill="#3F5E48"
            />
            <path
              ref={leafRightRef}
              d="M 118 280 C 142 195 182 125 212 85 C 202 150 168 220 132 280 Z"
              fill="#6E8E68"
            />
            {/* Clean Terracotta / Cream Planter */}
            <path
              d="M 48 275 L 172 275 L 154 385 L 66 385 Z"
              fill="#D96B43"
            />
            <line
              x1="48"
              y1="305"
              x2="170"
              y2="305"
              stroke="#FAF1E6"
              strokeWidth="3"
              strokeOpacity="0.45"
            />
          </g>

          {/* Minimalist Desk */}
          <g>
            {/* Desk Legs */}
            <line
              x1="740"
              y1="560"
              x2="680"
              y2="825"
              stroke="#474329"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <line
              x1="1280"
              y1="560"
              x2="1320"
              y2="825"
              stroke="#474329"
              strokeWidth="8"
              strokeLinecap="round"
            />
            {/* Desk Surface */}
            <rect
              x="685"
              y="542"
              width="650"
              height="20"
              rx="10"
              fill="#474329"
            />
          </g>

          {/* Stack of Books on Desk */}
          <g transform="translate(730, 445)">
            <rect x="0" y="15" width="38" height="82" rx="4" fill="#474329" />
            <rect x="42" y="0" width="44" height="97" rx="4" fill="#D96B43" />
            <rect
              x="54"
              y="18"
              width="20"
              height="60"
              rx="2"
              fill="#FAF1E6"
              fillOpacity="0.4"
            />
            <rect x="90" y="25" width="28" height="72" rx="4" fill="#E5A93C" />
          </g>

          {/* Stylized Black Woman with Natural Curly Hair Writing in Journal */}
          <g ref={characterGroupRef}>
            {/* Decorative Lofi Stars & Dots around her hair */}
            <g ref={starsRef}>
              <circle cx="965" cy="240" r="6" fill="#D96B43" />
              <circle cx="1225" cy="260" r="5" fill="#E5A93C" />
              <circle
                cx="1245"
                cy="315"
                r="7"
                fill="none"
                stroke="#D96B43"
                strokeWidth="2.5"
              />
              <circle cx="950" cy="325" r="4.5" fill="#474329" />
              <polygon
                points="1038,205 1042,215 1052,215 1044,221 1047,231 1038,225 1029,231 1032,221 1024,215 1034,215"
                fill="#E5A93C"
              />
              <polygon
                points="1165,212 1168,220 1176,220 1170,225 1172,233 1165,228 1158,233 1160,225 1154,220 1162,220"
                fill="#D96B43"
              />
            </g>

            {/* Chair Back & Seat (Terracotta Brown) */}
            <path
              d="M 1190 400 L 1285 400 Q 1305 400 1305 420 L 1295 655 Q 1295 675 1275 675 L 1120 675 Q 1100 675 1100 655 L 1100 635 L 1185 635 Z"
              fill="#6D3D2E"
            />
            <line
              x1="1205"
              y1="675"
              x2="1175"
              y2="825"
              stroke="#474329"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <line
              x1="1265"
              y1="675"
              x2="1295"
              y2="825"
              stroke="#474329"
              strokeWidth="8"
              strokeLinecap="round"
            />

            {/* Deep Navy Trousers & Sneakers */}
            <path
              d="M 1035 565 L 1165 565 L 1110 740 L 1030 735 L 1055 620 L 995 730 L 945 715 Z"
              fill="#474329"
            />
            {/* Sneaker */}
            <path
              d="M 935 712 L 998 730 L 990 755 L 910 755 Q 905 730 935 712 Z"
              fill="#FAF1E6"
              stroke="#474329"
              strokeWidth="3"
            />
            <path
              d="M 1020 735 L 1095 740 L 1095 768 L 1002 768 Q 998 745 1020 735 Z"
              fill="#E5A93C"
              stroke="#474329"
              strokeWidth="3"
            />

            {/* Natural Curly Hair (Voluminous Afro Puffs) */}
            <g fill="#16141A">
              <circle cx="1055" cy="268" r="44" />
              <circle cx="1095" cy="245" r="46" />
              <circle cx="1148" cy="252" r="44" />
              <circle cx="1182" cy="292" r="42" />
              <circle cx="1035" cy="310" r="38" />
              <circle cx="1158" cy="336" r="36" />
            </g>

            {/* Warm Terracotta Sweater Torso */}
            <path
              d="M 1068 388 Q 1135 375 1195 405 L 1200 578 L 1042 578 Z"
              fill="#D96B43"
            />
            {/* Sweater Ribbed Collar */}
            <path
              d="M 1076 378 Q 1112 400 1146 382"
              fill="none"
              stroke="#FAF1E6"
              strokeOpacity="0.4"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Head & Neck */}
            <rect
              x="1095"
              y="348"
              width="28"
              height="38"
              rx="12"
              fill="#8D4428"
            />
            <ellipse
              cx="1102"
              cy="312"
              rx="42"
              ry="46"
              transform="rotate(-8 1102 312)"
              fill="#A64B2A"
            />
            {/* Glasses & Focused Calm Expression */}
            <circle
              cx="1084"
              cy="312"
              r="14"
              fill="none"
              stroke="#474329"
              strokeWidth="2.5"
            />
            <circle
              cx="1118"
              cy="312"
              r="14"
              fill="none"
              stroke="#474329"
              strokeWidth="2.5"
            />
            <line
              x1="1098"
              y1="312"
              x2="1104"
              y2="312"
              stroke="#474329"
              strokeWidth="2.5"
            />
            {/* Downward focused eyelids */}
            <path
              d="M 1076 312 Q 1084 318 1092 312"
              fill="none"
              stroke="#16141A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 1110 312 Q 1118 318 1126 312"
              fill="none"
              stroke="#16141A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Gentle smile */}
            <path
              d="M 1090 336 Q 1102 344 1112 335"
              fill="none"
              stroke="#4E1F0F"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Gold hoop earring */}
            <circle
              cx="1136"
              cy="326"
              r="6"
              fill="none"
              stroke="#E5A93C"
              strokeWidth="2.5"
            />

            {/* Open Journal Book on Desk */}
            <g transform="translate(885, 502)">
              {/* Book base cover */}
              <path
                d="M 0 38 L 95 26 L 190 38 L 190 44 L 0 44 Z"
                fill="#474329"
              />
              {/* Cream open pages */}
              <path
                d="M 8 36 Q 52 16 95 30 L 95 40 Q 52 28 8 40 Z"
                fill="#FFFDF9"
                stroke="#474329"
                strokeWidth="1.5"
              />
              <path
                d="M 95 30 Q 138 16 182 36 L 182 40 Q 138 28 95 40 Z"
                fill="#FFFDF9"
                stroke="#474329"
                strokeWidth="1.5"
              />
              {/* Animated Ink Lines */}
              <line
                ref={inkLine1Ref}
                x1="28"
                y1="28"
                x2="78"
                y2="26"
                stroke="#D96B43"
                strokeWidth="2"
                strokeDasharray="60"
                strokeLinecap="round"
              />
              <line
                ref={inkLine2Ref}
                x1="110"
                y1="26"
                x2="160"
                y2="28"
                stroke="#474329"
                strokeWidth="2"
                strokeDasharray="60"
                strokeLinecap="round"
              />
            </g>

            {/* Graceful Animated Writing Arm, Hand & Pen */}
            <g ref={writingArmRef}>
              <path
                d="M 1142 426 Q 1120 512 1030 520 L 995 526"
                fill="none"
                stroke="#E5A93C"
                strokeWidth="32"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Hand */}
              <ellipse cx="990" cy="526" rx="18" ry="11" fill="#A64B2A" />
              {/* Pen */}
              <line
                x1="994"
                y1="524"
                x2="958"
                y2="538"
                stroke="#474329"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="956" cy="539" r="2.5" fill="#D96B43" />
            </g>
          </g>
        </g>
      </svg>

      {/* Soft cream legibility gradient on left where hero copy sits */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#FAF1E6]/92 via-[#FAF1E6]/65 to-transparent" />
    </div>
  );
}
