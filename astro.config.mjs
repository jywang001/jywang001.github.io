import { defineConfig } from 'astro/config';

const projectSlugs = ['texas-poker-agents', 'social-copilot', 'mini-lisp', 'opengame'];

export default defineConfig({
  site: 'https://wjysite.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  redirects: {
    '/about': '/',
    '/cv': '/research/',
    '/resume': '/research/',
    '/cv-json': '/research/',
    ...Object.fromEntries(projectSlugs.map((s) => [`/portfolio/${s}`, `/projects/${s}/`])),
    '/portfolio/readme-ai': '/projects/readme/',
    '/portfolio/critpt-rl': '/projects/',
    '/projects/critpt-rl': '/projects/',
    '/projects/readme-ai': '/projects/readme/',
  },
});
