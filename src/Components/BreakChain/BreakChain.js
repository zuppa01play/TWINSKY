// import React, { useLayoutEffect, useRef } from "react";
// import gsap from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";
// import "./BreakChain.css";
// import ImageOne from "./BreakOne.webp";
// import ImageTwo from "./BreakTwo.webp";
// import ImageThree from "./BreakThree.webp";

// gsap.registerPlugin(ScrollTrigger);

// const pg = (name) => `.twin_break_home_pg_${name}`;

// /* `hidden` is the clip each image opens from: a widening frame, then a wipe
//    from the Chained side to the Set Free side, then two halves parting. */
// const CHAPTERS = [
//   {
//     heading: "Money",
//     image: ImageOne,
//     alt: "Money, chained versus set free: the cost of crashing real drones compared with crashing in simulation.",
//     chained: "Every crash means repairs or a write-off, and then another drone to build.",
//     free: "A virtual crash breaks nothing. Fail, fix it and fly again.",
//     hidden: "inset(16% 14% 16% 14%)",
//     zoom: 1.12,
//     rise: 120,
//     pause: 0.35,
//   },
//   {
//     heading: "Pilot Skills",
//     image: ImageTwo,
//     alt: "Pilot skills, chained versus set free: a team tied to the test site compared with a team working from their desks.",
//     chained: "Your scarce pilots and coders spend their days at test sites, chasing one fault at a time.",
//     free: "They find and fix bugs from their desks, and go to the field to confirm what already works.",
//     hidden: "inset(0% 72% 0% 0%)",
//     zoom: 1.1,
//     rise: 170,
//     pause: 0.7,
//   },
//   {
//     heading: "Time",
//     image: ImageThree,
//     alt: "Time, chained versus set free: waiting on travel, weather and test sites compared with flying any condition in simulation.",
//     chained: "Every change waits for travel, the right weather and a free test site.",
//     free: "Make a change, then fly it in wind, rain, night or jamming without leaving your desk.",
//     hidden: "inset(0% 50% 0% 50%)",
//     zoom: 1.12,
//     rise: 120,
//     pause: 0.35,
//   },
// ];

// /* Reserve the exact shape of each image, so nothing is cropped or stretched. */
// const fitFrame = (img) => {
//   if (!img || !img.naturalWidth) return;
//   img.parentElement.style.setProperty("--twin_break_ratio", img.naturalWidth / img.naturalHeight);
// };

// const animateChapter = (panel, chapter, strength) => {
//   const find = gsap.utils.selector(panel);
//   const figure = find(pg("figure"))[0];
//   const content = find(pg("content"))[0];
//   const title = find(pg("title"))[0];
//   const across = { trigger: panel, start: "top bottom", end: "bottom top", scrub: true };
//   const glide = (targets, from, to, scrollTrigger) =>
//     gsap.fromTo(targets, from, { ...to, ease: "none", scrollTrigger: { scrub: 0.5, ...scrollTrigger } });

//   // Behind: the blurred backdrop falls behind the page, two layers of lights rush ahead of it
//   glide(find(pg("parallax")), { yPercent: -20 * strength }, { yPercent: 20 * strength }, across);
//   glide(find(pg("motes_far")), { yPercent: 14 * strength }, { yPercent: -14 * strength }, across);
//   glide(find(pg("motes_near")), { yPercent: 42 * strength }, { yPercent: -42 * strength }, across);

//   // Orange light travels from the Chained side to the Set Free side
//   glide(find(pg("light")), { xPercent: -45 }, { xPercent: 45 }, across);

//   // Heading lags as it leaves, fading as the image slides up over it
//   glide(find(pg("title_drift")), { y: 0 }, { y: 190 * strength }, { trigger: title, start: "top 34%", end: "top -20%" });
//   glide(find(pg("title_drift")), { opacity: 1 }, { opacity: 0 }, { trigger: title, start: "top 30%", end: "top 13%" });

//   // Image rises into place, then opens
//   glide(find(pg("drift")), { y: chapter.rise * strength }, { y: 0 }, { trigger: figure, start: "top bottom", end: "center 55%" });
//   gsap
//     .timeline({ defaults: { ease: "power2.out", duration: 1 }, scrollTrigger: { trigger: figure, start: "top 92%", end: "top 24%", scrub: 0.5 } })
//     .fromTo(find(pg("frame")), { clipPath: chapter.hidden }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
//     .fromTo(find(pg("shade")), { opacity: 0.75 }, { opacity: 0, duration: 0.8 }, 0);

