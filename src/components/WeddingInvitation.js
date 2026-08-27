"use client";

import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { useLanguage } from "../hooks/useLanguage";
import {
  weddingData,
  translations,
  urduWeekdays,
  urduMonths,
  toUrduDigits,
  translateTimeToUrdu,
  translateDateStringToUrdu,
} from "../data/weddingData";
import AdminPanel from "./AdminPanel";
import Reveal from "./Reveal";

// ============ MAIN COMPONENT ============
export default function WeddingInvitation() {
  const { language, isRTL, toggleLanguage } = useLanguage();
  const [showMusic, setShowMusic] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [isDoorOpen, setIsDoorOpen] = useState(false);
  const [doorOpening, setDoorOpening] = useState(false);

  // ============ LANDING CELEBRATION (fireworks + poppers) ============
  // Fires once, right as the invitation page mounts after the door opens.
  // Runs for ~4.5s then fades out over 500ms and unmounts.
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationFading, setCelebrationFading] = useState(false);
  useEffect(() => {
    if (!isDoorOpen) return;
    setShowCelebration(true);
    setCelebrationFading(false);
      setShowMusic(true); 
    const fadeTimer = setTimeout(() => setCelebrationFading(true), 4300);
    const endTimer = setTimeout(() => setShowCelebration(false), 4800);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [isDoorOpen]);

  // ============ TRANSLATION HELPER ============
  // Fixed: `translations` used to be a brand-new object literal created on
  // every render (including every countdown tick, once a second). It now
  // lives in weddingData.js at module scope and is only referenced here.
  const t = (key) => translations[key]?.[language] || key;

  // ============ COUNTDOWN ============
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  useEffect(() => {
    // Fixed: previously `new Date('2026-10-10T18:00:00')` (no offset) was
    // parsed in the *visitor's local timezone*, so a guest viewing from
    // outside Pakistan would see a countdown that's off by several hours.
    // weddingDateTimeISO carries an explicit +05:00 offset so this target
    // instant is the same for every visitor everywhere.
    const target = new Date(weddingData.weddingDateTimeISO).getTime();
    const update = () => {
      const dist = target - new Date().getTime();
      if (dist < 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(dist / (1000 * 60 * 60 * 24)),
        hours: Math.floor((dist % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((dist % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((dist % (1000 * 60)) / 1000),
      });
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // ============ RSVP ============
  // Fixed: RSVPs are now sent to the server (src/app/api/rsvp) instead of
  // localStorage, so they're visible to the couple from any device, and the
  // 1-10 guest limit is enforced (previously only an unenforced HTML `max`
  // attribute).
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState("");

  const onRsvpSubmit = async (data) => {
    setRsvpSubmitting(true);
    setRsvpError("");
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          guests: Number(data.guests),
          attending: data.attending,
          message: data.message,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to submit RSVP");
      }
      setRsvpSubmitted(true);
      reset();
      setTimeout(() => setRsvpSubmitted(false), 5000);
    } catch (err) {
      setRsvpError(err.message || t("genericError"));
    } finally {
      setRsvpSubmitting(false);
    }
  };

  // ============ BLESSINGS WALL ============
  // Fixed: messages now load from and save to the server so every guest
  // sees the same shared wall, instead of each browser starting from the
  // same three hard-coded seed messages and never seeing anyone else's.
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [newMsg, setNewMsg] = useState("");
  const [newMsgName, setNewMsgName] = useState("");
  const [msgSent, setMsgSent] = useState(false);
  const [msgError, setMsgError] = useState("");

  useEffect(() => {
    fetch("/api/messages")
      .then((res) => res.json())
      .then((data) => setMessages(data.messages || []))
      .catch(() => setMsgError(t("genericError")))
      .finally(() => setMessagesLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    setMsgError("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newMsgName.trim(),
          message: newMsg.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages([data.message, ...messages]);
      setNewMsg("");
      setNewMsgName("");
      setMsgSent(true);
      setTimeout(() => setMsgSent(false), 3000);
    } catch {
      setMsgError(t("genericError"));
    }
  };

  // ============ MUSIC ============
  // Fixed: the mute/play button previously only toggled `showMusic` state
  // and never actually connected to an <audio> element, so it did nothing
  // audible. There's now a hidden <audio> element (rendered further down,
  // right after the Fixed Controls) whose play/pause is driven by this
  // effect. See public/audio/README.md for how to add the actual mp3 -
  // until a file is dropped in, clicking the button will fail to play and
  // silently reset itself back to the muted icon instead of crashing.
  const audioRef = useRef(null);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (showMusic) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Most likely cause: no file yet at /public/audio/background-music.mp3
          console.warn(
            "Background music couldn't play - add an mp3 at public/audio/background-music.mp3 (see public/audio/README.md for instructions)."
          );
          setShowMusic(ture);
        });
      }
    } else {
      audio.pause();
    }
  }, [showMusic]);

  
// ============ SCRATCH CARD ============
const scratchCanvasRef = useRef(null);
const [scratchRevealed, setScratchRevealed] = useState(false);
const [scratchProgress, setScratchProgress] = useState(0);
const scratchDrawing = useRef(false);
const scratchLastWidth = useRef(0);

const drawScratchOverlay = useCallback((ctx, canvas) => {
  const w = canvas.width, h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#FBDCE3");
  grad.addColorStop(0.5, "#F6C6D2");
  grad.addColorStop(1, "#FDEDF0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(142, 17, 80, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = "rgba(142, 17, 80, 0.55)";
  ctx.font = "14px Jost, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Scratch to reveal the date", w / 2, h / 2);
  ctx.fillStyle = "rgba(212, 167, 61, 0.5)";
  ctx.font = "16px serif";
  ctx.fillText("✦", w / 2, h / 2 + 28);
}, []);

const setupScratchCanvas = useCallback((force = false) => {
  const canvas = scratchCanvasRef.current;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = canvas.parentElement?.getBoundingClientRect();
  const w = rect?.width || 300;
  if (!force && Math.abs(w - scratchLastWidth.current) < 8) return;
  scratchLastWidth.current = w;
  canvas.width = w;
  canvas.height = 230;
  if (scratchRevealed) ctx.clearRect(0, 0, canvas.width, canvas.height);
  else drawScratchOverlay(ctx, canvas);
}, [scratchRevealed, drawScratchOverlay]);

useLayoutEffect(() => {
  setupScratchCanvas(true);
}, [setupScratchCanvas, isDoorOpen]);

useEffect(() => {
  let resizeTimer;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => setupScratchCanvas(false), 150);
  };
  window.addEventListener("resize", onResize);

  const canvas = scratchCanvasRef.current;
  if (!canvas) return () => window.removeEventListener("resize", onResize);
  const ctx = canvas.getContext("2d");

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const scratch = (x, y) => {
    if (scratchRevealed) return;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) clear++;
    const pct = clear / (data.length / 4);
    setScratchProgress(Math.min(pct * 100, 100));

    if (pct > 0.4) {
      setScratchRevealed(true);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const start = (e) => {
    e.preventDefault();
    scratchDrawing.current = true;
    canvas.setPointerCapture?.(e.pointerId);
    const p = getPos(e);
    scratch(p.x, p.y);
  };
  const move = (e) => {
    if (!scratchDrawing.current) return;
    e.preventDefault();
    const p = getPos(e);
    scratch(p.x, p.y);
  };
  const end = (e) => {
    scratchDrawing.current = false;
    canvas.releasePointerCapture?.(e.pointerId);
  };

  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  return () => {
    window.removeEventListener("resize", onResize);
    clearTimeout(resizeTimer);
    canvas.removeEventListener("pointerdown", start);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", end);
    canvas.removeEventListener("pointercancel", end);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [scratchRevealed, isDoorOpen]);

  // ============ SCRATCH REVEAL CELEBRATION ============
  // Fires the same firework-bursts + popper-confetti overlay used on the
  // landing door-open, but triggered the moment the scratch card fully
  // reveals the wedding date - a small "surprise" payoff for scratching.
  const [showScratchCelebration, setShowScratchCelebration] = useState(false);
  const [scratchCelebrationFading, setScratchCelebrationFading] = useState(false);
  useEffect(() => {
    if (!scratchRevealed) return;
    setShowScratchCelebration(true);
    setScratchCelebrationFading(false);
    const fadeTimer = setTimeout(() => setScratchCelebrationFading(true), 2300);
    const endTimer = setTimeout(() => setShowScratchCelebration(false), 2800);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [scratchRevealed]);

  // ============ FORMATTED WEDDING DATE ============
  const weddingDateObj = new Date(weddingData.weddingDateTimeISO);
  const weddingDayName = weddingDateObj.toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "Asia/Karachi",
  });
  const weddingMonthName = weddingDateObj.toLocaleDateString("en-US", {
    month: "long",
    timeZone: "Asia/Karachi",
  });
  const weddingDayNum = weddingDateObj.toLocaleDateString("en-US", {
    day: "numeric",
    timeZone: "Asia/Karachi",
  });
  const weddingYearNum = weddingDateObj.toLocaleDateString("en-US", {
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
  const weddingTimeStr = weddingDateObj
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Karachi",
    })
    .toUpperCase();

  // Language-aware display versions - these are what should actually be
  // rendered anywhere the wedding date/time shows up, so the toggle in the
  // Fixed Controls actually changes them instead of leaving the date/time
  // stuck in English.
  const weddingDayNameDisplay =
    language === "ur" ? urduWeekdays[weddingDayName] || weddingDayName : weddingDayName;
  const weddingMonthNameDisplay =
    language === "ur" ? urduMonths[weddingMonthName] || weddingMonthName : weddingMonthName;
  const weddingDayNumDisplay =
    language === "ur" ? toUrduDigits(weddingDayNum) : weddingDayNum;
  const weddingYearNumDisplay =
    language === "ur" ? toUrduDigits(weddingYearNum) : weddingYearNum;
  const weddingTimeDisplay =
    language === "ur" ? translateTimeToUrdu(weddingTimeStr) : weddingTimeStr;

  {/* ===== HERO SECTION ===== */}
        const HERO_IMAGE = "url('/images (8).jpg')";

  // ============ DOOR INTRO ============
  // Fixed: this early return used to sit above the other useState/useForm/
  // useEffect/useRef/useCallback calls below, so the very first render (door
  // closed) called far fewer hooks than every render after the door opens.
  // React tracks hooks by call order/count, so that mismatch threw "Rendered
  // more hooks than during the previous render." the moment the door opened.
  // Every hook in this component must run on every render regardless of
  // isDoorOpen, so this conditional return now lives after all of them.
  if (!isDoorOpen) {
    return (
      <div
        className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black ${isRTL ? "rtl" : ""}`}
        style={{ perspective: "1800px" }}
      >
        {/* LEFT DOOR PANEL */}
        {/* Fixed: this used to show a photo of a blue Mediterranean door,
            which didn't match the invitation's floral magenta/gold theme
            at all. Replaced with a gradient + gold arch to match the rest
            of the site - the open/close animation logic is unchanged. */}
        <div
          className="absolute inset-y-0 left-0 w-1/2 h-full bg-gradient-to-br from-wedding-primary via-[#6E0C3A] to-[#4A0728] flex items-center justify-end"
          style={{
            transformOrigin: "left center",
            transform: doorOpening ? "rotateY(-110deg)" : "rotateY(0deg)",
            transition: "transform 1800ms cubic-bezier(0.76, 0, 0.24, 1)",
            boxShadow: "inset -10px 0 30px rgba(0,0,0,0.5)",
            backfaceVisibility: "hidden",
            willChange: "transform",
            zIndex: 20,
          }}
        >
          <div className="h-2/3 w-px bg-gradient-to-b from-transparent via-wedding-gold/60 to-transparent" />
          <div className="absolute inset-4 border border-wedding-gold/25 rounded-l-[3rem]" />
        </div>

        {/* RIGHT DOOR PANEL */}
        <div
          className="absolute inset-y-0 right-0 w-1/2 h-full bg-gradient-to-bl from-wedding-primary via-[#6E0C3A] to-[#4A0728] flex items-center justify-start"
          style={{
            transformOrigin: "right center",
            transform: doorOpening ? "rotateY(110deg)" : "rotateY(0deg)",
            transition: "transform 1800ms cubic-bezier(0.76, 0, 0.24, 1)",
            boxShadow: "inset 10px 0 30px rgba(0,0,0,0.5)",
            backfaceVisibility: "hidden",
            willChange: "transform",
            zIndex: 20,
          }}
        >
          <div className="absolute inset-4 border border-wedding-gold/25 rounded-r-[3rem]" />
        </div>

        {/* Confetti burst */}
        {doorOpening && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-[110]">
            {Array.from({ length: 40 }).map((_, i) => {
              const colors = [
                "#E0568C",
                "#D4A73D",
                "#FDEDF0",
                "#8E1150",
                "#FFFFFF",
                "#5B8A3A",
              ];
              const color = colors[i % colors.length];
              const size = 6 + Math.random() * 8;
              const duration = 0.8 + Math.random() * 0.6;

              return (
                <span
                  key={i}
                  style={{
                    position: "absolute",
                    width: size,
                    height: size,
                    backgroundColor: color,
                    borderRadius: Math.random() > 0.5 ? "50%" : "2px",
                    animation: `confetti-pop-${i} ${duration}s ease-out forwards`,
                  }}
                />
              );
            })}
            <style>
              {Array.from({ length: 40 })
                .map((_, i) => {
                  const angle = (i / 40) * 360;
                  const distance = 120 + Math.random() * 180;
                  const dx = Math.cos((angle * Math.PI) / 180) * distance;
                  const dy = Math.sin((angle * Math.PI) / 180) * distance;
                  return `
                  @keyframes confetti-pop-${i} {
                    0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
                    100% { transform: translate(${dx}px, ${dy}px) rotate(${360 + Math.random() * 360}deg); opacity: 0; }
                  }
                `;
                })
                .join("\n")}
            </style>
          </div>
        )}

        {/* Centered button */}
        <div
          className="relative z-[130] transition-opacity duration-500"
          style={{
            opacity: doorOpening ? 0 : 1,
            pointerEvents: doorOpening ? "none" : "auto",
          }}
        >
          <div className="text-center">
            <button
              onClick={() => {
                setDoorOpening(true);
                // wait for the 1800ms door-swing animation to finish, then
                // mount the invitation page straight away (it fades in via
                // its own animate-fade-in class)
                setTimeout(() => setIsDoorOpen(true), 1000);
              }}
              disabled={doorOpening}
              className="mt-6 px-6 sm:px-8 py-3 rounded-full bg-white/80 border border-wedding-primary/10 text-wedding-primary/70 font-sans text-xs uppercase tracking-[0.2em] transition-all duration-300 hover:bg-white"
            >
              {doorOpening ? "Opening..." : "Tap to open"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============ RENDER ============
  return (
    // Fixed: `${isRTL ? 'rtl' : ''}animate-fade-in` used to concatenate into
    // a single broken class token (e.g. "rtlanimate-fade-in") whenever RTL
    // was on, so neither the `rtl` class nor the fade-in animation applied
    // for Urdu visitors. The two classes are now kept separate.
    <div
      className={`relative min-h-screen w-full overflow-x-hidden animate-fade-in ${isRTL ? "rtl" : ""}`}
    >
      {/* Landing celebration - party poppers + fireworks, ~4-5s then fades out */}
      {showCelebration && <CelebrationOverlay fading={celebrationFading} />}

      {/* Scratch-reveal celebration - same fireworks + confetti, shorter burst,
          fires the moment the scratch card fully reveals the wedding date */}
      {showScratchCelebration && (
        <CelebrationOverlay fading={scratchCelebrationFading} />
      )}

      

      {/* Fixed Controls */}
      <div className="fixed top-2 right-2 sm:top-4 sm:right-4 z-50 flex items-center gap-2 sm:gap-3">
        <button
          onClick={toggleLanguage}
          className="px-2.5 sm:px-3 py-1.5 rounded-full bg-white/60 backdrop-blur-sm border border-wedding-accent/20 text-xs text-wedding-primary/60 font-sans tracking-wider hover:bg-white/80 transition"
          aria-label={
            language === "en" ? "Switch to Urdu" : "Switch to English"
          }
        >
          {language === "en" ? "اردو" : "English"}
        </button>
        <button
          onClick={() => setShowMusic(!showMusic)}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/60 backdrop-blur-sm border border-wedding-accent/20 flex items-center justify-center text-wedding-primary/50 hover:bg-white/80 transition"
          aria-label={
            showMusic ? "Mute background music" : "Play background music"
          }
          aria-pressed={showMusic}
        >
          {showMusic ? "🔊" : "🔇"}
        </button>
        {/* Admin button - double click the RSVP heading also works */}
        <button
          onClick={() => setShowAdmin(true)}
          className="px-2 py-1 text-xs text-wedding-primary/30 hover:text-wedding-primary/60 transition"
          title="Admin Panel (Double-click RSVP heading also works)"
          aria-label="Open admin panel"
        >
          ⚙️
        </button>
      </div>

      {/* Background music - silent/no-op until an mp3 is actually placed at
          public/audio/background-music.mp3 (see public/audio/README.md).
          `loop` + `preload="none"` so it never fetches anything until the
          person actually presses play. */}
      <audio ref={audioRef} loop preload="none" src="/audio/background-music.mp3" />

      {/* Admin Panel - now password-protected, see src/components/AdminPanel.js */}
      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}

      <div className="relative z-10">
      

{/* ===== HERO SECTION ===== */}
<section className="relative min-h-screen flex items-center justify-center overflow-hidden py-16 sm:py-24 px-4 sm:px-6">
  <div
    className="absolute inset-0 -z-10 bg-center bg-cover bg-no-repeat"
    style={{ backgroundImage: HERO_IMAGE }}
    aria-hidden="true"
  />
  <div className="absolute inset-0 -z-10 bg-black/10" aria-hidden="true" />

  <div className="relative z-10 w-full max-w-4xl mx-auto text-center">
    <Reveal className="flex flex-col items-center gap-1 sm:gap-2" dir={isRTL ? "rtl" : "ltr"}>
      {/* Bismillah - Always in Urdu */}
      <span className="text-wedding-gold text-base sm:text-lg md:text-3xl md:mb-3 lg:text-3xl xl:text-4xl font-bold tracking-[0.3em]">
        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
      </span>
      
      {/* Invitation Text - Conditional Urdu/English */}
      <p className="text-wedding-primary/80 text-[16px] xs:text-base sm:text-base md:text-xl lg:text-2xl md:mb-3 max-w-xs sm:max-w-md lg:max-w-lg xl:text-3xl">
        {language === "ur" 
          ? "اللہ کے شکر گزار دلوں کے ساتھ، امتیاز کی فیملی آپ کو خوشی سے مدعو کرتی ہے۔" 
          : "With hearts full of gratitude to Allah,  Imtiaz's family joyfully invites you to"}
      </p>

      {/* Names Section */}
      <div className="mt-6">
        <div className={`font-amoresa text-3xl xs:text-4xl md:text-5xl lg:text-6xl xl:text-7xl ${language === "ur" ? "font-urdu" : ""} text-wedding-primary`}>
          {language === "ur" ? "ماہم امتیاز" : "Maham Imtiaz"}
        </div>
        <span className={`font-amoresa text-wedding-accent text-2xl xs:text-4xl md:text-5xl xl:text-7xl ${language === "ur" ? "font-urdu" : ""}`}>
          {language === "ur" ? "اور" : "&"}
        </span>
        <div className={`font-amoresa leading-normal text-3xl xs:text-4xl md:text-5xl lg:text-6xl xl:text-7xl ${language === "ur" ? "font-urdu" : ""} text-wedding-primary`}>
          {language === "ur" ? "محمد اویس بلال خان" : "M.Awais Bilal Khan"}
        </div>
      </div>

     
    </Reveal>
  </div>
</section>
       
       
       {/* ===== SCRATCH REVEAL ===== */}
<section id="scratch" className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden">
  {/* No background at all - completely transparent */}
  <div className="max-w-invitation mx-auto text-center">
    <Reveal>
      <p className="section-eyebrow">
        {t("scratchEyebrow")}
      </p>
      <h2 className="section-heading">
        {t("scratchTitle")}
      </h2>
      
      <p className="section-subheading mb-8">
        {t("scratchSubtitle")}
      </p>
    </Reveal>

    <Reveal delay={150} className="flex justify-center">
      <div
        className="relative w-full max-w-[420px] rounded-2xl overflow-hidden shadow-invitation border border-wedding-gold/30"
        style={{ height: 230 }}
      >
        {/* Bottom layer with dark gradient for text visibility */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center bg-gradient-to-br from-wedding-primary/90 to-wedding-primary/70">
          <p className="font-sans text-[12px] xs:text-[14px] sm:text-xs tracking-[0.3em] uppercase text-wedding-bg mb-1 sm:mb-2">
            {t("saveTheDate")}
          </p>
          <p className="font-serif text-xl xs:text-3xl sm:text-4xl md:text-4xl text-wedding-bg my-2">
            {weddingMonthNameDisplay} {weddingDayNumDisplay} . {weddingYearNumDisplay}
          </p>
          <p className="font-serif italic text-[12px] xs:text-xs sm:text-sm text-wedding-bg mt-1 sm:mt-2 opacity-85 px-2">
            Maham &amp; Awais — {weddingDayNameDisplay} {t("atTime")} {weddingTimeDisplay}
          </p>
        </div>

        {/* Top layer - scratchable canvas */}
        <canvas
          ref={scratchCanvasRef}
          className={`absolute inset-0 w-full h-full cursor-pointer touch-none block transition-opacity duration-500 ${
            scratchRevealed ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
          role="img"
          aria-label={
            scratchRevealed
              ? `Wedding date: ${weddingMonthName} ${weddingDayNum}, ${weddingYearNum}`
              : "Scratch card revealing the wedding date"
          }
        />
      </div>
    </Reveal>

    <p className="text-center mt-4 text-sm text-wedding-gold/80 tracking-wide">
      {scratchRevealed
        ? `✦ ${weddingMonthNameDisplay} ${weddingDayNumDisplay} . ${weddingYearNumDisplay} ✦`
        : scratchProgress > 0
        ? t("percentRevealed").replace(
            "{pct}",
            language === "ur" ? toUrduDigits(Math.round(scratchProgress)) : Math.round(scratchProgress)
          )
        : t("keepScratching")}
    </p>
  </div>
</section>
     {/* ===== COUNTDOWN ===== */}
<section className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden bg-wedding-primary-light/10">
  
  <div className="section-bg-overlay" aria-hidden="true" />

  <div className="max-w-invitation mx-auto relative z-10">
    <Reveal className="text-center mb-10 sm:mb-12">
      <h2 className="section-heading">
        {t("countingDown")}
      </h2>
     <p className="section-subheading px-3 xs:px-4">
  {language === "ur" ? "قبول ہے کہنے تک" : "Until We Say Qubool Hai"}
</p>
    
    </Reveal>
    
    <div className="grid grid-cols-4 font-bold gap-2 xs:gap-3 sm:gap-6 md:gap-8">
      {[
        { key: "days", value: timeLeft.days },
        { key: "hours", value: timeLeft.hours },
        { key: "minutes", value: timeLeft.minutes },
        { key: "secs", value: timeLeft.seconds },
      ].map((unit, i) => (
        <Reveal
          key={unit.key}
          delay={i * 100}
          className="relative text-center min-w-0 py-3 sm:py-4 md:py-6 border border-wedding-primary/20 rounded-lg overflow-hidden bg-white backdrop-blur-sm shadow-invitation"
        >
          <div className="font-serif text-xl xs:text-2xl sm:text-5xl md:text-6xl lg:text-7xl  text-wedding-primary font-bold tracking-wider text-center drop-shadow-lg">
            {language === "ur"
              ? toUrduDigits(String(unit.value).padStart(2, "0"))
              : String(unit.value).padStart(2, "0")}
          </div>
          <div className="font-sans text-[9px] xs:text-[10px] sm:text-sm text-wedding-primary uppercase tracking-[0.1em] sm:tracking-[0.2em] mt-1 sm:mt-2 text-center truncate">
            {t(unit.key)}
          </div>
        </Reveal>
      ))}
    </div>
  </div>
</section> 
        {/* ===== EVENTS ===== */}
<section className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden">
  <div className="max-w-invitation mx-auto relative z-10">
    <Reveal className="text-center mb-8 xs:mb-10 sm:mb-12">
      <h2 className="section-heading px-2">
        {t("events")}
      </h2>
      <p className="section-subheading px-3 xs:px-4">
        {t("fourCelebrations")}
      </p>
    </Reveal>
    
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 xs:gap-5 sm:gap-6 md:gap-8">
      {weddingData.events.map((event, eventIndex) => {
        const variants = {
          mayo: {
            bg: "bg-yellow-100/70",
            border: "border-yellow-700/20",
            titleColor: "text-yellow-800",
            accent: "#C9932E",
          },
          mehendi: {
            bg: "bg-green-100/70",
            border: "border-green-700/20",
            titleColor: "text-green-800",
            accent: "#4C7A2E",
          },
          wedding: {
            bg: "bg-red-100/70",
            border: "border-red-700/20",
            titleColor: "text-red-800",
            accent: "#8E1150",
          },
          reception: {
            bg: "bg-pink-100/70",
            border: "border-pink-700/20",
            titleColor: "text-pink-800",
            accent: "#D6266F",
          },
        };
        const v = variants[event.id] || variants.wedding;

        const eventImages = {
          mayo: "/Gemini_Generated_Image_vujohqvujohqvujo.jpg",
          mehendi: "/Gemini_Generated_Image_yk0l2nyk0l2nyk0l.jpg",
          wedding: "/Gemini_Generated_Image_2xwat22xwat22xwa.jpg",
          reception: "/Gemini_Generated_Image_mjdwenmjdwenmjdw.jpg",
        };

        const cardStyle = eventImages[event.id]
          ? {
              backgroundImage: `url('${eventImages[event.id]}')`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined;

        return (
          <Reveal
            key={event.id}
            delay={eventIndex * 120}
            style={cardStyle}
            className={`relative overflow-hidden invitation-card-sm aspect-[4/5] ${v.bg} ${v.border} transition-all duration-300 hover:shadow-invitation-hover hover:scale-[1.02]`}
          >
            {/* Dark gradient overlay */}
            <div className="absolute inset-0" aria-hidden="true" />
            
            {/* Semi-transparent card at top */}
            <div className="relative z-10 flex flex-col items-center justify-start h-full px-3 xs:px-4 sm:px-6 pt-6 xs:pt-8 sm:pt-10 md:pt-12">
              
                {/* Event Title - EVEN LARGER */}
                <h3 className={`font-serif text-2xl xs:text-md sm:text-lg md:text-2xl lg:text-2xl xl:text-2xl 2xl:text-4xl ${v.titleColor} tracking-wider text-center leading-tight`}>
                  {language === "ur" ? event.titleUr : event.titleEn}
                </h3>
                
                {/* Date - EVEN LARGER */}
                <p className="font-serif text-xl xs:text-md sm:text-lg md:text-xl lg:text-2xl xl:text-2xl 2xl:text-4xl  text-wedding-primary/80 tracking-wider text-center mt-1 xs:mt-2">
                  {language === "ur" ? translateDateStringToUrdu(event.date) : event.date}
                </p>
                
                {/* Time - EVEN LARGER */}
                <p className="font-sans text-base xs:text-lg sm:text-xl md:text-xl text-wedding-primary/70 tracking-[0.15em] xs:tracking-[0.2em] sm:tracking-widest mt-0.5 text-center">
                  {language === "ur" ? translateTimeToUrdu(event.time) : event.time}
                </p>
                
                {/* Venue - EVEN LARGER */}
                <p className="font-sans  text-base xs:text-lg sm:text-xl md:text-xl lg:text-lg text-wedding-primary/70 tracking-wide mt-1 max-w-[180px] xs:max-w-[200px] sm:max-w-xs mx-auto text-center leading-tight xs:leading-relaxed px-0.5 xs:px-1">
                  {language === "ur" ? event.venueUr : event.venueEn}
                </p>
              
            </div>
          </Reveal>
        );
      })}
    </div>
  </div>
</section>
        {/* ===== MAP ===== */}
        <section className="relative py-16 sm:py-24 px-2 sm:px-6 overflow-hidden bg-wedding-primary-light/10">
          <div className="max-w-invitation mx-auto relative z-10">
            <Reveal className="text-center mb-10 sm:mb-12">
              <h2 className="section-heading">
                {t("venueLocation")}
              </h2>
             
            </Reveal>
            <Reveal delay={150} className="relative invitation-card bg-white/80 backdrop-blur-sm border ">
              <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-4 border border-wedding-accent/10">
                <iframe
                  src={weddingData.venue.embedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Venue Location"
                />
              </div>
              <div className="text-center">
                <p className="section-body font-serif text-wedding-primary text-center">
                  {weddingData.venue.name}
                </p>
                <p className="section-body text-wedding-primary/50 mt-1 text-center">
                  {weddingData.venue.address}
                </p>
                <a
                  href={weddingData.venue.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 btn-invitation-secondary font-bold"
                >
                  {t("viewVenue")}
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        

        {/* ===== RSVP ===== */}
        <section className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden">
          
          <div className="max-w-invitation mx-auto relative z-10">
            <Reveal className="text-center mb-10 sm:mb-12">
              <h2
                className="section-heading cursor-pointer hover:text-wedding-accent transition"
                onDoubleClick={() => setShowAdmin(true)}
                title="Double-click to view RSVP responses"
              >
                {t("rsvp")}
              </h2>
              <p className="section-subheading">
                {t("pleaseRespond")}
              </p>
              <div className="section-divider" />
            </Reveal>
            <Reveal delay={150} className="relative invitation-card bg-white/80 backdrop-blur-sm border border-wedding-accent/20">
             
              {rsvpSubmitted ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">✨</div>
                  <h3 className="font-serif text-xl text-wedding-primary">
                    {t("thanksForResponding")}
                  </h3>
                  <p className="text-wedding-primary/60 mt-2 ">
                    {t("weLookForward")}
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit(onRsvpSubmit)}
                  className="space-y-5"
                >
                  <div className="">
                    <label className="label-invitation">{t("yourName")}</label>
                    <input
                      {...register("name", { required: true })}
                      className="input-invitation"
                      placeholder={t("namePlaceholder")}
                      dir={isRTL ? "rtl" : "ltr"}
                    />
                    {errors.name && (
                      <p className="text-xs text-rose-400 mt-1 ">
                        {language === "ur"
                          ? "براہ کرم اپنا نام درج کریں"
                          : "Please enter your name"}
                      </p>
                    )}
                  </div>
                  <div className="t">
                    <label className="label-invitation">
                      {t("guestCount")}
                    </label>
                    {/* Fixed: max is now actually enforced (client-side here,
                        and again authoritatively on the server) - previously
                        only the HTML `max` attribute existed, which
                        react-hook-form's validation never checked. */}
                    <input
                      {...register("guests", {
                        required: true,
                        min: 1,
                        max: 10,
                        valueAsNumber: true,
                      })}
                      type="number"
                      className="input-invitation "
                      placeholder="e.g 2"
                      min="1"
                      max="10"
                    />
                    {errors.guests && (
                      <p className="text-xs text-rose-400 mt-1 ">
                        {t("guestLimitError")}
                      </p>
                    )}
                  </div>
                  <div className="">
                    <label className="label-invitation">{t("attending")}</label>
                    <div className="flex gap-4 ">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          {...register("attending", { required: true })}
                          type="radio"
                          value="yes"
                          className="w-4 h-4 accent-wedding-primary"
                        />
                        <span className="text-sm text-wedding-primary/70">
                          {t("yes")}
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          {...register("attending", { required: true })}
                          type="radio"
                          value="no"
                          className="w-4 h-4 accent-wedding-primary"
                        />
                        <span className="text-sm text-wedding-primary/70">
                          {t("no")}
                        </span>
                      </label>
                    </div>
                    {errors.attending && (
                      <p className="text-xs text-rose-400 mt-1">
                        {language === "ur"
                          ? "براہ کرم جواب دیں"
                          : "Please select an option"}
                      </p>
                    )}
                  </div>
                  <div className="">
                    <label className="label-invitation">{t("message")}</label>
                    <textarea
                      {...register("message")}
                      className="input-invitation min-h-[80px] resize-y"
                      placeholder={
                        language === "ur"
                          ? "جوڑے کے لیے پیغام..."
                          : "Your message..."
                      }
                      dir={isRTL ? "rtl" : "ltr"}
                    />
                  </div>
                  {rsvpError && (
                    <p className="text-sm text-rose-500">{rsvpError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className="btn-invitation w-full disabled:opacity-60"
                  >
                    {rsvpSubmitting ? t("submitting") : t("sendRsvp")}
                  </button>
                </form>
              )}
            </Reveal>
          </div>
        </section>

        {/* ===== BLESSINGS WALL ===== */}
        <section className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden bg-wedding-primary-light/10">
  <div className="max-w-invitation mx-auto relative z-10">
    <Reveal className="mb-10 sm:mb-12">
      <h2 className="section-heading">
        {t("blessingsWall")}
      </h2>
    </Reveal>
    
    <Reveal delay={150} className="invitation-card-sm bg-white/70 backdrop-blur-sm border border-wedding-accent/20 mb-8">
      <form onSubmit={sendMessage} className="space-y-4">
        <input
          value={newMsgName}
          onChange={(e) => setNewMsgName(e.target.value)}
          className="input-invitation"
          placeholder={
            language === "ur"
              ? "آپ کا نام (اختیاری)"
              : "Your name (optional)"
          }
          dir={isRTL ? "rtl" : "ltr"}
        />
        <textarea
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          className="input-invitation min-h-[80px] resize-y"
          placeholder={t("yourMessage")}
          dir={isRTL ? "rtl" : "ltr"}
          required
        />
        {msgError && (
          <p className="text-xs text-rose-500">{msgError}</p>
        )}
        <button
          type="submit"
          className="btn-invitation-secondary w-full"
        >
          {msgSent ? "✓ " + t("messageSent") : t("sendMessage")}
        </button>
      </form>
    </Reveal>
    
    {messagesLoading ? (
      <p className="text-center text-md text-wedding-primary/40">
        {t("loadingMessages")}
      </p>
    ) : (
      <div className="space-y-4">
        {messages.map((msg, msgIndex) => (
          <Reveal
            key={msg.id}
            delay={Math.min(msgIndex, 5) * 100}
            className="relative p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-wedding-accent/10 shadow-invitation text-center"
          >
            <p className="section-body font-serif">
              &ldquo;{msg.message}&rdquo;
            </p>
            
            {/* Name and Date on one line - flex with space-between */}
            <div className="flex items-center justify-between mt-2 gap-2">
              <span className="font-script text-xl text-wedding-primary">
                 {msg.name || t("anonymous")}
              </span>
              <span className="text-xs text-wedding-primary/50 whitespace-nowrap">
                {new Date(msg.timestamp).toLocaleDateString()}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    )}
  </div>
</section>

        {/* ===== FOOTER ===== */}
        <footer className="relative py-16 sm:py-24 px-4 sm:px-6 overflow-hidden">
         
          
          <Reveal className="relative max-w-invitation mx-auto text-center">
            <svg
              viewBox="0 0 48 48"
              aria-hidden="true"
              className="mx-auto w-10 sm:w-12 h-auto opacity-70 animate-float-slow mb-2 text-wedding-gold"
              fill="none"
            >
              <circle cx="18" cy="26" r="9" stroke="currentColor" strokeWidth="2" />
              <circle cx="30" cy="26" r="9" stroke="currentColor" strokeWidth="2" />
              <path d="M24 8 L26.5 14 L24 12 L21.5 14 Z" fill="currentColor" />
            </svg>
           
            <p className="font-script text-2xl text-watercolor text-center">
              {t("footerExcited")}
            </p>
            <p className="font-script text-3xl text-watercolor mt-1 text-center">
              Maham <span className="text-wedding-accent">&amp;</span> Awais
            </p>
           
            <div className="flex items-center justify-center gap-2 mt-6">
              <span className="text-wedding-accent/80 text-sm">♡</span>
              <span className="text-wedding-accent/80 text-xs tracking-[0.3em]">
                ✦
              </span>
              <span className="text-wedding-accent/80 text-sm">♡</span>
            </div>
            
          </Reveal>
        </footer>
      </div>
    </div>
  );
}

// Landing celebration overlay: a handful of firework bursts staggered over
// ~3s, plus a shower of popper confetti falling from the top. Pure
// CSS-keyframe animation (no deps), fixed + pointer-events-none so it never
// blocks interaction with the page underneath, and self-removes via the
// showCelebration/celebrationFading state in the parent.
function CelebrationOverlay({ fading }) {
  const palette = [
    "#E0568C",
    "#D4A73D",
    "#FBDCE3",
    "#FFFFFF",
    "#8E1150",
    "#FDEDF0",
    "#5B8A3A",
  ];

  const bursts = [
    { left: "18%", top: "28%", delay: 0 },
    { left: "78%", top: "22%", delay: 0.35 },
    { left: "50%", top: "38%", delay: 0.8 },
    { left: "28%", top: "55%", delay: 1.3 },
    { left: "72%", top: "50%", delay: 1.85 },
    { left: "14%", top: "18%", delay: 2.4 },
    { left: "86%", top: "32%", delay: 2.95 },
  ];

  const confettiCount = 55;

  return (
    <div
      className="fixed inset-0 z-[200] pointer-events-none overflow-hidden transition-opacity duration-500"
      style={{ opacity: fading ? 0 : 1 }}
      aria-hidden="true"
    >
      {/* Firework bursts */}
      {bursts.map((b, bi) => {
        const particles = Array.from({ length: 22 });
        return (
          <div
            key={bi}
            className="absolute"
            style={{ left: b.left, top: b.top }}
          >
            {particles.map((_, i) => {
              const color = palette[(bi + i) % palette.length];
              return (
                <span
                  key={i}
                  className={`firework-particle fw-${bi}-${i}`}
                  style={{
                    position: "absolute",
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    backgroundColor: color,
                    boxShadow: `0 0 6px ${color}`,
                    opacity: 0,
                    animationDelay: `${b.delay}s`,
                  }}
                />
              );
            })}
            <style>
              {particles
                .map((_, i) => {
                  const angle = (i / particles.length) * 360;
                  const distance = 55 + Math.random() * 55;
                  const dx = Math.cos((angle * Math.PI) / 180) * distance;
                  const dy = Math.sin((angle * Math.PI) / 180) * distance;
                  return `
                    @keyframes firework-pop-${bi}-${i} {
                      0% { transform: translate(0, 0) scale(1); opacity: 1; }
                      75% { opacity: 1; }
                      100% { transform: translate(${dx}px, ${dy}px) scale(0.3); opacity: 0; }
                    }
                    .fw-${bi}-${i} {
                      animation: firework-pop-${bi}-${i} 1.1s ease-out forwards;
                    }
                  `;
                })
                .join("\n")}
            </style>
          </div>
        );
      })}

      {/* Popper confetti falling from the top */}
      {Array.from({ length: confettiCount }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 1.1;
        const duration = 2.8 + Math.random() * 1.8;
        const color = palette[i % palette.length];
        const width = 5 + Math.random() * 5;
        const height = width * (0.35 + Math.random() * 0.3);
        return (
          <span
            key={`c-${i}`}
            className={`popper-confetti pc-${i}`}
            style={{
              position: "absolute",
              top: "-6%",
              left: `${left}%`,
              width,
              height,
              backgroundColor: color,
              opacity: 0.9,
              borderRadius: Math.random() > 0.5 ? "2px" : "50%",
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
            }}
          />
        );
      })}
      <style>
        {Array.from({ length: confettiCount })
          .map((_, i) => {
            const drift = (Math.random() - 0.5) * 220;
            const rotateEnd = 360 + Math.random() * 720;
            return `
              @keyframes confetti-fall-${i} {
                0% { transform: translate(0, 0) rotate(0deg); opacity: 0.9; }
                100% { transform: translate(${drift}px, 112vh) rotate(${rotateEnd}deg); opacity: 0; }
              }
              .pc-${i} {
                animation-name: confetti-fall-${i};
                animation-timing-function: ease-in;
                animation-fill-mode: forwards;
              }
            `;
          })
          .join("\n")}
      </style>
    </div>
  );
}


