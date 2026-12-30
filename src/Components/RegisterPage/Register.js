import React, { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Register.css";

gsap.registerPlugin(ScrollTrigger);

const WEBINAR_DATE = "[WEBINAR DATE AND TIME]"; // inga actual date podunga

const fields = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "email", label: "Work email", type: "email", autoComplete: "email" },
  {
    name: "phone",
    label: "Phone number",
    type: "tel",
    autoComplete: "tel",
    pattern: "[0-9+ \\-]{10,15}",
    title: "10 to 15 digits",
  },
];

const emptyForm = { name: "", email: "", phone: "" };

const Register = () => {
  const rootRef = useRef(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(rootRef);

      gsap
        .timeline({
          scrollTrigger: { trigger: rootRef.current, start: "top 75%" },
          defaults: { duration: 0.9, ease: "power3.out" },
        })
        .from(q(".register_pg_info"), { x: -50, opacity: 0 })
        .from(q(".register_pg_form"), { y: 50, opacity: 0 }, "-=0.6");
    });

    return () => mm.revert();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: inga unga API call add pannunga (form object-a anuppunga)
    console.log(form);
    setMessage("Registration is not connected yet.");
  };

  return (
    <section className="register_pg_section" ref={rootRef}>
      <div className="container">
        <div className="row align-items-center gy-4 gx-lg-5">
          <div className="col-12 col-lg-6 register_pg_info">
            <h2 className="register_pg_heading">Which chain is holding you back?</h2>
            <p className="register_pg_text">
              Join our webinar and see how we break it. <strong>{WEBINAR_DATE}</strong>
            </p>
          </div>

          <div className="col-12 col-lg-6">
            <form className="register_pg_form" onSubmit={handleSubmit}>
              {fields.map(({ label, ...field }) => (
                <div className="register_pg_field" key={field.name}>
                  <label className="register_pg_label" htmlFor={`register_pg_${field.name}`}>
                    {label}
                  </label>
                  <input
                    {...field}
                    id={`register_pg_${field.name}`}
                    className="register_pg_input"
                    value={form[field.name]}
                    onChange={handleChange}
                    required
                  />
                </div>
              ))}

              <button type="submit" className="register_pg_button">
                Register
              </button>
              <p className="register_pg_message" role="status">{message}</p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Register;