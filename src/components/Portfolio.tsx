"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SiFigma,
  SiGoogleanalytics,
  SiGoogletagmanager,
  SiLooker,
  SiNextdotjs,
  SiPostgresql,
  SiPython,
  SiTypescript,
} from "react-icons/si";
import {
  HiArrowDown,
  HiArrowDownTray,
  HiArrowRight,
  HiBars3,
  HiCheck,
  HiChevronLeft,
  HiChevronRight,
  HiXMark,
} from "react-icons/hi2";
import { careerChapters, projects, workingNotes } from "@/data/portfolio";
import { AnalyticsPayload, trackEvent } from "@/lib/analytics";
import { HeroWebGL } from "@/components/HeroWebGL";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const skills = [
  { name: "Google Tag Manager", Icon: SiGoogletagmanager, className: "skill-one" },
  { name: "Google Analytics", Icon: SiGoogleanalytics, className: "skill-two" },
  { name: "Python", Icon: SiPython, className: "skill-three" },
  { name: "PostgreSQL", Icon: SiPostgresql, className: "skill-four" },
  { name: "Looker", Icon: SiLooker, className: "skill-five" },
  { name: "Next.js", Icon: SiNextdotjs, className: "skill-six" },
  { name: "TypeScript", Icon: SiTypescript, className: "skill-seven" },
  { name: "Figma", Icon: SiFigma, className: "skill-eight" },
];

const marqueeItems = [
  "Performance Marketing",
  "Digital Marketing",
  "Data Analytics",
  "Data Visualization",
  "Applied AI",
  "Growth Marketing",
];

type SessionMetrics = {
  events: number;
  scroll: number;
  projects: number;
  downloads: number;
  activity: AnalyticsPayload[];
};

const initialMetrics: SessionMetrics = {
  events: 0,
  scroll: 0,
  projects: 0,
  downloads: 0,
  activity: [],
};

const POINTER_TRAIL_PARTICLE_COUNT = 28;
const POINTER_TRAIL_LIFETIME = 420;

const cubicBezierCoordinate = (
  progress: number,
  firstControlPoint: number,
  secondControlPoint: number,
) => {
  const inverse = 1 - progress;
  return (
    3 * inverse * inverse * progress * firstControlPoint +
    3 * inverse * progress * progress * secondControlPoint +
    progress * progress * progress
  );
};

const emberOpacity = (progress: number) => {
  let curvePosition = progress;

  for (let iteration = 0; iteration < 4; iteration += 1) {
    const inverse = 1 - curvePosition;
    const curveX = cubicBezierCoordinate(curvePosition, 0.2, 0.2);
    const derivative =
      3 * inverse * inverse * 0.2 +
      6 * inverse * curvePosition * (0.2 - 0.2) +
      3 * curvePosition * curvePosition * (1 - 0.2);

    if (Math.abs(derivative) < 0.0001) break;
    curvePosition -= (curveX - progress) / derivative;
    curvePosition = Math.min(Math.max(curvePosition, 0), 1);
  }

  return 1 - cubicBezierCoordinate(curvePosition, 0.7, 1);
};

type PointerTrailParticle = {
  element: HTMLSpanElement;
  x: number;
  y: number;
  bornAt: number;
  active: boolean;
  pinned: boolean;
};

