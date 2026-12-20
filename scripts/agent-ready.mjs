// Vite build plugin: makes the built SPA readable by AI agents and crawlers.
//
// After `vite build` it writes, into dist/:
//   - one prerendered HTML file per route (index.html, about.html, project/<id>.html, ...)
//     with the real content, one <h1>, title/description/canonical and JSON-LD
//   - a Markdown copy of every page (index.md, about.md, ...) for agents that ask for it
//   - llms.txt, sitemap.xml, site-data.json and /.well-known/mcp/server-card.json
//
// The React app still takes over in the browser: createRoot() replaces the
// prerendered markup inside #root.

import fs from "node:fs/promises";
import path from "node:path";
import {
  SITE_URL,
  BRAND,
  PERSON,
  SOCIAL,
  FALLBACK_PROJECTS,
  FALLBACK_TECH,
  PRIVACY,
} from "./site-profile.mjs";

const API = "https://vcmsadm.viserix.com/api";
const MCP_VERSION = "1.0.0";

// ---------- data ----------

async function fetchApi(endpoint) {
  const res = await fetch(`${API}/${endpoint}`, {
    headers: { Origin: SITE_URL, Referer: `${SITE_URL}/`, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${endpoint}: HTTP ${res.status}`);
  const payload = await res.json();
  if (!payload?.success || !Array.isArray(payload.data)) throw new Error(`${endpoint}: bad payload`);
  return payload.data;
}

function normalizeProject(p) {
  const github = typeof p.github === "string" && /^https?:\/\//.test(p.github) ? p.github : null;
  return {
    id: String(p.id),
    title: p.title ?? "",
    description: p.description ?? "",
    image: p.image || null,
    link: p.link || null,
    techStack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
    features: Array.isArray(p.features) ? p.features : [],
    github,
    mention: p.mention || null,
  };
}

async function loadData() {
  let projects, tech;
  try {
    projects = (await fetchApi("projects.php")).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (e) {
    console.warn(`[agent-ready] projects API unavailable (${e.message}); using fallback data`);
    projects = FALLBACK_PROJECTS;
  }
  try {
    tech = (await fetchApi("tech-stack.php"))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((t) => t.tech_name)
      .filter(Boolean);
  } catch (e) {
    console.warn(`[agent-ready] tech-stack API unavailable (${e.message}); using fallback data`);
    tech = FALLBACK_TECH;
  }
  return { projects: projects.map(normalizeProject).filter((p) => /^[\w-]+$/.test(p.id)), tech };
}

function yearsOfExperience() {
  const start = new Date(PERSON.careerStart);
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  if (now < new Date(now.getFullYear(), start.getMonth(), start.getDate())) years--;
  return Math.max(years, 0);
}

// ---------- page model ----------
// A page is { path, file, title, description, h1, sections: [{ h2, blocks }], jsonld }.
// A block is { p: Inline[] } or { ul: Inline[][] }; Inline is a string or { text, href }.

const link = (text, href) => ({ text, href });

function projectItem(p) {
  return [link(p.title, `/project/${p.id}`), ` – ${p.description}`];
}

function contactBlocks() {
  return [
    { p: ["Email: ", link(PERSON.email, `mailto:${PERSON.email}`)] },
    { p: ["Or use the contact form on ", link("the contact page", "/contact"), ". I'll get back to you soon."] },
    { ul: SOCIAL.map((s) => [link(s.name, s.url)]) },
  ];
}

function buildPages({ projects, tech }) {
  const years = yearsOfExperience();
  const aboutBlocks = [
    { p: [PERSON.bio] },
    {
      ul: [
        [`${projects.length} projects`],
        [`${years}+ years of programming experience (since ${PERSON.careerStart.slice(0, 4)})`],
        [link("Download CV", PERSON.cv)],
      ],
    },
  ];
  const projectBlocks = [{ ul: projects.map(projectItem) }];
  const techBlocks = [{ p: [tech.join(", ")] }];

  const pages = [
    {
      path: "/",
      file: "index",
      type: "ProfilePage",
      title: `${PERSON.name} – ${PERSON.jobTitle}`,
      description: `${PERSON.name} is a system programmer who builds applications that simplify complex operations. Projects, tech stack and contact details.`,
      h1: `${PERSON.name} – ${PERSON.jobTitle}`,
      sections: [
        { blocks: [{ p: [PERSON.tagline] }] },
        { h2: "About me", blocks: aboutBlocks },
        { h2: "Projects", blocks: projectBlocks },
        { h2: "Tech stack", blocks: techBlocks },
        { h2: "Contact", blocks: contactBlocks() },
      ],
    },
    {
      path: "/about",
      file: "about",
      type: "AboutPage",
      title: `About ${PERSON.name} – ${BRAND}`,
      description: `About ${PERSON.name}: a student and system programmer focused on computer networks, back-end and system programming.`,
      h1: `About ${PERSON.name}`,
      sections: [
        { blocks: aboutBlocks },
        { h2: "Skills", blocks: [{ p: [PERSON.knowsAbout.join(", ")] }] },
      ],
    },
    {
      path: "/portfolio",
      file: "portfolio",
      type: "CollectionPage",
      title: `Projects by ${PERSON.name} – ${BRAND}`,
      description: `Projects by ${PERSON.name}: ${projects.map((p) => p.title).join(", ")}.`,
      h1: `Projects by ${PERSON.name}`,
      sections: [
        { h2: "Projects", blocks: projectBlocks },
        { h2: "Tech stack", blocks: techBlocks },
      ],
    },
    {
      path: "/contact",
      file: "contact",
      type: "ContactPage",
      title: `Contact ${PERSON.name} – ${BRAND}`,
      description: `How to contact ${PERSON.name}: email ${PERSON.email}, contact form and social profiles.`,
      h1: `Contact ${PERSON.name}`,
      sections: [{ blocks: contactBlocks() }],
    },
    {
      path: "/privacy",
      file: "privacy",
      type: "WebPage",
      title: `Privacy policy – ${BRAND}`,
      description: `Privacy policy for ${SITE_URL.replace("https://", "")}: what data the site processes and why.`,
      h1: "Privacy policy",
      sections: [
        { blocks: [{ p: [`Last updated: ${PRIVACY.updated}`] }] },
        ...PRIVACY.sections.map((s) => ({ h2: s.h, blocks: s.p.map((t) => ({ p: [t] })) })),
      ],
    },
    ...projects.map((p) => {
      const linksList = [];
      if (p.link && p.link !== p.github) linksList.push([link("Live project", p.link)]);
      if (p.github) linksList.push([link("Source code on GitHub", p.github)]);
      if (p.mention) linksList.push([link("Credit on the project's site", p.mention)]);
      return {
        path: `/project/${p.id}`,
        file: `project/${p.id}`,
        type: "WebPage",
        project: p,
        title: `${p.title} – Project by ${PERSON.name}`,
        description: p.description,
        h1: p.title,
        sections: [
          { blocks: [{ p: [p.description] }] },
          p.techStack.length && { h2: "Tech stack", blocks: [{ p: [p.techStack.join(", ")] }] },
          p.features.length && { h2: "Features", blocks: [{ ul: p.features.map((f) => [f]) }] },
          linksList.length && { h2: "Links", blocks: [{ ul: linksList }] },
          { blocks: [{ p: [link("← All projects", "/portfolio")] }] },
        ].filter(Boolean),
      };
    }),
  ];
  return pages;
}

// ---------- rendering ----------

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const abs = (href) => (href.startsWith("/") ? SITE_URL + (href === "/" ? "/" : href) : href);
const mdEsc = (s) => String(s).replace(/([\\`*_[\]])/g, "\\$1");

function inlineHtml(parts) {
  return parts
    .map((x) => {
      if (typeof x === "string") return esc(x);
      const external = /^https?:\/\//.test(x.href);
      return `<a href="${esc(x.href)}"${external ? ' rel="noopener"' : ""}>${esc(x.text)}</a>`;
    })
    .join("");
}

function inlineMd(parts) {
  return parts
    .map((x) => (typeof x === "string" ? mdEsc(x) : `[${mdEsc(x.text)}](${abs(x.href).replace(/ /g, "%20")})`))
    .join("");
}

function blocksHtml(blocks) {
  return blocks
    .map((b) => (b.p ? `<p>${inlineHtml(b.p)}</p>` : `<ul>${b.ul.map((li) => `<li>${inlineHtml(li)}</li>`).join("")}</ul>`))
    .join("\n");
}

function blocksMd(blocks) {
  return blocks
    .map((b) => (b.p ? inlineMd(b.p) : b.ul.map((li) => `- ${inlineMd(li)}`).join("\n")))
    .join("\n\n");
}

const NAV = [
  ["Home", "/"],
  ["About", "/about"],
  ["Projects", "/portfolio"],
  ["Contact", "/contact"],
];
const FOOTER_LINKS = [
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["llms.txt", "/llms.txt"],
];

function bodyHtml(page) {
  const sections = page.sections
    .map((s) => (s.h2 ? `<section>\n<h2>${esc(s.h2)}</h2>\n${blocksHtml(s.blocks)}\n</section>` : blocksHtml(s.blocks)))
    .join("\n");
  const year = new Date().getFullYear();
  return `<div id="prerender">
<header><nav aria-label="Main">${NAV.map(([t, h]) => `<a href="${h}">${t}</a>`).join(" ")}</nav></header>
<main>
<h1>${esc(page.h1)}</h1>
${sections}
</main>
<footer><nav aria-label="Site">${FOOTER_LINKS.map(([t, h]) => `<a href="${h}">${t}</a>`).join(" · ")}</nav>
<p>© ${year} ${BRAND} · ${esc(PERSON.name)} · <a href="mailto:${PERSON.email}">${PERSON.email}</a></p></footer>
</div>`;
}

function pageMd(page) {
  // Project pages open with their description already, so skip the summary line there.
  const out = page.project ? [`# ${page.h1}`, ""] : [`# ${page.h1}`, "", `> ${page.description}`, ""];
  for (const s of page.sections) {
    if (s.h2) out.push(`## ${s.h2}`, "");
    out.push(blocksMd(s.blocks), "");
  }
  out.push("---", "", `Canonical: ${abs(page.path)}  `, `Contact: ${PERSON.email}`, "");
  return out.join("\n");
}

// ---------- JSON-LD ----------

const ID = {
  person: `${SITE_URL}/#person`,
  org: `${SITE_URL}/#organization`,
  site: `${SITE_URL}/#website`,
};

function baseGraph() {
  const sameAs = SOCIAL.map((s) => s.url);
  return [
    {
      "@type": "Person",
      "@id": ID.person,
      name: PERSON.name,
      alternateName: PERSON.alternateName,
      jobTitle: PERSON.jobTitle,
      description: PERSON.bio,
      url: `${SITE_URL}/`,
      image: PERSON.image,
      email: `mailto:${PERSON.email}`,
      knowsAbout: PERSON.knowsAbout,
      worksFor: { "@id": ID.org },
      sameAs,
    },
    {
      "@type": "Organization",
      "@id": ID.org,
      name: BRAND,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon/web-app-manifest-512x512.png`,
      image: `${SITE_URL}/Meta.png`,
      description: `${BRAND} is the portfolio and software work of ${PERSON.name}, a system programmer building applications that simplify complex operations.`,
      email: PERSON.email,
      founder: { "@id": ID.person },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: PERSON.email,
        url: `${SITE_URL}/contact`,
        availableLanguage: ["English"],
      },
      sameAs,
    },
    {
      "@type": "WebSite",
      "@id": ID.site,
      name: BRAND,
      url: `${SITE_URL}/`,
      inLanguage: "en",
      publisher: { "@id": ID.org },
      author: { "@id": ID.person },
    },
  ];
}

function projectNode(p) {
  const isCode = Boolean(p.github);
  return {
    "@type": isCode ? "SoftwareSourceCode" : "CreativeWork",
    "@id": `${SITE_URL}/project/${p.id}#project`,
    name: p.title,
    description: p.description,
    url: `${SITE_URL}/project/${p.id}`,
    ...(p.image && { image: p.image }),
    ...(p.link && { sameAs: p.link }),
    ...(isCode && { codeRepository: p.github, programmingLanguage: p.techStack }),
    ...(!isCode && p.techStack.length && { keywords: p.techStack.join(", ") }),
    author: { "@id": ID.person },
  };
}

function pageJsonLd(page, projects) {
  const url = abs(page.path);
  const graph = baseGraph();
  const webPage = {
    "@type": page.type,
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: "en",
    isPartOf: { "@id": ID.site },
  };
  if (page.type === "ProfilePage" || page.type === "AboutPage") webPage.mainEntity = { "@id": ID.person };
  if (page.type === "ContactPage") webPage.mainEntity = { "@id": ID.org };

  if (page.path === "/" || page.path === "/portfolio") {
    graph.push({
      "@type": "ItemList",
      "@id": `${SITE_URL}/portfolio#projects`,
      name: `Projects by ${PERSON.name}`,
      itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: projectNode(p) })),
    });
    if (page.type === "CollectionPage") webPage.mainEntity = { "@id": `${SITE_URL}/portfolio#projects` };
  }
  if (page.project) {
    graph.push(projectNode(page.project));
    webPage.mainEntity = { "@id": `${SITE_URL}/project/${page.project.id}#project` };
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_URL}/portfolio` },
        { "@type": "ListItem", position: 3, name: page.project.title, item: url },
      ],
    });
  }
  graph.push(webPage);
  // Escape "<" so no value can close the script element.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

// ---------- head ----------

function replaceOrFail(html, re, replacement, what) {
  if (!re.test(html)) throw new Error(`[agent-ready] index.html is missing ${what}`);
  return html.replace(re, replacement);
}

function pageHtml(template, page, projects) {
  const url = abs(page.path);
  const md = `/${page.file}.md`;
  let html = template;
  html = replaceOrFail(html, /<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`, "<title>");
  html = replaceOrFail(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(page.description)}" />`, "meta description");
  html = replaceOrFail(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`, "canonical link");
  html = replaceOrFail(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`, "og:url");
  html = replaceOrFail(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(page.title)}" />`, "og:title");
  html = replaceOrFail(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(page.description)}" />`, "og:description");
  html = replaceOrFail(
    html,
    /<!-- agent-ready:head -->/,
    `<link rel="alternate" type="text/markdown" href="${md}" />\n    <script type="application/ld+json">${pageJsonLd(page, projects)}</script>`,
    "<!-- agent-ready:head --> marker",
  );
  html = replaceOrFail(html, /<div id="root"><\/div>/, `<div id="root">${bodyHtml(page)}</div>`, '<div id="root"></div>');
  return html;
}

