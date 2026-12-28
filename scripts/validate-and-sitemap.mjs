#!/usr/bin/env node
/**
 * Validador de rutas internas, auditoría SEO/WCAG 2.1 AA básica y generador local de sitemap.xml
 * a partir de las rutas reales compiladas en dist/.
 *
 * Uso:
 *   node scripts/validate-and-sitemap.mjs                  (valida + genera sitemap)
 *   node scripts/validate-and-sitemap.mjs --validate-only  (solo valida)
 *   node scripts/validate-and-sitemap.mjs --sitemap-only   (solo genera sitemap)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_JSON_PATH = path.join(ROOT_DIR, 'src', 'data', 'site.json');

const args = new Set(process.argv.slice(2));
const validateOnly = args.has('--validate-only');
const sitemapOnly = args.has('--sitemap-only');

const SPAM_PATTERNS = [
  /\/shop\//i,
  /menu\.aspx/i,
  /\.aspx$/i,
  /\.php$/i,
  /wp-admin/i,
  /wp-login/i,
  /wp-content/i,
  /casino|viagra|cialis|porn/i,
];

const GENERIC_LINK_TEXTS = new Set([
  'haz clic aqui',
  'haz clic aquí',
  'haga clic aqui',
  'haga clic aquí',
  'clic aqui',
  'clic aquí',
  'click aqui',
  'click aquí',
  'click here',
  'leer mas',
  'leer más',
  'ver mas',
  'ver más',
  'mas info',
  'más info',
  'aqui',
  'aquí',
]);

function readSiteConfig() {
  const raw = fs.readFileSync(SITE_JSON_PATH, 'utf-8');
  return JSON.parse(raw);
}

function walkHtmlFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(fullPath, files);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      files.push(fullPath);
    }
  }
  return files;
}

function filePathToRoute(filePath) {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) {
    return '/' + rel.slice(0, -'index.html'.length);
  }
  return '/' + rel;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractIds(html) {
  const ids = new Set();
  const re = /\bid=["']([^"']+)["']/gi;
  let match;
  while ((match = re.exec(html)) !== null) {
    ids.add(match[1]);
  }
  return ids;
}

function validatePages(routeToHtml, routeToIds, siteConfig) {
  const errors = [];
  const warnings = [];
  const discoveredRoutes = [...routeToHtml.keys()].sort();
  const expectedRoutes = [...siteConfig.allowedRoutes].sort();

  // 1. Check spam patterns on discovered routes
  for (const route of discoveredRoutes) {
    for (const pattern of SPAM_PATTERNS) {
      if (pattern.test(route)) {
        errors.push(`Ruta anómala o patrón de spam detectado: ${route}`);
      }
    }
  }

  // 2. Check expected routes exist and no unexpected routes crept in
  for (const expected of expectedRoutes) {
    if (!routeToHtml.has(expected)) {
      errors.push(`Falta una ruta obligatoria en dist/: ${expected}`);
    }
  }
  for (const discovered of discoveredRoutes) {
    if (!expectedRoutes.includes(discovered)) {
      warnings.push(`Ruta adicional no listada en site.json#allowedRoutes: ${discovered}`);
    }
  }

  // 3. Per-page checks: links, SEO, headings, images, generic links, breadcrumbs
  for (const [route, html] of routeToHtml.entries()) {
    // 3a. SEO metadata
    if (!/<title>[^<]+<\/title>/i.test(html)) {
      errors.push(`[${route}] Falta etiqueta <title> no vacía.`);
    }
    if (!/<meta\s+name=["']description["']\s+content=["'][^"']{20,}["']/i.test(html)) {
      errors.push(`[${route}] Falta <meta name="description"> descriptiva.`);
    }
    if (!/<link\s+rel=["']canonical["']\s+href=["']https?:\/\/[^"']+["']/i.test(html)) {
      errors.push(`[${route}] Falta <link rel="canonical"> absoluto.`);
    }
    for (const ogProp of ['og:title', 'og:description', 'og:url', 'og:type']) {
      const ogRe = new RegExp(`<meta\\s+property=["']${ogProp}["']\\s+content=["'][^"']+["']`, 'i');
      if (!ogRe.test(html)) {
        errors.push(`[${route}] Falta metadato Open Graph: ${ogProp}.`);
      }
    }
    if (!/BreadcrumbList/.test(html) || !/<nav[^>]+aria-label=["']Migas de pan["']/i.test(html)) {
      errors.push(`[${route}] Faltan migas de pan accesibles o JSON-LD BreadcrumbList.`);
    }

    // 3b. Skip link & main landmark
    if (!/href=["']#main-content["']/i.test(html) || !/<main[^>]+id=["']main-content["']/i.test(html)) {
      errors.push(`[${route}] Falta enlace de salto (#main-content) o landmark <main id="main-content">.`);
    }

    // 3c. Heading hierarchy (exactly 1 H1, zero skipped heading levels)
    const headingRe = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
    const headings = [];
    let hMatch;
    while ((hMatch = headingRe.exec(html)) !== null) {
      headings.push({ level: Number(hMatch[1]), text: stripTags(hMatch[2]) });
    }
    const h1Count = headings.filter((h) => h.level === 1).length;
    if (h1Count !== 1) {
      errors.push(`[${route}] Se esperaba exactamente 1 <h1>, pero se encontraron ${h1Count}.`);
    }
    for (let i = 1; i < headings.length; i++) {
      const prev = headings[i - 1].level;
      const curr = headings[i].level;
      if (curr > prev + 1) {
        errors.push(
          `[${route}] Salto de nivel de encabezado inválido: <h${prev}> seguido de <h${curr}> ("${headings[i].text}").`
        );
      }
    }

    // 3d. Images alt attribute check
    const imgRe = /<img\b([^>]*)>/gi;
    let imgMatch;
    while ((imgMatch = imgRe.exec(html)) !== null) {
      const attrs = imgMatch[1];
      if (!/\balt=["'][^"']*["']/i.test(attrs)) {
        errors.push(`[${route}] Etiqueta <img> sin atributo alt: <img${attrs}>`);
      } else {
        const altVal = (attrs.match(/\balt=["']([^"']*)["']/i) || [])[1] ?? '';
        const isDecorative = /aria-hidden=["']true["']/i.test(attrs);
        if (altVal.trim() === '' && !isDecorative) {
          warnings.push(`[${route}] Imagen con alt="" sin aria-hidden="true": verifica si es decorativa.`);
        }
      }
    }

    // 3e. Anchor validation (internal routes, fragments, spam links, generic text)
    const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let aMatch;
    while ((aMatch = anchorRe.exec(html)) !== null) {
      const attrs = aMatch[1];
      const innerHtml = aMatch[2];
      const hrefMatch = attrs.match(/\bhref=["']([^"']+)["']/i);
      if (!hrefMatch) continue;
      const href = hrefMatch[1].trim();

      // Check spam patterns in any link
      for (const pattern of SPAM_PATTERNS) {
        if (pattern.test(href)) {
          errors.push(`[${route}] Enlace sospechoso o de spam detectado: ${href}`);
        }
      }

      // Check descriptive link text (skip aria-label links)
      const ariaLabelMatch = attrs.match(/\baria-label=["']([^"']+)["']/i);
      const visibleText = stripTags(innerHtml).toLowerCase();
      if (!ariaLabelMatch && GENERIC_LINK_TEXTS.has(visibleText)) {
        errors.push(`[${route}] Enlace con texto genérico no accesible ("${visibleText}") hacia ${href}.`);
      }

      // Skip external protocols
      if (/^(https?:|mailto:|tel:|javascript:)/i.test(href)) continue;

      // Fragment-only link
      if (href.startsWith('#')) {
        const frag = href.slice(1);
        if (frag && !routeToIds.get(route)?.has(frag)) {
          errors.push(`[${route}] Ancla interna rota: ${href}`);
        }
        continue;
      }

      // Internal route (+ optional fragment)
      const [rawPath, rawFrag] = href.split('#');
      let normalizedTarget = rawPath;
      if (!normalizedTarget.startsWith('/')) {
        normalizedTarget = path.posix.resolve(route, normalizedTarget);
      }
      if (!normalizedTarget.endsWith('/') && !path.extname(normalizedTarget)) {
        normalizedTarget += '/';
      }

      if (!routeToHtml.has(normalizedTarget)) {
        // Also check static asset existence in dist/
        const assetPath = path.join(DIST_DIR, normalizedTarget.replace(/^\//, ''));
        if (!fs.existsSync(assetPath)) {
          errors.push(`[${route}] Enlace interno roto: href="${href}" (ruta destino no existe: ${normalizedTarget})`);
        }
      } else if (rawFrag && !routeToIds.get(normalizedTarget)?.has(rawFrag)) {
        errors.push(`[${route}] Ancla rota en destino: href="${href}" (#${rawFrag} no existe en ${normalizedTarget})`);
      }
    }
  }

  return { errors, warnings, discoveredRoutes };
}

function generateSitemapXml(routes, baseUrl) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const urlEntries = routes
    .map((route) => {
      const loc = `${cleanBase}${route === '/' ? '/' : route}`;
      let priority = '0.8';
      let changefreq = 'monthly';
      if (route === '/') {
        priority = '1.0';
        changefreq = 'weekly';
      } else if (route === '/blog/') {
        priority = '0.9';
        changefreq = 'weekly';
      } else if (route === '/contacto/') {
        priority = '0.8';
        changefreq = 'monthly';
      }
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${changefreq}</changefreq>`,
        `    <priority>${priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlEntries,
    '</urlset>',
    '',
  ].join('\n');
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('Error: No existe la carpeta dist/. Ejecuta primero "npm run build:only".');
    process.exit(1);
  }

  const siteConfig = readSiteConfig();
  const baseUrl = process.env.SITE_URL || siteConfig.canonicalUrl;
  const htmlFiles = walkHtmlFiles(DIST_DIR);

  const routeToHtml = new Map();
  const routeToIds = new Map();

  for (const filePath of htmlFiles) {
    const route = filePathToRoute(filePath);
    if (route === '/404.html' || route === '/404/') continue;
    const html = fs.readFileSync(filePath, 'utf-8');
    routeToHtml.set(route, html);
    routeToIds.set(route, extractIds(html));
  }

  const routes = [...routeToHtml.keys()].sort();

  if (!sitemapOnly) {
    const { errors, warnings } = validatePages(routeToHtml, routeToIds, siteConfig);

    console.log(`\n[BCL Validator] Rutas compiladas verificadas (${routes.length}):`);
    for (const r of routes) {
      console.log(`  - ${r}`);
    }

    if (warnings.length > 0) {
      console.warn(`\n[BCL Validator] Avisos (${warnings.length}):`);
      for (const w of warnings) console.warn(`  ! ${w}`);
    }

    if (errors.length > 0) {
      console.error(`\n[BCL Validator] Errores encontrados (${errors.length}):`);
      for (const e of errors) console.error(`  x ${e}`);
      process.exit(1);
    }

    console.log('\n[BCL Validator] OK: 0 errores en rutas internas, SEO, encabezados H1-H6, alt de imágenes y enlaces accesibles.');
  }

  if (!validateOnly) {
    const xml = generateSitemapXml(routes, baseUrl);
    const distSitemapPath = path.join(DIST_DIR, 'sitemap.xml');
    const publicSitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
    fs.writeFileSync(distSitemapPath, xml, 'utf-8');
    fs.writeFileSync(publicSitemapPath, xml, 'utf-8');
    console.log(`[BCL Sitemap] Generado sitemap.xml limpio (${routes.length} URLs) en:`);
    console.log(`  - ${distSitemapPath}`);
    console.log(`  - ${publicSitemapPath}`);
  }
}

main();
