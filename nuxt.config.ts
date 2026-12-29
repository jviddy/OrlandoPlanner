declare const process: { env: { CF_PAGES_BRANCH?: string } }

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-09-01',
  devtools: { enabled: true },

  runtimeConfig: {
    anonymousSyncEnabled: false,
    anonymousCapabilitySecret: '',
    anonymousCapabilityKeyVersion: 1,
    anonymousCapabilityPreviousSecrets: '',
    authEnabled: true,
    authDevExposeLinks: false,
    authSessionDays: 30,
    authMagicLinkMinutes: 15,
    authRateLimitSecret: '',
    resendApiKey: '',
    authEmailFrom: '',
    appBaseUrl: '',
    googleClientId: '',
    googleClientSecret: '',
    public:{ 
      anonymousSyncEnabled: false,
      googleEnabled: true, 
    },
  },

  modules: ['@pinia/nuxt', 'pinia-plugin-persistedstate/nuxt'],

  // The Nuxt persistedstate module defaults to cookies; the trip (up to 21 days
  // of plans) belongs in localStorage.
  piniaPluginPersistedstate: {
    storage: 'localStorage',
  },

  css: ['~/assets/css/main.css'],

  app: {
    // The custom domain has cached HTML for hashed module requests. Serve
    // production assets from Pages, keeping previews and local builds isolated.
    cdnURL: process.env.CF_PAGES_BRANCH === 'main' ? 'https://orlando-planner-git.pages.dev/' : '',
    pageTransition: { name: 'fade', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Orlando Trip Planner',
      meta: [
        { charset: 'utf-8' },
        {
          name: 'viewport',
          content:
            'width=device-width, initial-scale=1, viewport-fit=cover',
        },
        {
          name: 'description',
          content:
            'Plan an Orlando theme-park trip: see the whole holiday as a grid of days, set each day, and keep dining and fixed-time plans in one place.',
        },
        { name: 'theme-color', content: '#fdfaf3' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },

  /*
   * The checkout path contains parentheses ("iCloud Drive (Archive)"), which
   * breaks unimport's glob scan of composables/ and stores/. Nuxt's component
   * scanner escapes glob metacharacters; unimport does not. Register the few
   * we auto-use explicitly so the app builds from any path.
   */
  imports: {
    presets: [
      { from: '~/stores/trip', imports: ['useTripStore'] },
      { from: '~/composables/useDates', imports: ['useDates'] },
      { from: '~/composables/useDayCell', imports: ['useDayCell'] },
      { from: '~/composables/useViewMode', imports: ['useViewMode'] },
      {
        from: '~/utils/tripSchema',
        imports: ['createStableId', 'dateRangeImpact', 'migratePersistedTrip', 'refitDaysWithRecovery'],
      },
    ],
  },

  // Deploy target: Cloudflare Pages (Nitro output -> ./dist with _worker.js).
  nitro: {
    preset: 'cloudflare-pages',
    rollupConfig: {
      output: { inlineDynamicImports: true },
    },
    prerender: {
      crawlLinks: true,
      routes: ['/', '/new', '/templates', '/edit', '/day', '/plan', '/crowds', '/when-to-go', '/transport'],
    },
  },

  routeRules: {
    '/api/**': { prerender: false, headers: { 'cache-control': 'no-store' } },
  },

  typescript: {
    strict: true,
  },
})
