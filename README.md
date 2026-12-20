# My Portfolio Website V2 🚀

A modern, interactive portfolio website showcasing my work as a System Programmer. Built with React, TypeScript, and enhanced with stunning animations and 3D elements.

## 🌟 Live Demo

Visit the live website: [viserix.com](https://viserix.com)

## 📋 About

This is the second version of my portfolio website, featuring a complete redesign with modern technologies and enhanced user experience. The site showcases my projects, skills, and provides an interactive way to learn about my work in system programming.

## ✨ Features

- **Modern Design**: Clean, responsive design with smooth animations
- **Interactive Elements**: 3D graphics powered by Spline and engaging micro-interactions
- **Project Showcase**: Detailed project descriptions with live demos and GitHub links
- **Contact Form**: Integrated contact system with SweetAlert2 notifications
- **Performance Optimized**: Built with Vite for fast loading and optimal performance
- **Accessible**: Designed with accessibility in mind
- **SEO Friendly**: Proper meta tags and social media optimization

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern React with hooks and functional components
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first CSS framework

### UI & Animation Libraries
- **Framer Motion** - Advanced animations and gestures
- **AOS (Animate On Scroll)** - Scroll-triggered animations
- **GSAP** - High-performance animations
- **Lottie** - Vector animations
- **React Spring** - Spring-physics animations

### UI Components
- **Material-UI (MUI)** - React component library
- **Headless UI** - Unstyled, accessible UI components
- **Lucide React** - Beautiful icon library
- **React Icons** - Popular icon packs

### 3D & Interactive
- **Spline** - 3D design and interaction
- **Typewriter Effect** - Typewriter text animations

### Development Tools
- **ESLint** - Code linting and formatting
- **PostCSS** - CSS processing
- **Autoprefixer** - CSS vendor prefixes

## 🚀 Getting Started

### Prerequisites

- Node.js >= 20.0.0
- npm or yarn package manager

### Installation

1. Clone the repository:
```bash
git clone https://github.com/myronsi/My-Website-V2.git
cd My-Website-V2
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:8080`

## 📜 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:dev` - Build in development mode
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build locally

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Background.tsx   # Animated background component
│   ├── CardProject.tsx  # Project card component
│   ├── InputField.tsx   # Form input component
│   ├── LoadingScreen.tsx # Loading screen component
│   ├── Modal.tsx        # Modal dialog component
│   ├── Navbar.tsx       # Navigation component
│   ├── ProjectDetail.tsx # Project detail view
│   ├── SectionObserver.tsx # Scroll observer
│   ├── SocialLinks.tsx  # Social media links
│   └── TechStackIcon.tsx # Technology stack icons
├── data/
│   └── projectsData.js  # Project information and data
├── Pages/               # Main application pages
│   ├── About.tsx        # About page
│   ├── Contact.tsx      # Contact page
│   ├── Home.tsx         # Homepage
│   ├── Portfolio.tsx    # Portfolio showcase
│   ├── ThankYou.tsx     # Thank you page
│   └── WelcomeScreen.tsx # Welcome/loading screen
├── App.tsx              # Main application component
├── main.tsx            # Application entry point
└── index.css           # Global styles
```

## 🎨 Key Features Breakdown

### Welcome Screen
- Interactive loading animation
- Smooth transition to main content
- 3D elements and engaging visuals

### Navigation
- Smooth scrolling to sections
- Mobile-responsive hamburger menu
- Active section highlighting

### Project Showcase
- Detailed project cards with screenshots
- Technology stack visualization
- Live demo and GitHub links
- Modal-based project details

### Contact System
- Interactive contact form
- Real-time form validation
- Success/error notifications
- Social media integration

### Performance & SEO
- Optimized images and assets
- Lazy loading for better performance
- Proper meta tags for social sharing
- Accessible design patterns

## 🌐 Deployment

The project is configured for easy deployment with Vite's build system:

1. Build the project:
```bash
npm run build
```

2. Deploy the `dist` folder to your hosting platform

## 🤝 Contributing

While this is a personal portfolio project, suggestions and feedback are welcome! Feel free to open an issue or reach out directly.

## 📄 License

This project is open and intended for personal portfolio use.

## 📞 Contact

**Myron Ilchenko** - System Programmer

- Website: [viserix.com](https://viserix.com)
- GitHub: [@myronsi](https://github.com/myronsi)
- LinkedIn: [Myron Ilchenko](https://linkedin.com/in/myron-ilchenko)

---

*Built with ❤️ using modern web technologies*
## 🤖 Agent readiness

`npm run build` also runs `scripts/agent-ready.mjs`, a Vite plugin that makes the site readable by AI agents and crawlers without JavaScript. It fetches projects from the CMS API (falling back to `scripts/site-profile.mjs`) and writes into `dist/`:

- one prerendered HTML file per route (`/`, `/about`, `/portfolio`, `/contact`, `/privacy`, `/project/<id>`) with the real content, one `<h1>`, canonical URL and JSON-LD (Person, Organization, WebSite, project list, breadcrumbs)
- a Markdown copy of every page (`/about.md`, …), also served for `Accept: text/markdown`
- `llms.txt`, `sitemap.xml` (dated at each build), `site-data.json` and `/.well-known/mcp/server-card.json`

`public/.htaccess` maps clean URLs to those files, returns real 404s, negotiates Markdown and sends `Link` headers. `public/mcp.php` is a read-only MCP server at `/mcp`. `src/webmcp.ts` registers WebMCP tools for agents in the browser.

Profile facts (email, socials, bio) live in `scripts/site-profile.mjs`; the privacy text lives in `src/data/privacy.json`.
