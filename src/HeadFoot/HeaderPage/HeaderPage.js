import React, { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import Logo from "./ZuppaLogo.png";
import "./HeaderPage.css";



const HeaderPage = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      className={`twin_head_pg_header ${
        scrolled ? "twin_head_pg_scrolled" : ""
      }`}
    >
      <div className="twin_head_pg_container">
        {/* Logo */}
        <a
          href="#home"
          className="twin_head_pg_logo"
          onClick={closeMenu}
          aria-label="ZUPPA Home"
        >
          <img src={Logo} alt="Zuppa logo" />
        </a>

        {/* Navigation */}
        <nav
          id="twin_head_pg_navigation"
          className={`twin_head_pg_nav ${
            menuOpen ? "twin_head_pg_nav_active" : ""
          }`}
        >
      

          {/* Mobile Register Button */}
          <a
            href="#webinar"
            className="twin_head_pg_mobile_register"
            onClick={closeMenu}
          >
            Register Now <ArrowUpRight size={17} />
          </a>
        </nav>

        {/* Right Side Actions */}
        <div className="twin_head_pg_actions">
          <a href="#webinar" className="twin_head_pg_register_btn" onClick={closeMenu}>
            Register Now <ArrowUpRight size={17} />
          </a>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="twin_head_pg_menu_btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="twin_head_pg_navigation"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default HeaderPage;