//   // Inside the frame the picture moves slower than its window. It is whole and
//   // uncropped while centred; the shift always stays within the zoom's margin.
//   const zoom = 1 + (chapter.zoom - 1) * strength;
//   const shift = ((zoom - 1) / 2) * 90;
//   gsap
//     .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: figure, start: "top bottom", end: "bottom top", scrub: true } })
//     .fromTo(find(pg("image")), { scale: zoom, yPercent: -shift }, { scale: 1, yPercent: 0, duration: 0.44 })
//     .to(find(pg("image")), { scale: zoom, yPercent: shift, duration: 0.44 }, 0.56);

//   // ...and the frame sinks back into the dark as the next chapter arrives
//   gsap.to(find(pg("frame")), { opacity: 0.3, scale: 1 - 0.08 * strength, ease: "none", scrollTrigger: { trigger: figure, start: "bottom 45%", end: "bottom top", scrub: true } });

//   // The two sides climb at different speeds and meet level with each other
//   const climb = { trigger: content, start: "top bottom", end: "top 58%" };
//   glide(find(pg("chained")), { y: 50 * strength }, { y: 0 }, climb);
//   glide(find(pg("free")), { y: 170 * strength }, { y: 0 }, climb);

//   gsap.from(find(pg("heading")), {
//     y: 56 * strength, opacity: 0, duration: 1, ease: "power3.out",
//     scrollTrigger: { trigger: title, start: "top 88%", toggleActions: "play none none reverse" },
//   });

//   // Chained, then the chain breaks, then Set Free
//   gsap
//     .timeline({ defaults: { duration: 0.9, ease: "power3.out" }, scrollTrigger: { trigger: content, start: "top 84%", toggleActions: "play none none reverse" } })
//     .from(find(`${pg("chained")} > *`), { y: 32, opacity: 0, stagger: 0.12 }, 0)
//     .from(find(pg("links")), { opacity: 0, duration: 0.5 }, 0.2)
//     .from(find(pg("link_chained")), { x: 14, duration: 0.7 }, 0.2 + chapter.pause)
//     .from(find(pg("link_free")), { x: -14, duration: 0.7 }, 0.2 + chapter.pause)
//     .from(find(pg("line")), { "--twin_break_grow": 0, duration: 1.1 }, 0.25 + chapter.pause)
//     .from(find(`${pg("free")} > *`), { y: 32, opacity: 0, stagger: 0.12 }, 0.35 + chapter.pause);
// };

// const BreakChain = ({ id = "break-chain" }) => {
//   const root = useRef(null);

//   useLayoutEffect(() => {
//     const section = root.current;
//     section.querySelectorAll(pg("image")).forEach(fitFrame); // cached images

//     const media = gsap.matchMedia(section);
//     media.add(
//       {
//         large: "(min-width: 768px)",
//         small: "(max-width: 767.98px)",
//         reduce: "(prefers-reduced-motion: reduce)",
//       },
//       ({ conditions }) => {
//         if (conditions.reduce) return;
//         section.querySelectorAll(pg("panel")).forEach((panel, i) => {
//           animateChapter(panel, CHAPTERS[i], conditions.small ? 0.5 : 1);
//         });
//       }
//     );

//     // Fonts and images can change the height: re-measure once it settles
//     let height = section.offsetHeight;
//     const refresh = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
//     const resizeWatch = new ResizeObserver(() => {
//       if (section.offsetHeight === height) return;
//       height = section.offsetHeight;
//       refresh.restart(true);
//     });
//     resizeWatch.observe(section);

//     return () => {
//       resizeWatch.disconnect();
//       refresh.kill();
//       media.revert();
//     };
//   }, []);

//   return (
//     <section ref={root} id={id} className="twin_break_home_pg_section" aria-label="From chained to set free">
//       {CHAPTERS.map(({ heading, image, alt, chained, free }) => (
//         <article key={heading} className="twin_break_home_pg_panel">
//           <div className="twin_break_home_pg_backdrop" aria-hidden="true">
//             <img className="twin_break_home_pg_parallax" src={image} alt="" loading="lazy" decoding="async" />
//             <div className="twin_break_home_pg_light"><div className="twin_break_home_pg_glow" /></div>
//             <div className="twin_break_home_pg_motes_far" />
//             <div className="twin_break_home_pg_motes_near" />
//           </div>

//           <div className="twin_break_home_pg_container">
//             <div className="twin_break_home_pg_title">
//               <div className="twin_break_home_pg_title_drift">
//                 <h2 className="twin_break_home_pg_heading">{heading}</h2>
//               </div>
//             </div>

//             <div className="twin_break_home_pg_figure">
//               <div className="twin_break_home_pg_drift">
//                 <div className="twin_break_home_pg_frame">
//                   <img
//                     className="twin_break_home_pg_image"
//                     src={image}
//                     alt={alt}
//                     loading="lazy"
//                     decoding="async"
//                     onLoad={(event) => fitFrame(event.currentTarget)}
//                   />
//                   <div className="twin_break_home_pg_shade" />
//                 </div>
//               </div>
//             </div>

