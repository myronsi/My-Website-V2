// WebMCP: exposes read-only tools to AI agents running in the visitor's browser
// (navigator.modelContext). Does nothing in browsers without WebMCP.
// Data comes from /site-data.json, generated at build time by scripts/agent-ready.mjs.

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
}

interface ModelContext {
  registerTool: (tool: WebMcpTool) => unknown;
}

interface SiteProject {
  id: string;
  title: string;
  description: string;
  [key: string]: unknown;
}

interface SiteData {
  person: Record<string, unknown>;
  social: { name: string; url: string }[];
  contact: Record<string, unknown>;
  techStack: string[];
  projects: SiteProject[];
}

let dataPromise: Promise<SiteData> | null = null;
function siteData(): Promise<SiteData> {
  dataPromise ??= fetch("/site-data.json").then((res) => {
    if (!res.ok) throw new Error(`site-data.json: HTTP ${res.status}`);
    return res.json() as Promise<SiteData>;
  });
  dataPromise.catch(() => (dataPromise = null));
  return dataPromise;
}

const json = (value: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
});

const noInput = { type: "object", properties: {}, additionalProperties: false };

const SECTIONS: Record<string, string> = {
  home: "/",
  about: "/about",
  projects: "/portfolio",
  contact: "/contact",
  privacy: "/privacy",
};

export function registerWebMcpTools(navigate: (path: string) => void): void {
  const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  if (!modelContext?.registerTool) return;

  const tools: WebMcpTool[] = [
    {
      name: "get_profile",
      description: "Who Myron Ilchenko is: bio, years of experience, skills, tech stack, CV link and social profiles.",
      inputSchema: noInput,
      annotations: { readOnlyHint: true },
      execute: async () => {
        const d = await siteData();
        return json({ ...d.person, techStack: d.techStack, social: d.social });
      },
    },
    {
      name: "list_projects",
      description: "List Myron Ilchenko's portfolio projects with id, title, description, tech stack and links.",
      inputSchema: noInput,
      annotations: { readOnlyHint: true },
      execute: async () => json((await siteData()).projects),
    },
    {
      name: "get_contact",
      description: "How to contact Myron Ilchenko: email address, contact page and social profiles.",
      inputSchema: noInput,
      annotations: { readOnlyHint: true },
      execute: async () => {
        const d = await siteData();
        return json({ ...d.contact, social: d.social });
      },
    },
    {
      name: "open_page",
      description:
        "Show a page of this site to the user: home, about, projects, contact or privacy; or a project's detail page by project id (see list_projects).",
      inputSchema: {
        type: "object",
        properties: {
          page: { type: "string", enum: Object.keys(SECTIONS), description: "Page to open" },
          projectId: { type: "string", description: "Open this project's detail page instead" },
        },
        additionalProperties: false,
      },
      execute: async (input) => {
        let path: string | undefined;
        if (typeof input.projectId === "string" && input.projectId) {
          const project = (await siteData()).projects.find(
            (p) => p.id.toLowerCase() === String(input.projectId).toLowerCase(),
          );
          if (!project) return { content: [{ type: "text", text: `Unknown project id "${input.projectId}".` }], isError: true };
          path = `/project/${project.id}`;
        } else {
          path = SECTIONS[String(input.page ?? "")];
        }
        if (!path) return { content: [{ type: "text", text: "Give a page or a projectId." }], isError: true };
        navigate(path);
        return { content: [{ type: "text", text: `Opened ${path}` }] };
      },
    },
  ];

  for (const tool of tools) {
    try {
      modelContext.registerTool(tool);
    } catch (err) {
      console.warn(`WebMCP: could not register ${tool.name}`, err);
    }
  }
}
