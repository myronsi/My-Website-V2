// Single source of truth for the facts agents read about this site.
// Used at build time by scripts/agent-ready.mjs to generate static HTML,
// Markdown, JSON-LD, llms.txt, the sitemap and the MCP data file.

import fs from "node:fs";

export const SITE_URL = "https://viserix.com";
export const BRAND = "Viserix";

export const PERSON = {
  name: "Myron Ilchenko",
  alternateName: ["Myron", "myronsi", "RonSi"],
  jobTitle: "System Programmer",
  email: "contact@viserix.com",
  image: `${SITE_URL}/Photo.png`,
  careerStart: "2023-01-02",
  cv: "https://drive.google.com/file/d/1ER1V_dzlYmZQnyIRpaRcebdWEa_4AEar/view?usp=sharing",
  tagline: "I create rich applications for everyday use and to simplify complex operations.",
  bio:
    "I am a student passionate about computer networks, back-end and system programming. " +
    "My main goal is to create immersive and innovative digital experiences that solve user problems efficiently.",
  knowsAbout: [
    "System programming",
    "Operating systems",
    "Computer networks",
    "Back-end development",
    "C",
    "Assembly",
    "Python",
    "Java",
    "TypeScript",
    "React",
  ],
};

export const SOCIAL = [
  { name: "GitHub", url: "https://github.com/myronsi" },
  { name: "LinkedIn", url: "https://www.linkedin.com/in/myron-ilchenko" },
  { name: "Instagram", url: "https://www.instagram.com/myron.il_820/" },
  { name: "YouTube", url: "https://www.youtube.com/@myronsi" },
  { name: "Telegram", url: "https://t.me/myronsi" },
];

export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";

// Used only when the CMS API cannot be reached during the build.
export const FALLBACK_PROJECTS = [
  {
    id: "messanger",
    title: "Messanger",
    description:
      "This web-based messenger enables real-time messaging with a client-server architecture, featuring a web interface and Python-based backend for connections, authentication, and message storage.",
    image: `${SITE_URL}/pictures/messenger0.5/pic1.png`,
    link: "https://messenger.viserix.com/",
    tech_stack: ["Python", "TypeScript", "WebSocket", "React", "SQLite"],
    features: ["Authentication", "Real-Time Chatting", "Deleting Messages", "Editing Messages"],
    github: "https://github.com/myronsi/messenger-back",
  },
  {
    id: "sclaufenburg",
    title: "SC Laufenburg",
    description:
      "The website of the chess club in Laufenburg, which contains information about contacts, events, archive with history and photo chronicle of the club.",
    image: `${SITE_URL}/pictures/sclaufenburg/pic1.png`,
    link: "https://www.sc-laufenburg.de/",
    tech_stack: ["React", "Tailwind", "TypeScript", "shadcn-ui"],
    features: ["Archive page", "Simple UI", "Contact Form"],
    github: "https://github.com/myronsi/schachclub-laufenburg",
  },
  {
    id: "kernelos",
    title: "Kernel of KernelOS",
    description:
      "My own-made operation system. Based on x86 architecture for i386 processor. Including basic own-made Filesystem.",
    image: `${SITE_URL}/pictures/kernelos.png`,
    link: "https://github.com/myronsi/KernelOS",
    tech_stack: ["C", "Assembly"],
    features: ["Basic Interrupt Service Routine", "Basic Mathematic Operations", "Creating File & Folders"],
    github: "https://github.com/myronsi/KernelOS",
  },
  {
    id: "primaakademiemassage",
    title: "PRIMA Akademie Massage",
    description: "My first own-made website. Only basic HTML & CSS and some JavaScript code used.",
    image: `${SITE_URL}/pictures/primaakademieloerrach.png`,
    link: "https://primaakademieloerrach.de/",
    tech_stack: ["HTML & CSS"],
    features: [],
    github: "private",
  },
];

export const FALLBACK_TECH = [
  "C", "C++", "Python", "Java", "HTML", "CSS", "JavaScript", "Git", "Arch Linux",
  "VS Code", "Tailwind CSS", "React", "TypeScript", "NPM", "MySQL",
];

// What the privacy page says lives in src/data/privacy.json, shared with the
// React privacy page. Keep it true to what the site actually does.
export const PRIVACY = JSON.parse(
  fs.readFileSync(new URL("../src/data/privacy.json", import.meta.url), "utf8"),
);
