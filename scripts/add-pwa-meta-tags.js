const fs = require('fs');
const path = require('path');

const distPath = path.join(__dirname, '..', 'dist');
const indexPath = path.join(distPath, 'index.html');

const baseUrl = '/Pflanzkalender';
const siteUrl = `https://s540d.github.io${baseUrl}/`;
const description =
  'Pflanzkalender: kostenlose PWA für den Gartenkalender – Aussaat, Pflanzung und Pflege für 32 vordefinierte Pflanzen in Halbmonats-Auflösung planen, offline nutzbar, ohne Login.';

// Play-Store-Link mit utm-Parametern: macht in der Play Console messbar, wie viele
// Installationen über die Web-App kommen (sonst tauchen sie dort als "organisch" auf).
const PLAY_STORE_PACKAGE = 'io.github.s540d.pflanzkalender';
const playStoreUrl =
  `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}` +
  '&referrer=utm_source%3Dweb_app%26utm_medium%3Dreferral%26utm_campaign%3Dweb_presence';

if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');

  // Add missing PWA meta tags idempotently
  const tagsToAdd = [
    {
      tag: 'meta',
      attr: 'name="theme-color"',
      html: `<meta name="theme-color" content="#4CAF50">`,
    },
    {
      tag: 'meta',
      attr: 'name="description"',
      html: `<meta name="description" content="${description}">`,
    },
    {
      tag: 'meta',
      attr: 'name="robots"',
      html: '<meta name="robots" content="index, follow">',
    },
    {
      tag: 'link',
      attr: 'rel="canonical"',
      html: `<link rel="canonical" href="${siteUrl}">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:title"',
      html: `<meta property="og:title" content="Pflanzkalender">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:description"',
      html: `<meta property="og:description" content="${description}">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:type"',
      html: `<meta property="og:type" content="website">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:url"',
      html: `<meta property="og:url" content="${siteUrl}">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:image"',
      html: `<meta property="og:image" content="${siteUrl}icon-512.png">`,
    },
    {
      tag: 'meta',
      attr: 'name="apple-mobile-web-app-capable"',
      html: `<meta name="apple-mobile-web-app-capable" content="yes">`,
    },
    {
      tag: 'meta',
      attr: 'name="apple-mobile-web-app-status-bar-style"',
      html: `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`,
    },
    {
      tag: 'meta',
      attr: 'name="apple-mobile-web-app-title"',
      html: `<meta name="apple-mobile-web-app-title" content="Pflanzkalender">`,
    },
    {
      tag: 'link',
      attr: 'rel="apple-touch-icon"',
      html: `<link rel="apple-touch-icon" href="${baseUrl}/icon-192.png">`,
    },
    {
      tag: 'link',
      attr: 'rel="icon" type="image/png" sizes="192x192"',
      html: `<link rel="icon" type="image/png" sizes="192x192" href="${baseUrl}/icon-192.png">`,
    },
    {
      tag: 'link',
      attr: 'rel="icon" type="image/png" sizes="512x512"',
      html: `<link rel="icon" type="image/png" sizes="512x512" href="${baseUrl}/icon-512.png">`,
    },
    {
      tag: 'meta',
      attr: 'property="og:see_also"',
      html: `<meta property="og:see_also" content="${playStoreUrl}">`,
    },
  ];

  // Expo emits lang="en", but the app and all its content are German. A wrong
  // lang attribute hurts indexing for German search terms and screen readers.
  if (/<html[^>]*\slang="en"/i.test(html)) {
    html = html.replace(/(<html[^>]*\s)lang="en"/i, '$1lang="de"');
    console.log('✓ html lang="en" → lang="de"');
  } else if (!/<html[^>]*\slang=/i.test(html)) {
    html = html.replace(/<html\b/i, '<html lang="de"');
    console.log('✓ html lang="de" added');
  }

  // Content-Security-Policy (#349). Die App lädt nichts von fremden Hosts (keine
  // fetch-Aufrufe, Links zu Play Store/Ko-fi/GitHub sind reine Navigationen), daher
  // connect-src 'self'. 'unsafe-inline' bleibt für Skripte/Styles nötig, weil die
  // Build-Skripte (Service Worker, Splash Screen) Inline-Blöcke einfügen und
  // react-native-web Inline-Styles setzt. Ein Meta-CSP wirkt nur auf Inhalte NACH
  // ihm – daher direkt hinter <head> statt vor </head>.
  // Sentry-Ingest-Host (#334): nur erlaubt, wenn der Build einen DSN bekommt.
  let sentryHost = '';
  try {
    if (process.env.EXPO_PUBLIC_SENTRY_DSN) {
      sentryHost = ` https://${new URL(process.env.EXPO_PUBLIC_SENTRY_DSN).host}`;
    }
  } catch {
    console.warn("⚠ EXPO_PUBLIC_SENTRY_DSN ist keine gültige URL – connect-src bleibt 'self'");
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${sentryHost}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  if (!html.includes('http-equiv="Content-Security-Policy"')) {
    html = html.replace(
      /<head([^>]*)>/i,
      `<head$1>\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`
    );
    console.log('✓ Content-Security-Policy added');
  }

  let addedCount = 0;
  for (const tag of tagsToAdd) {
    if (!html.includes(tag.attr)) {
      html = html.replace('</head>', tag.html + '\n  </head>');
      addedCount++;
    }
  }

  fs.writeFileSync(indexPath, html, 'utf8');
  console.log(`✓ PWA meta-tags: ${addedCount} new tags added to index.html`);

  // Copy .well-known directory if exists
  const wellKnownSrc = path.join(__dirname, '..', 'public', '.well-known');
  const wellKnownDist = path.join(distPath, '.well-known');

  if (fs.existsSync(wellKnownSrc)) {
    fs.cpSync(wellKnownSrc, wellKnownDist, { recursive: true });
    console.log('✓ Copied .well-known directory to dist');
  }
} else {
  console.error('✗ dist/index.html not found');
  process.exit(1);
}
