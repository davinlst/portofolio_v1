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
  "Measurement strategy",
  "Product analytics",
  "Growth experiments",
  "Dashboard systems",
  "Research synthesis",
  "Creative direction",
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

export function Portfolio() {
  const root = useRef<HTMLElement>(null);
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
    const supportsHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    );
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    if (!site || !supportsHover.matches) return;

    let frameId: number | null = null;
    let isActive = false;
    let currentX = window.innerWidth * 0.5;
    let currentY = window.innerHeight * 0.55;
    let targetX = currentX;
    let targetY = currentY;
    let lastPointerMove = performance.now();

    const renderPointer = (now: number) => {
      const idleDuration = now - lastPointerMove;
      const idleBlend = prefersReducedMotion.matches
        ? 0
        : Math.min(Math.max((idleDuration - 320) / 1100, 0), 1);
      const driftX =
        (Math.sin(now * 0.00072) * 15 + Math.sin(now * 0.00131) * 5) *
        idleBlend;
      const driftY =
        (Math.cos(now * 0.00061) * 11 + Math.sin(now * 0.00107) * 4) *
        idleBlend;
      const animatedTargetX = targetX + driftX;
      const animatedTargetY = targetY + driftY;
      const deltaX = animatedTargetX - currentX;
      const deltaY = animatedTargetY - currentY;
      const distance = Math.hypot(deltaX, deltaY);
      const velocity = Math.min(distance / 88, 1);
      const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

      currentX += deltaX * 0.105;
      currentY += deltaY * 0.105;

      site.style.setProperty("--pointer-x", `${currentX}px`);
      site.style.setProperty("--pointer-y", `${currentY}px`);
      site.style.setProperty("--pointer-angle", `${angle}deg`);
      site.style.setProperty(
        "--pointer-stretch",
        `${1 + velocity * 0.11}`,
      );
      site.style.setProperty(
        "--pointer-squash",
        `${1 - velocity * 0.045}`,
      );

      if (
        isActive &&
        (!prefersReducedMotion.matches || distance > 0.18)
      ) {
        frameId = requestAnimationFrame(renderPointer);
      } else {
        frameId = null;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      lastPointerMove = performance.now();

      if (!isActive) {
        isActive = true;
        currentX = targetX;
        currentY = targetY;
        site.classList.add("is-pointer-active");
      }

      if (frameId === null) frameId = requestAnimationFrame(renderPointer);
    };

    const handlePointerLeave = () => {
      isActive = false;
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      frameId = null;
      site.classList.remove("is-pointer-active");
      site.style.setProperty("--pointer-stretch", "1");
      site.style.setProperty("--pointer-squash", "1");
    };

    site.addEventListener("pointermove", handlePointerMove, { passive: true });
    site.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      site.removeEventListener("pointermove", handlePointerMove);
      site.removeEventListener("pointerleave", handlePointerLeave);
      site.classList.remove("is-pointer-active");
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
            Join the waitlist
          </a>
        </div>
      </nav>

      <section className="hero" id="top">
        <HeroWebGL />
        <div className="hero-ambient hero-ambient-left" />
        <div className="hero-ambient hero-ambient-right" />
        <p className="hero-kicker">Data-led growth, made human</p>
        <h1 className="hero-title">
          I turn noisy signals
          <span>into clear moves.</span>
        </h1>
        <p className="hero-copy">
          A portfolio in progress for work that connects analytics, product
          thinking, and creative systems.
        </p>
        <div className="hero-actions">
          <a
            className="button button-primary"
            href="#work"
            onClick={() => handleNav("view_work")}
          >
            Explore selected work <HiArrowRight />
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
            The flagship project is this portfolio&apos;s{" "}
            <em>measurement layer.</em>
          </h2>
          <span>
            The interface turns real session events into visible proof of
            instrumentation, not another static case-study claim.
          </span>
        </header>

        <div className="flagship-grid">
          <article className="flagship-card bento-feature reveal">
            <div className="card-topline">
              <span>GTM portfolio intelligence</span>
              <b>Building live</b>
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
            <p>Experience, with the signal intact</p>
            <h2>A career told through decisions, not duties.</h2>
            <span>
              Your content can drop into this structure without changing the
              page&apos;s visual rhythm.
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
              <h3>Add your degree or program</h3>
              <p>Institution · Field of study · Graduation year</p>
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
              Join the waitlist <HiArrowRight />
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
