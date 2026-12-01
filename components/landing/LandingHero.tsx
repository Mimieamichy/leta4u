"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { LANDING_OVERLAY_IMAGE_URL, SCENES } from "@/lib/scenes";
import { AuthModal, AuthMode } from "@/components/auth/AuthModal";
import { SignOutConfirmModal } from "@/components/auth/SignOutConfirmModal";
import { useAuth } from "@/components/AuthProvider";

export function LandingHero() {
  const router = useRouter();
  const { user, isSupabaseAuth, signOut } = useAuth();
  const [videoFailed, setVideoFailed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [signOutOpen, setSignOutOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stillWaterScene = SCENES[1] ?? SCENES[0];

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      setPrefersReducedMotion(mediaQuery.matches);
    };
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Autoplay may be blocked; dark gradient fallback remains visible
      });
    }
  }, [prefersReducedMotion]);

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const isMotionActive = !prefersReducedMotion;

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-[#2E2B1A] text-[#F0E5DB] flex flex-col justify-between pt-20 sm:pt-24">
      {/* Background gradient fallback layer */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: stillWaterScene.fallbackGradient }}
      />

      {/* Still Water video layer */}
      {!videoFailed ? (
        <video
          ref={videoRef}
          src={stillWaterScene.videoUrl}
          muted
          loop
          playsInline
          autoPlay={isMotionActive}
          preload="auto"
          onError={() => setVideoFailed(true)}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}

      {/* Atmospheric gradient scrim for legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#2E2B1A]/65 via-[#474329]/35 to-[#2E2B1A]/85"
      />

      {/* PNG overlay with train-bob motion */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LANDING_OVERLAY_IMAGE_URL}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover z-[1] opacity-90 ${
          isMotionActive ? "animate-train-bob" : "scale-[1.03]"
        }`}
      />

      {/* Fixed Liquid-glass top navigation */}
      <header className="fixed top-0 inset-x-0 z-20 w-full px-4 sm:px-8 pt-4 sm:pt-6">
        <nav
          aria-label="Primary"
          className="liquid-glass mx-auto max-w-5xl rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3"
        >
          <Link
            href={isSupabaseAuth && user ? "/journal" : "/"}
            className="font-serif italic text-2xl sm:text-[26px] tracking-tight text-[#F0E5DB] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0E5DB] rounded-md px-1"
          >
            leta4u
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {isSupabaseAuth && user ? (
              <>
                <button
                  type="button"
                  onClick={() => setSignOutOpen(true)}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-[#FC75B4] text-[#2E2B1A] px-4 sm:px-5 text-sm font-semibold hover:bg-[#f55fa5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
                >
                  Sign Out
                </button>
                <Link
                  href="/journal"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F0E5DB] text-[#474329] px-4 sm:px-5 text-sm font-medium hover:bg-[#E6D9CC] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
                >
                  <span>Open Journal</span>
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="inline-flex min-h-[44px] items-center rounded-full px-3.5 sm:px-4 text-sm font-medium text-[#F0E5DB]/90 hover:text-[#F0E5DB] hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
                >
                  Sign In
                </button>

                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FC75B4] text-[#2E2B1A] px-4 sm:px-5 text-sm font-semibold hover:bg-[#f55fa5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
                >
                  <span>Sign Up</span>
                </button>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Main hero content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-10 sm:py-16 text-center">
        <div className="max-w-2xl mx-auto flex flex-col items-center">
          <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.04] tracking-tight text-[#F0E5DB] drop-shadow-sm">
            Our Little
            <br />
            <span className="italic text-[#FC75B4]">Corner of the World</span>
          </h1>

          <p className="mt-5 max-w-lg text-base sm:text-lg leading-relaxed text-[#F0E5DB]/85">
            A place to keep the words, pictures and voices we want to come back
            to.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (isSupabaseAuth && user) {
                  router.push("/journal");
                } else {
                  openAuth("signup");
                }
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#FC75B4] text-[#2E2B1A] px-7 py-3 text-base font-semibold shadow-lg hover:bg-[#f55fa5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
            >
              <span>Start Your Journal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>

      {/* Bottom row */}
      <footer className="relative z-10 px-5 pb-6 sm:pb-8 text-center">
        <p className="text-xs sm:text-sm tracking-wide text-[#F0E5DB]/75">
          Written moments | Photographs | Voice notes | Just for us
        </p>
      </footer>

      {authModalOpen ? (
        <AuthModal
          open={authModalOpen}
          initialMode={authMode}
          onClose={() => setAuthModalOpen(false)}
        />
      ) : null}

      <SignOutConfirmModal
        open={signOutOpen}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={async () => {
          setSignOutOpen(false);
          await signOut();
          router.refresh();
        }}
      />
    </div>
  );
}