//             <div className="twin_break_home_pg_content">
//               <div className="twin_break_home_pg_chained">
//                 <h3 className="twin_break_home_pg_label">Chained</h3>
//                 <p className="twin_break_home_pg_text">{chained}</p>
//               </div>

//               <div className="twin_break_home_pg_divider" aria-hidden="true">
//                 <span className="twin_break_home_pg_line" />
//                 <svg className="twin_break_home_pg_links" viewBox="0 0 112 44">
//                   <g transform="translate(29 22) rotate(-9)">
//                     <rect className="twin_break_home_pg_link_chained" x="-22" y="-11" width="44" height="22" rx="11" />
//                   </g>
//                   <g transform="translate(83 22) rotate(-9)">
//                     <rect className="twin_break_home_pg_link_free" x="-22" y="-11" width="44" height="22" rx="11" />
//                   </g>
//                 </svg>
//                 <span className="twin_break_home_pg_line" />
//               </div>

//               <div className="twin_break_home_pg_free">
//                 <h3 className="twin_break_home_pg_label">Set Free</h3>
//                 <p className="twin_break_home_pg_text">{free}</p>
//               </div>
//             </div>
//           </div>
//         </article>
//       ))}
//     </section>
//   );
// };

// export default BreakChain;


import React, { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./BreakChain.css";
// Unga logo file path-ku maathikonga
import twinskyLogo from "./BreakTwo.png";

gsap.registerPlugin(ScrollTrigger);

const rows = [
  {
    title: "Money",
    accent: "$$$",
    chained: "Every crash means repairs or a write-off, and then another drone to build.",
    free: "A virtual crash breaks nothing. Fail, fix it and fly again.",
  },
  {
    title: "Pilot skills",
    chained: "Your scarce pilots and coders spend their days at test sites, chasing one fault at a time.",
    free: "They find and fix bugs from their desks, and go to the field to confirm what already works.",
  },
  {
    title: "Time",
    chained: "Every change waits for travel, the right weather and a free test site.",
    free: "Make a change, then fly it in wind, rain, night or jamming without leaving your desk.",
  },
];

const BreakChain = () => {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(rootRef);

      gsap.from(q(".break_home_pg_heading"), {
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: rootRef.current, start: "top 75%" },
      });

      q(".break_home_pg_row").forEach((row) => {
        const pick = gsap.utils.selector(row);

        gsap
          .timeline({
            scrollTrigger: {
              trigger: row,
              start: "top 85%",
              end: "top 45%",
              scrub: 0.6,
            },
          })
          .from(pick(".break_home_pg_line"), { scaleX: 0, ease: "none" }, 0)
          .from(pick(".break_home_pg_title"), { x: -30, opacity: 0 }, 0)
          .from(pick(".break_home_pg_chained"), { y: 30, opacity: 0 }, 0.1)
          .to(pick(".break_home_pg_link_left"), { x: -7, rotate: -28 }, 0.45)
          .to(pick(".break_home_pg_link_right"), { x: 7, rotate: 28 }, 0.45)
          .from(pick(".break_home_pg_free"), { x: 50, opacity: 0.1 }, 0.5);
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section className="break_home_pg_section" ref={rootRef}>
      <div className="break_home_pg_bg" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <span key={n} className={`break_home_pg_float break_home_pg_float_${n}`} />
        ))}
      </div>

      <div className="break_home_pg_container">
        <h2 className="break_home_pg_heading">
          How
          <img className="break_home_pg_logo" src={twinskyLogo} alt="zuppa twinsky" />
          breaks each chain
        </h2>

        {rows.map((row) => (
          <article className="break_home_pg_row" key={row.title}>
            <span className="break_home_pg_line" />
            <h3 className="break_home_pg_title">
              {row.title}
              {row.accent && <span className="break_home_pg_money"> {row.accent}</span>}
            </h3>

            <div className="break_home_pg_chained">
              <h4 className="break_home_pg_label break_home_pg_label_red">
                Chained
                <span className="break_home_pg_chain" aria-hidden="true">
                  <span className="break_home_pg_link break_home_pg_link_left" />
                  <span className="break_home_pg_link break_home_pg_link_right" />
                </span>
              </h4>
              <p className="break_home_pg_text">{row.chained}</p>
            </div>

            <div className="break_home_pg_free">
              <h4 className="break_home_pg_label break_home_pg_label_green">Set free</h4>
              <p className="break_home_pg_text">{row.free}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default BreakChain;