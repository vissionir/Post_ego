import fs from "node:fs"
import path from "node:path"
import assert from "node:assert/strict"
import { canonicalRoute, routeAliases, languages } from "../quartz/util/canonicalRoutes"
import { FilePath, FullSlug, slugifyFilePath, simplifySlug } from "../quartz/util/path"
import { isSiteLanguage, siteLanguages } from "../quartz/util/siteLanguages"
import { isAtomPage } from "../quartz/util/pageLayout"

const root = path.resolve("public")
const index = JSON.parse(fs.readFileSync(path.join(root, "static/contentIndex.json"), "utf8"))
const slugs = Object.keys(index)
const linkedSlugs = new Set<string>(slugs.flatMap((slug) => index[slug].links))
const previews = Object.fromEntries(
  languages.map((language) => {
    const bundle = JSON.parse(
      fs.readFileSync(path.join(root, `static/searchPreview/${language}.json`), "utf8"),
    )
    assert.deepEqual(
      Object.keys(bundle).sort(),
      slugs.filter((slug) => slug.startsWith(`${language}/`)).sort(),
      `Search preview coverage: ${language}`,
    )
    return [language, bundle as Record<string, string>]
  }),
)
const errors = new Set<string>()
const exists = (pathname: string) => {
  const p = path.join(root, decodeURIComponent(pathname))
  return [p, `${p}.html`, path.join(p, "index.html")].some(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  )
}
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8")
assert.equal([...sitemap.matchAll(/<loc>/g)].length, slugs.length)
assert.equal([...sitemap.matchAll(/hreflang=/g)].length, slugs.length * languages.length)
for (const language of languages) {
  assert.equal(
    sitemap.split(`hreflang="${siteLanguages[language].hreflang}"`).length - 1,
    slugs.length,
    `Sitemap alternates missing for ${language}`,
  )
  const home = index[`${language}/index`]
  for (const section of ["project-mission", "manifesto"]) {
    assert(
      home.links.includes(`${language}/${section}`),
      `Missing homepage section ${section}: ${language}`,
    )
  }
}
assert(!/[^\x00-\x7F]/.test(sitemap), "Sitemap must use ASCII URLs")
let redirects = 0
for (const slug of slugs) {
  const [language, ...parts] = slug.split("/")
  assert(isSiteLanguage(language), `Unknown language: ${slug}`)
  assert.match(parts.join("/"), /^[a-z0-9/-]+$/)
  const source = slugifyFilePath(index[slug].filePath as FilePath)
  assert.equal(canonicalRoute(source), slug)
  for (const lang of languages)
    assert(index[`${lang}/${parts.join("/")}`], `Missing translation: ${slug}`)
  for (const link of index[slug].links) {
    if (link.split("/")[0] !== language)
      errors.add(`Cross-language content link: ${slug} -> ${link}`)
    if (
      !slugs.includes(link) &&
      !slugs.includes(`${link}index`) &&
      !slugs.includes(`${link}/index`)
    )
      errors.add(`Unknown graph edge: ${slug} -> ${link}`)
  }
  const html = fs.readFileSync(path.join(root, `${slug}.html`), "utf8")
  const hasBacklinks = /<div\b[^>]*class="[^"]*\bbacklinks\b[^"]*"/.test(html)
  assert.equal(
    hasBacklinks,
    isAtomPage(slug) && linkedSlugs.has(slug),
    `Unexpected backlink visibility: ${slug}`,
  )
  const preview = previews[language][slug]
  assert(
    html.includes(`static/searchPreview/${language}.json?v=`),
    `Search preview language/version mismatch: ${slug}`,
  )
  if (isAtomPage(slug)) {
    const article = html.match(/<article class="popover-hint[^"]*">[\s\S]*?<\/article>/)?.[0]
    assert(article && preview.includes(article), `Search preview differs from atom markup: ${slug}`)
  }
  const searchInputs = [...html.matchAll(/<input\b[^>]*class="search-bar"[^>]*>/g)]
  assert(searchInputs.length > 0, `Missing search input: ${slug}`)
  for (const [input] of searchInputs)
    assert(
      input.includes(`lang="${siteLanguages[language].hreflang}"`),
      `Search input language mismatch: ${slug}`,
    )
  const url = new URL(`https://post-ego.com/${simplifySlug(slug as FullSlug)}`)
  assert(html.includes(`rel="canonical" href="${url.href}"`), `Canonical mismatch: ${slug}`)
  for (const lang of languages) {
    const alternate = `${lang}/${parts.join("/")}` as FullSlug
    assert(
      html.includes(
        `hreflang="${siteLanguages[lang].hreflang}" href="https://post-ego.com/${simplifySlug(alternate)}"`,
      ),
      `Missing head alternate ${lang}: ${slug}`,
    )
  }
  for (const [, raw] of `${html}${preview}`.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = new URL(raw.replace(/&amp;/g, "&"), url)
    if (target.origin === url.origin && !exists(target.pathname))
      errors.add(`Broken link: ${slug} -> ${target.pathname}`)
  }
  for (const [anchor] of `${html}${preview}`.matchAll(/<a\s[^>]*>/g)) {
    const href = anchor.match(/\shref="([^"]+)"/)?.[1]
    if (!href) continue
    const target = new URL(href.replace(/&amp;/g, "&"), url)
    if (!["http:", "https:"].includes(target.protocol) || target.origin === url.origin) continue
    const rel = anchor.match(/\srel="([^"]+)"/)?.[1].split(/\s+/) ?? []
    if (!/\starget="_blank"/.test(anchor) || !rel.includes("noopener"))
      errors.add(
        `External link must open in a new tab without an opener: ${slug} -> ${target.href}`,
      )
  }
  for (const old of new Set([source, ...routeAliases(slug as FullSlug)])) {
    if (old === slug) continue
    if (process.platform === "darwin" && old.toLowerCase() === slug.toLowerCase()) continue
    const redirect = fs.readFileSync(path.join(root, `${old}.html`), "utf8")
    assert(redirect.includes(`http-equiv="refresh"`), `Missing redirect: ${old}`)
    assert(redirect.includes(`url=/${simplifySlug(slug as FullSlug)}`), `Wrong redirect: ${old}`)
    redirects++
  }
}
assert.equal(errors.size, 0, [...errors].slice(0, 30).join("\n"))
console.log(
  `Verified ${slugs.length} canonical pages and search previews, ${redirects} legacy redirects, all graph edges, links, translations and sitemap.`,
)
