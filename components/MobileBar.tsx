"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Phone, Mail } from "lucide-react";
import { profile } from "../lib/data";

// Phone-only contact bar: always one tap from WhatsApp / call / email once you scroll past the hero.
export default function MobileBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let pastHero = false, inContact = false;
    const apply = () => {
      const v = pastHero && !inContact;
      setShow(v);
      document.documentElement.classList.toggle("mbar-on", v);
    };
    const onScroll = () => { pastHero = scrollY > innerHeight * 0.7; apply(); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const el = document.getElementById("contact");
    const io = el ? new IntersectionObserver(([e]) => { inContact = e.isIntersecting; apply(); }, { threshold: 0.25 }) : null;
    if (el && io) io.observe(el);
    return () => { removeEventListener("scroll", onScroll); io?.disconnect(); document.documentElement.classList.remove("mbar-on"); };
  }, []);

  return (
    <div className={`mbar ${show ? "show" : ""}`} aria-hidden={!show}>
      <a href={profile.whatsapp} target="_blank" rel="noreferrer" className="mbar-main" tabIndex={show ? 0 : -1}><MessageCircle size={17} /> WhatsApp</a>
      <a href={`tel:${profile.phone}`} aria-label="Call" tabIndex={show ? 0 : -1}><Phone size={17} /></a>
      <a href={`mailto:${profile.email}`} aria-label="Email" tabIndex={show ? 0 : -1}><Mail size={17} /></a>
    </div>
  );
}