export function Portfolio() {
  const root = useRef<HTMLElement>(null);
  const pointerTrail = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedProject, setExpandedProject] = useState(0);
  const [noteIndex, setNoteIndex] = useState(0);
  const [joined, setJoined] = useState(false);
  const [metrics, setMetrics] = useState<SessionMetrics>(initialMetrics);

  useEffect(() => {
    const handleAnalytics = (event: Event) => {
      const payload = (event as CustomEvent<AnalyticsPayload>).detail;
      setMetrics((current) => ({
        events: current.events + 1,
        scroll:
          payload.event === "scroll_depth"
            ? Math.max(current.scroll, payload.event_value ?? 0)
            : current.scroll,
        projects:
          current.projects + (payload.event === "project_open" ? 1 : 0),
        downloads:
          current.downloads + (payload.event === "cv_download" ? 1 : 0),
        activity: [payload, ...current.activity].slice(0, 4),
      }));
    };

    window.addEventListener("portfolio-analytics", handleAnalytics);
    trackEvent({ event: "page_view", event_label: "portfolio_home" });

    const reached = new Set<number>();
    const onScroll = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const depth = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;

      [25, 50, 75, 100].forEach((milestone) => {
        if (depth >= milestone && !reached.has(milestone)) {
          reached.add(milestone);
          trackEvent({
            event: "scroll_depth",
            event_label: `${milestone}_percent`,
            event_value: milestone,
          });
        }
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("portfolio-analytics", handleAnalytics);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const site = root.current;
    const trail = pointerTrail.current;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    if (!site || !trail) return;

    let frameId: number | null = null;
    let lastFrameAt = performance.now();
    let isTracking = false;
    let hasPosition = false;
    let currentX = window.innerWidth * 0.5;
    let currentY = window.innerHeight * 0.55;
    let targetX = currentX;
    let targetY = currentY;
    let emittedX = currentX;
    let emittedY = currentY;
    let nextParticle = 0;
    let particleSpacing = 20;
    let pinnedParticle: PointerTrailParticle | null = null;
    const particles: PointerTrailParticle[] = Array.from(
      trail.children,
      (element) => ({
        element: element as HTMLSpanElement,
        x: 0,
        y: 0,
        bornAt: 0,
        active: false,
        pinned: false,
      }),
    );

    const measureParticleSpacing = () => {
      const particle = particles[0]?.element;
      if (!particle) return;

      const bounds = particle.getBoundingClientRect();
      particleSpacing = Math.max(
        12,
        Math.min(bounds.width, bounds.height) * 0.075,
      );
      targetX = Math.min(Math.max(targetX, 0), window.innerWidth);
      targetY = Math.min(Math.max(targetY, 0), window.innerHeight);
      currentX = Math.min(Math.max(currentX, 0), window.innerWidth);
      currentY = Math.min(Math.max(currentY, 0), window.innerHeight);
    };

    const emitParticle = (
      x: number,
      y: number,
      now: number,
      angle: number,
      velocity: number,
      pin = false,
    ) => {
      if (pin && pinnedParticle) {
        pinnedParticle.pinned = false;
        pinnedParticle.bornAt = now;
      }

      const particle = particles[nextParticle];
      nextParticle = (nextParticle + 1) % particles.length;

      particle.x = x;
      particle.y = y;
      particle.bornAt = now;
      particle.active = true;
      particle.pinned = pin;
      if (pin) pinnedParticle = particle;
      particle.element.style.setProperty("--particle-x", `${x}px`);
      particle.element.style.setProperty("--particle-y", `${y}px`);
      particle.element.style.setProperty("--particle-angle", `${angle}deg`);
      particle.element.style.setProperty(
        "--particle-stretch",
        `${1 + velocity * 0.11}`,
      );
      particle.element.style.setProperty(
        "--particle-squash",
        `${1 - velocity * 0.045}`,
      );
      particle.element.style.opacity = "1";
    };

    const renderPointer = (now: number) => {
      frameId = null;
      const elapsed = Math.min(now - lastFrameAt, 50);
      lastFrameAt = now;
      const reduceMotion = prefersReducedMotion.matches;
      const follow = reduceMotion ? 1 : 1 - Math.exp(-elapsed * 0.018);
      const deltaX = targetX - currentX;
      const deltaY = targetY - currentY;

      currentX += deltaX * follow;
      currentY += deltaY * follow;

      const travelX = currentX - emittedX;
      const travelY = currentY - emittedY;
      const travelDistance = Math.hypot(travelX, travelY);
      const velocity = Math.min(travelDistance / 88, 1);
      const angle = Math.atan2(travelY, travelX) * (180 / Math.PI);

      if (isTracking && travelDistance >= (reduceMotion ? 1 : particleSpacing)) {
        if (reduceMotion) {
          emitParticle(currentX, currentY, now, angle, velocity, true);
          emittedX = currentX;
          emittedY = currentY;
        } else {
          const samples = Math.min(
            Math.floor(travelDistance / particleSpacing),
            particles.length,
          );

          for (let index = 1; index <= samples; index += 1) {
            const distance = index * particleSpacing;
            const ratio = Math.min(distance / travelDistance, 1);
            emitParticle(
              emittedX + travelX * ratio,
              emittedY + travelY * ratio,
              now,
              angle,
              velocity,
              index === samples,
            );
          }

          const advanced = samples * particleSpacing;
          emittedX += (travelX / travelDistance) * advanced;
          emittedY += (travelY / travelDistance) * advanced;
        }
      } else if (isTracking && pinnedParticle && travelDistance > 0) {
        pinnedParticle.x = currentX;
        pinnedParticle.y = currentY;
        pinnedParticle.element.style.setProperty(
          "--particle-x",
          `${currentX}px`,
        );
        pinnedParticle.element.style.setProperty(
          "--particle-y",
          `${currentY}px`,
        );
      }

      let hasFadingParticle = false;
      for (let index = 0; index < particles.length; index += 1) {
        const particle = particles[index];
        if (!particle.active) continue;

        if (particle.pinned) {
          particle.element.style.opacity = "1";
          continue;
        }

        const progress = (now - particle.bornAt) / POINTER_TRAIL_LIFETIME;
        if (progress >= 1) {
          particle.active = false;
          particle.element.style.opacity = "0";
          continue;
        }

        particle.element.style.opacity = `${emberOpacity(progress)}`;
        hasFadingParticle = true;
      }

      const stillFollowing =
        isTracking &&
        Math.hypot(targetX - currentX, targetY - currentY) > 0.1;
      if (stillFollowing || hasFadingParticle) {
        frameId = requestAnimationFrame(renderPointer);
      } else if (!pinnedParticle) {
        site.classList.remove("is-pointer-active");
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      isTracking = true;
      site.classList.add("is-pointer-active");

      if (!hasPosition) {
        const now = performance.now();
        hasPosition = true;
        currentX = targetX;
        currentY = targetY;
        emittedX = targetX;
        emittedY = targetY;
        site.classList.add("is-pointer-active");
        emitParticle(targetX, targetY, now, 0, 0, true);
      }

      if (frameId === null) frameId = requestAnimationFrame(renderPointer);
    };

    const stopTracking = () => {
      isTracking = false;
      hasPosition = false;
      if (pinnedParticle) {
        pinnedParticle.pinned = false;
        pinnedParticle.bornAt = performance.now();
        pinnedParticle = null;
      }
      if (frameId === null) frameId = requestAnimationFrame(renderPointer);
    };

    const pauseTracking = () => {
      isTracking = false;
      if (frameId === null) frameId = requestAnimationFrame(renderPointer);
    };

    measureParticleSpacing();
    site.addEventListener("pointermove", handlePointerMove, { passive: true });
    site.addEventListener("pointerdown", handlePointerMove, { passive: true });
    site.addEventListener("pointerleave", stopTracking);
    site.addEventListener("pointerup", pauseTracking);
    site.addEventListener("pointercancel", stopTracking);
    window.addEventListener("resize", measureParticleSpacing, { passive: true });

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      site.removeEventListener("pointermove", handlePointerMove);
      site.removeEventListener("pointerdown", handlePointerMove);
      site.removeEventListener("pointerleave", stopTracking);
      site.removeEventListener("pointerup", pauseTracking);
      site.removeEventListener("pointercancel", stopTracking);
      window.removeEventListener("resize", measureParticleSpacing);
      site.classList.remove("is-pointer-active");
      particles.forEach(({ element }) => {
        element.style.opacity = "0";
      });
    };
  }, []);

  useGSAP(
    () => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".site-nav", { y: -30, opacity: 0, duration: 0.8 })
        .from(
          ".hero-kicker, .hero-title, .hero-copy, .hero-actions",
          { y: 34, opacity: 0, duration: 0.9, stagger: 0.11 },
          "-=0.35",
        )
        .from(
          ".portrait-shell",
          { scale: 0.82, opacity: 0, duration: 1.2 },
          "-=0.75",
        )
        .from(
          ".skill-orbit",
          { scale: 0, opacity: 0, duration: 0.7, stagger: 0.06 },
          "-=0.85",
        );

      gsap.utils.toArray<HTMLElement>(".scale-media").forEach((media) => {
        gsap.fromTo(
          media,
          { scale: 0.82, opacity: 0.38 },
          {
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: media,
              start: "top 90%",
              end: "bottom 35%",
              scrub: true,
            },
          },
        );
      });

      const desktop = gsap.matchMedia();
      desktop.add("(min-width: 960px)", () => {
        ScrollTrigger.create({
          trigger: ".career-grid",
          start: "top 18%",
          end: "bottom 65%",
          pin: ".career-intro",
          pinSpacing: false,
        });
      });

      gsap.utils.toArray<HTMLElement>(".reveal").forEach((item) => {
        gsap.from(item, {
          y: 56,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: item, start: "top 86%" },
        });
      });

      return () => desktop.revert();
    },
    { scope: root },
  );

  const handleNav = (label: string) => {
    trackEvent({ event: "nav_click", event_label: label });
    setMenuOpen(false);
  };

  const handleProject = (index: number) => {
    setExpandedProject(index);
    trackEvent({ event: "project_open", event_label: projects[index].name });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setJoined(true);
    trackEvent({ event: "waitlist_submit", event_label: "portfolio_waitlist" });
  };

  return (
    <main ref={root} className="site-shell">
      <div ref={pointerTrail} className="pointer-trail" aria-hidden="true">
        {Array.from({ length: POINTER_TRAIL_PARTICLE_COUNT }, (_, index) => (
          <span className="pointer-trail-particle" key={index} />
        ))}
      </div>
      <nav className="site-nav" aria-label="Primary navigation">
        <a className="wordmark" href="#top" onClick={() => handleNav("home")}>
          DATA <span>×</span> CREATIVE
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <HiXMark /> : <HiBars3 />}
        </button>
        <div className={`nav-links ${menuOpen ? "is-open" : ""}`}>
          <a href="#work" onClick={() => handleNav("work")}>
            Work
          </a>
          <a href="#experience" onClick={() => handleNav("experience")}>
            Experience
          </a>
          <a href="#credentials" onClick={() => handleNav("credentials")}>
            Credentials
          </a>
          <a
            className="nav-cta"
            href="#waitlist"
            onClick={() => handleNav("waitlist")}
          >
            Contact Me
          </a>
        </div>
      </nav>

      <section className="hero" id="top">
        <HeroWebGL />
        <div className="hero-ambient hero-ambient-left" />
        <div className="hero-ambient hero-ambient-right" />
        <p className="hero-kicker">Precision Performance Marketing. Powered by Data, Scaled by AI.</p>
        <h1 className="hero-title">
          Hi, Im Vincent!
          <span>Focusing on changing complex data to clear performance.</span>
        </h1>
        <p className="hero-copy">
          Fresh Graduate from Telkom University, Majoring in Business Management Telecommunication and Informatics,
         <span> Specializing in Performance Marketing & Data Analytics. </span>
        </p>
        <div className="hero-actions">
          <a
            className="button button-primary"
            href="#work"
            onClick={() => handleNav("view_work")}
          >
            Explore my Work <HiArrowRight />
          </a>
          <a
            className="button button-secondary"
            href="/cv-placeholder.txt"
            download
            onClick={() =>
              trackEvent({ event: "cv_download", event_label: "hero_cv" })
            }
          >
            Download CV <HiArrowDownTray />
          </a>
        </div>

        <div className="hero-visual" aria-label="Portrait framed by core skills">
          <div className="orbit-line orbit-line-one" />
          <div className="orbit-line orbit-line-two" />
          {skills.map(({ name, Icon, className }) => (
            <div
              className={`skill-orbit ${className}`}
              title={name}
              key={name}
            >
              <Icon aria-hidden="true" />
              <span className="sr-only">{name}</span>
            </div>
          ))}
          <div className="portrait-shell scale-media">
            <Image
              src="/profile-placeholder.svg"
              alt="Replace this placeholder with your portrait"
              width={900}
              height={1200}
              priority
            />
            <div className="portrait-caption">
              <span>Replace with your photo</span>
              <strong>Portrait slot ready</strong>
            </div>
          </div>
        </div>
        <a className="scroll-cue" href="#work" aria-label="Scroll to work">
          <span>Scroll to the signal</span>
          <HiArrowDown />
        </a>
      </section>

      <div className="marquee" aria-label="Capabilities">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((item, index) => (
            <span key={`${item}-${index}`}>
              {item}
              <i />
            </span>
          ))}
        </div>
      </div>

      <section className="section work-section" id="work">
        <header className="section-heading reveal">
          <p>Built to be measured</p>
          <h2>
            Don't just read about my data skill&apos;s{" "}
            <em> Watch them work!</em>
          </h2>
          <span>
            Translating interactions into data. This live dashboard demonstrates my 
            current GTM tracking progress in real-time.
          </span>
        </header>

        <div className="flagship-grid">
          <article className="flagship-card bento-feature reveal">
            <div className="card-topline">
              <span>Google Tag Manager portfolio </span>
              <b>live</b>
            </div>
            <div>
              <h3>A landing page that observes itself.</h3>
              <p>
                A typed event layer captures meaningful actions, feeds Google
                Tag Manager, and makes the current session understandable at a
                glance.
              </p>
            </div>
            <div className="event-schema">
              <code>event: &quot;scroll_depth&quot;</code>
              <code>event_value: {metrics.scroll || 0}</code>
              <code>timestamp: new Date()</code>
            </div>
          </article>

          <article className="flagship-card dashboard-card reveal">
            <div className="card-topline">
              <span>Live session</span>
              <b className="live-status">Listening</b>
            </div>
            <div className="metric-row">
              <div>
                <strong>{metrics.events.toString().padStart(2, "0")}</strong>
                <span>Events</span>
              </div>
              <div>
                <strong>{metrics.scroll}%</strong>
                <span>Max scroll</span>
              </div>
              <div>
                <strong>{metrics.projects}</strong>
                <span>Project opens</span>
              </div>
            </div>
            <div className="sparkline" aria-hidden="true">
              {[34, 48, 40, 66, 54, 78, 62, 94].map((height, index) => (
                <i key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
          </article>

          <article className="flagship-card activity-card reveal">
            <div className="card-topline">
              <span>Recent activity</span>
              <b>{metrics.downloads} downloads</b>
            </div>
            <div className="activity-list" aria-live="polite">
              {metrics.activity.length ? (
                metrics.activity.map((item, index) => (
                  <div key={`${item.timestamp}-${index}`}>
                    <i />
                    <span>{item.event.replaceAll("_", " ")}</span>
                    <time>
                      {item.timestamp
                        ? new Date(item.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })
                        : "now"}
                    </time>
                  </div>
                ))
              ) : (
                <p>Interact with the page to create the first signal.</p>
              )}
            </div>
          </article>
        </div>
      </section>

      <section className="section project-section">
        <header className="section-heading section-heading-row reveal">
          <div>
            <p>Smaller systems, sharp outcomes</p>
            <h2>Projects that make decisions easier.</h2>
          </div>
          <span>
            These concept slots are ready to be replaced with your real
            screenshots, methods, and impact.
          </span>
        </header>

        <div className="project-accordion reveal">
          {projects.map((project, index) => (
            <button
              type="button"
              className={`project-panel ${project.accent} ${
                expandedProject === index ? "is-active" : ""
              }`}
              key={project.name}
              onClick={() => handleProject(index)}
              aria-expanded={expandedProject === index}
            >
              <span className="project-index">0{index + 1}</span>
              <div className="project-content">
                <span>{project.discipline}</span>
                <h3>{project.name}</h3>
                <p>{project.summary}</p>
                <div className="project-detail">
                  <p>{project.detail}</p>
                  <span>
                    View concept <HiArrowRight />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="section career-section" id="experience">
        <div className="career-grid">
          <div className="career-intro">
            <p>Work Experience</p>
            <h2>Roles and Companies i've worked with.</h2>
            <span>
              Practical Breakdown, of my roles, key contribution, and 
              achievement.
            </span>
          </div>
          <div className="career-list">
            {careerChapters.map((chapter) => (
              <article className="career-item reveal" key={chapter.period}>
                <div>
                  <span>{chapter.period}</span>
                  <i />
                </div>
                <div>
                  <h3>{chapter.title}</h3>
                  <strong>{chapter.company}</strong>
                  <p>{chapter.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section credentials-section" id="credentials">
        <header className="section-heading reveal">
          <p>The learning trail</p>
          <h2>Education and proof of practice.</h2>
          <span>
            An editorial frame for your degree, focused programs, and verified
            credentials.
          </span>
        </header>
        <div className="credential-layout">
          <article className="education-card scale-media">
            <span>Education</span>
            <div>
              <h3>Education</h3>
              <p>Telkom University · Business Management Telecommunication and Informatics · GPA: 3,85</p>
            </div>
            <div className="education-orbit" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          </article>
          <div className="certification-list">
            {["Measurement", "Data", "Product & creative"].map(
              (credential, index) => (
                <article className="certification-card reveal" key={credential}>
                  <span>0{index + 1}</span>
                  <div>
                    <h3>{credential}</h3>
                    <p>Add a verified credential and issuing organization.</p>
                  </div>
                  <HiArrowRight />
                </article>
              ),
            )}
          </div>
        </div>
      </section>

      <section className="section notes-section">
        <div className="notes-portrait scale-media">
          <div className="notes-portrait-shape">
            <span>Working principles</span>
          </div>
          <div className="mini-avatars" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="notes-content reveal">
          <p>{workingNotes[noteIndex].theme}</p>
          <blockquote>“{workingNotes[noteIndex].quote}”</blockquote>
          <div className="carousel-controls">
            <span>
              {String(noteIndex + 1).padStart(2, "0")} /{" "}
              {String(workingNotes.length).padStart(2, "0")}
            </span>
            <div>
              <button
                type="button"
                aria-label="Previous working principle"
                onClick={() =>
                  setNoteIndex(
                    (noteIndex - 1 + workingNotes.length) %
                      workingNotes.length,
                  )
                }
              >
                <HiChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Next working principle"
                onClick={() =>
                  setNoteIndex((noteIndex + 1) % workingNotes.length)
                }
              >
                <HiChevronRight />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="waitlist-section" id="waitlist">
        <div className="waitlist-glow" />
        <p>See the full signal first</p>
        <h2>The portfolio is taking shape. Join the private launch list.</h2>
        <span>
          Get one thoughtful email when the complete case studies and live
          analytics dashboard are ready.
        </span>
        {joined ? (
          <div className="success-message" role="status">
            <HiCheck />
            <div>
              <strong>You&apos;re on the list.</strong>
              <span>The next update will land when the work is ready.</span>
            </div>
          </div>
        ) : (
          <form className="waitlist-form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="waitlist-email">
              Work email
            </label>
            <input
              id="waitlist-email"
              type="email"
              name="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
            <button type="submit">
              Contact Me <HiArrowRight />
            </button>
          </form>
        )}
        <small>No noise. Just the launch note and the work behind it.</small>
      </section>

      <footer>
        <a className="wordmark" href="#top">
          DATA <span>×</span> CREATIVE
        </a>
        <p>Built with Next.js, GSAP, and a measurable point of view.</p>
        <div>
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#credentials">Credentials</a>
        </div>
      </footer>
    </main>
  );
}
