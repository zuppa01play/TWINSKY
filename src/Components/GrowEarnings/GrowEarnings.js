import React, { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./GrowEarnings.css";

gsap.registerPlugin(ScrollTrigger);

const cards = [
  {
    title: "Savings",
    text: "Fewer drones lost in testing, so less spent on repairs and rebuilds.",
    icon: <path d="M9 3h6l-2 4h-2zM11 8h2c4 2 7 6 7 9 0 3-2 4-4 4H8c-2 0-4-1-4-4 0-3 3-7 7-9zm1 3v8m2-6.5c-1-1-4-1-4 .7s4 1.3 4 3-3 1.800-4 .8" />,
  },
  {
    title: "Resource utilisation",
    text: "Pilots and coders spend more of their time building, and less of it chasing faults.",
    icon: <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17c0-5 10-5 10-1 0-4 10-4 10 1M9 20l2 2 4-4" />,
  },
  {
    title: "Faster to market",
    text: "Bugs are sorted out before the demo, so products reach customers sooner.",
    icon: <path d="M14 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm0 4v4h3M1 8h4M1 12h3M1 16h4" />,
  },
];

const GrowEarnings = () => {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    // Pin effect desktop-la mattum. Mobile/tablet normal-a kaattum.
    mm.add(
      "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)",
      () => {
        const items = gsap.utils.toArray(".grow_pg_card", rootRef.current);
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "+=200%",
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        });

        items.slice(1).forEach((card) => {
          tl.from(card, {
            yPercent: 100,
            opacity: 0,
            scale: 0.85,
            rotationX: -35,
            filter: "blur(12px)",
            duration: 1,
            ease: "power3.out",
          }).to({}, { duration: 0.4 });
        });
      }
    );

    return () => mm.revert();
  }, []);

  return (
    <section className="grow_pg_section" ref={rootRef}>
      <div className="grow_pg_floor" aria-hidden="true" />
      <div className="grow_pg_glow" aria-hidden="true" />

      <div className="grow_pg_container">
        <header className="grow_pg_header">
          <svg className="grow_pg_arrow" viewBox="0 0 90 60" aria-hidden="true">
            <path d="M4 54C34 49 56 36 78 14M58 10l22 2-1 22" />
          </svg>
          <div>
            <h2 className="grow_pg_heading">Smash the shackles. Grow your earnings.</h2>
            <p className="grow_pg_sub">Each chain you break is a step up.</p>
          </div>
        </header>

        <div className="grow_pg_cards">
          {cards.map((card, i) => (
            <article className={`grow_pg_card grow_pg_card_${i + 1}`} key={card.title}>
              <span className="grow_pg_icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">{card.icon}</svg>
              </span>
              <div className="grow_pg_body">
                <h3 className="grow_pg_title">{card.title}</h3>
                <p className="grow_pg_text">{card.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GrowEarnings;