// ---------- site files ----------

function llmsTxt(pages, projects) {
  const page = (p, label, note) => `- [${label}](${SITE_URL}/${p}.md): ${note}`;
  return [
    `# ${PERSON.name} – ${PERSON.jobTitle} (${BRAND})`,
    "",
    `> Portfolio of ${PERSON.name}, a student and system programmer who builds applications that simplify complex operations (operating systems, networking, back-end, web). Contact: ${PERSON.email}.`,
    "",
    "Every page is also available as Markdown: add `.md` to its path (the home page is `/index.md`) or send `Accept: text/markdown`. A read-only MCP server is available at " +
      `${SITE_URL}/mcp (see ${SITE_URL}/.well-known/mcp/server-card.json).`,
    "",
    "## Pages",
    "",
    page("index", "Home", "overview, about, projects, tech stack and contact"),
    page("about", "About", `who ${PERSON.name} is, experience and skills`),
    page("portfolio", "Projects", "all projects and the tech stack"),
    page("contact", "Contact", `email ${PERSON.email}, contact form and social profiles`),
    "",
    "## Projects",
    "",
    ...projects.map((p) => `- [${p.title}](${SITE_URL}/project/${p.id}.md): ${p.description}`),
    "",
    "## Profiles",
    "",
    ...SOCIAL.map((s) => `- [${s.name}](${s.url})`),
    "",
    "## Optional",
    "",
    page("privacy", "Privacy policy", "what data the site processes"),
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    "",
  ].join("\n");
}

