import tailwindcss from '@tailwindcss/vite';
import Aura from '@primeuix/themes/aura';
import { env } from './app/utils/env';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // test/nuxt is added to the app tsconfig by @nuxt/test-utils; test/unit is
  // not, so without this the editor and `nuxt typecheck` can't resolve `~/`.
  typescript: {
    tsConfig: {
      include: ['../test/unit/**/*'],
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  css: [
    '~/assets/css/main.css',
    '~/assets/css/custom-themes.css',
  ],
  modules: [
    '@nuxt/test-utils/module',
    '@nuxt/icon',
    '@primevue/nuxt-module',
    '@nuxtjs/color-mode',
    '@pinia/nuxt',
    '@nuxtjs/seo',
    'nuxt-clarity-analytics',
    '@vite-pwa/nuxt',
    'nuxt-gtag',
  ],

  gtag: {
    enabled: process.env.NODE_ENV === 'production',
  },

  pwa: {
    manifest: {
      name: 'Bibleasy',
      short_name: 'Bibleasy',
      description:
        'Leia a Bíblia online e de graça, no seu ritmo. Compare versões, ajuste a letra e continue de onde parou, no celular ou no computador.',
      lang: 'pt-BR',
      start_url: '/',
      display: 'standalone',
      background_color: '#e2cec0',
      theme_color: '#e2cec0',
      icons: [
        {
          src: '/logo.png',
          sizes: '215x215',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: '/favicon.ico',
          sizes: '150x158',
          type: 'image/x-icon',
        },
      ],
      screenshots: [
        {
          src: '/screenshots/desktop-v3.png',
          sizes: '1280x720',
          type: 'image/png',
          form_factor: 'wide',
          label: 'Bibleasy no desktop',
        },
        {
          src: '/screenshots/mobile-v3.png',
          sizes: '360x740',
          type: 'image/png',
          form_factor: 'narrow',
          label: 'Bibleasy no mobile',
        },
      ],
    },
  },

  runtimeConfig: {
    apiBaseUrl: env.NUXT_API_BASE_URL || env.NUXT_PUBLIC_API_BASE_URL,
    apiKey: env.NUXT_API_KEY,

    public: {
      apiBaseUrl: env.NUXT_PUBLIC_API_BASE_URL,
      defaultVersionAbbreviation: env.NUXT_PUBLIC_DEFAULT_VERSION_ABBREVIATION,
    },
  },

  icon: {
    componentName: 'NuxtIcon',
    serverBundle: 'remote',
    customCollections: [
      { prefix: 'bibleasy', dir: './app/assets/icons' },
    ],
  },

  primevue: {
    options: {
      theme: {
        preset: Aura
      }
    }
  },

  colorMode: {
    preference: 'system',
    fallback: 'light',
    storage: 'cookie',
    dataValue: 'theme'
  },

  // SEO Configuration
  site: {
    url: 'https://bibleasy.com',
    name: 'Bibleasy',
    description: 'Leia a Bíblia online e de graça, no seu ritmo. Compare versões, ajuste a letra e continue de onde parou, no celular ou no computador.',
    defaultLocale: 'pt-BR',
  },

  seo: {
    meta: {
      author: 'Bibleasy',
      applicationName: 'Bibleasy',
    },
  },

  ogImage: {
    enabled: true,
    defaults: {
      url: 'https://bibleasy.com/logo.png',
      alt: 'Bibleasy - Bíblia Online Gratuita para Ler Todos os Dias',
    },
  },

  sitemap: {
    excludeAppSources: ['nuxt:pages'],
    sources: ['/api/__sitemap__/urls'],
  },

  robots: {
    disallow: [],
    sitemap: '/sitemap.xml',
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'Bibleasy',
      url: 'https://bibleasy.com',
      logo: 'https://bibleasy.com/favicon.ico',
    },
  },

  app: {
    head: {
      // viewport-fit=cover: anything pinned to a screen edge must pad itself with env(safe-area-inset-*).
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      htmlAttrs: {
        lang: 'pt-BR',
      },
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'preconnect', href: 'https://cdn.youversion.com' },
      ],
      meta: [
        { property: 'og:image', content: 'https://bibleasy.com/logo.png' },
        { property: 'og:image:width', content: '215' },
        { property: 'og:image:height', content: '215' },
        { property: 'og:image:alt', content: 'Bibleasy - Bíblia Online Gratuita para Ler Todos os Dias' },
        { name: 'twitter:image', content: 'https://bibleasy.com/logo.png' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:site', content: '@Bibleasy' },
      ],
    },
  },
})