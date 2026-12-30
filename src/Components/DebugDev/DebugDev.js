import React, { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./DebugDev.css";
import Video from "./Video.mp4";

gsap.registerPlugin(ScrollTrigger);

const DebugDev = () => {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(rootRef);

      gsap
        .timeline({
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top 70%",
            toggleActions: "play none none reverse",
          },
          defaults: { ease: "power3.out", duration: 1 },
        })
        .from(q(".debug_ho_pg_media"), { x: -80, opacity: 0, scale: 0.92 })
        .from(q(".debug_ho_pg_line"), { y: 40, opacity: 0, stagger: 0.15 }, "-=0.6")
        .from(q(".debug_ho_pg_text"), { y: 30, opacity: 0 }, "-=0.6");
    });

    return () => mm.revert();
  }, []);

  return (
    <section className="debug_ho_pg_section" ref={rootRef}>
      <div className="debug_ho_pg_glow" aria-hidden="true" />

      <div className="debug_ho_pg_container">
        <div className="debug_ho_pg_media">
          <video
            className="debug_ho_pg_video"
            src={Video}
            controls
            playsInline
            preload="metadata"
            aria-label="Debug Dev video"
          />
        </div>

        <div className="debug_ho_pg_content">
          <h2 className="debug_ho_pg_heading">
            <span className="debug_ho_pg_line">Hear it from</span>
            <span className="debug_ho_pg_line">Debug Dev</span>
          </h2>
          <p className="debug_ho_pg_text">
            Our drone developer has been through the supply cycle many times over.
            He tells you what it was like, and what changed, in 74 seconds.
          </p>
        </div>
      </div>
    </section>
  );
};

export default DebugDev;