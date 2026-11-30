import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: 'Hutter Prize — Neuro-Symbolic Compression',
  tagline:
    'A modular, byte-exact system design to losslessly compress enwik9 (1 GB of Wikipedia) below 100 MB.',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  url: 'https://403access.github.io',
  baseUrl: '/hutter-prize/',

  organizationName: '403access',
  projectName: 'hutter-prize',

  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          path: '../../docs',
          routeBasePath: 'docs',
          // Keep the numeric prefixes (00-, 01-, ...) in doc ids and titles so the
          // task ids stay meaningful and match sidebars.ts.
          numberPrefixParser: (filename) => ({ filename }),
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Hutter Prize',
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Roadmap',
        },
        { to: '/app/', label: 'Pipeline Explorer', position: 'left' },
        { to: '/marketing/', label: 'Marketing', position: 'left' },
        {
          href: 'https://github.com/403access/hutter-prize',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            { label: 'Roadmap', to: '/docs/roadmap' },
            { label: 'Topics', to: '/docs/topics/00-foundations' },
            { label: 'Tasks', to: '/docs/tasks/00-01-repo-and-toolchain' },
          ],
        },
        {
          title: 'Explore',
          items: [
            { label: 'Pipeline Explorer', to: '/app/' },
            { label: 'Marketing site', to: '/marketing/' },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/403access/hutter-prize',
            },
            {
              label: 'Hutter Prize',
              href: 'https://prize.hutter1.net/',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Hutter Prize neuro-symbolic compression pipeline. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