function sitemapXml(pages) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map((p) => {
      const priority = p.path === "/" ? "1.0" : p.project ? "0.7" : p.path === "/privacy" ? "0.3" : "0.8";
      return `  <url>\n    <loc>${abs(p.path)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function siteData({ projects, tech }) {
  return {
    generated: new Date().toISOString(),
    site: { name: BRAND, url: SITE_URL },
    person: {
      name: PERSON.name,
      jobTitle: PERSON.jobTitle,
      bio: PERSON.bio,
      tagline: PERSON.tagline,
      email: PERSON.email,
      yearsOfExperience: yearsOfExperience(),
      cv: PERSON.cv,
      knowsAbout: PERSON.knowsAbout,
    },
    social: SOCIAL,
    contact: { email: PERSON.email, page: `${SITE_URL}/contact` },
    techStack: tech,
    projects: projects.map((p) => ({ ...p, url: `${SITE_URL}/project/${p.id}` })),
  };
}

function serverCard() {
  const endpoint = `${SITE_URL}/mcp`;
  const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
  const description = `Read-only access to the portfolio of ${PERSON.name}: profile, contact details, projects and tech stack.`;
  // Covers both the original SEP-1649 shape (serverInfo/transport) and the
  // server.json-style shape it moved towards (name/version/remotes).
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    name: "com.viserix/portfolio",
    title: `${BRAND} portfolio`,
    description,
    protocolVersion: versions[1],
    supportedProtocolVersions: versions,
    serverInfo: { name: "viserix-portfolio", title: `${BRAND} portfolio`, version: MCP_VERSION },
    websiteUrl: `${SITE_URL}/`,
    documentationUrl: `${SITE_URL}/llms.txt`,
    iconUrl: `${SITE_URL}/favicon/web-app-manifest-192x192.png`,
    endpoint,
    transport: { type: "streamable-http", endpoint },
    remotes: [{ type: "streamable-http", url: endpoint }],
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false, schemes: [] },
    tools: [
      { name: "get_profile", description: "Who Myron Ilchenko is: bio, experience, skills, CV link and social profiles." },
      { name: "list_projects", description: "All portfolio projects with title, description, tech stack and links." },
      { name: "get_project", description: "Full details of one project by id." },
      { name: "get_contact", description: "How to contact Myron Ilchenko." },
    ],
  };
}

// ---------- plugin ----------

async function write(outDir, file, content) {
  const target = path.join(outDir, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content);
}

export async function generate(outDir) {
  const data = await loadData();
  const pages = buildPages(data);
  const template = await fs.readFile(path.join(outDir, "index.html"), "utf8");

  for (const page of pages) {
    await write(outDir, `${page.file}.html`, pageHtml(template, page, data.projects));
    await write(outDir, `${page.file}.md`, pageMd(page));
  }
  await write(outDir, "llms.txt", llmsTxt(pages, data.projects));
  await write(outDir, "sitemap.xml", sitemapXml(pages));
  await write(outDir, "site-data.json", JSON.stringify(siteData(data), null, 2));
  await write(outDir, ".well-known/mcp/server-card.json", JSON.stringify(serverCard(), null, 2));
  console.log(`[agent-ready] wrote ${pages.length} pages (+ Markdown), llms.txt, sitemap.xml, site-data.json, server card`);
}

export default function agentReady() {
  let outDir;
  return {
    name: "agent-ready",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await generate(outDir);
    },
  };
}
