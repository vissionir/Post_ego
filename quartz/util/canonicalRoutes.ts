import atoms from "./atom-routes.json"
import { FilePath, FullSlug, slugifyFilePath, simplifySlug } from "./path"
import { languages, siteLanguages, type SiteLanguage } from "./siteLanguages"

export { languages } from "./siteLanguages"
const routes = new Map<string, FullSlug>()
const originals = new Map<FullSlug, Set<string>>()

export function asciiSlug(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  if (!slug) throw new Error(`Cannot create ASCII route: ${value}`)
  return slug
}

function register(source: string, target: FullSlug) {
  const key = source
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.html$/, "")
    .replace(/\/index$/, "")
  const existing = routes.get(key)
  if (existing && existing !== target) throw new Error(`Route collision: ${source}`)
  routes.set(key, target)
  const aliases = originals.get(target) ?? new Set<string>()
  aliases.add(source)
  originals.set(target, aliases)
}

const pages: { [Language in SiteLanguage]: string }[] = [
  { ru: "index", en: "index", th: "index", zh: "index" },
  { ru: "Атомы/index", en: "Атомы/index", th: "Atoms/index", zh: "Atoms/index" },
  { ru: "Граф", en: "Graph", th: "Graph", zh: "Graph" },
  { ru: "Нейронавигатор", en: "Нейронавигатор", th: "Нейронавигатор", zh: "Нейронавигатор" },
  {
    ru: "Как-устроено-исследование",
    en: "How-the-research-is-structured",
    th: "How-the-research-is-structured",
    zh: "How-the-research-is-structured",
  },
  {
    ru: "Область-исследования",
    en: "Scope-of-the-research",
    th: "Scope-of-the-research",
    zh: "Scope-of-the-research",
  },
  { ru: "Миссия-проекта", en: "Project-Mission", th: "Project-Mission", zh: "Project-Mission" },
  { ru: "Манифест", en: "Manifesto", th: "Manifesto", zh: "Manifesto" },
]
const pageRoutes = [
  "index",
  "atoms/index",
  "graph",
  "neuronavigator",
  "how-the-research-is-structured",
  "scope-of-the-research",
  "project-mission",
  "manifesto",
]
pages.forEach((page, i) =>
  languages.forEach((lang) => {
    const target = `${lang}/${pageRoutes[i]}` as FullSlug
    register((lang === "ru" ? "" : `${lang}/`) + page[lang], target)
    for (const name of new Set(Object.values(page)))
      register((lang === "ru" ? "" : `${lang}/`) + name, target)
    register(target, target)
  }),
)

for (const [ru, en] of Object.entries(atoms)) {
  for (const lang of languages) {
    const target = `${lang}/atoms/${asciiSlug(en)}` as FullSlug
    const prefix = siteLanguages[lang].atomPrefix
    // Mixed-language paths were previously crawled by Google; retain them too.
    for (const name of new Set([ru, en])) {
      const source = slugifyFilePath(`${prefix}${name}.md` as FilePath)
      register(source, target)
      register(source.replace("Атомы/", "атомы/"), target)
      register(source.replace(/ё/g, "е").replace(/Ё/g, "Е"), target)
    }
    register(target, target)
  }
}

// Historical names and merged atoms retained as redirects.
for (const [oldName, current] of [
  ["Разворачивание-миссии", "unfolding-of-the-mission"],
  ["Любовь-к-людям", "metta"],
  ["Love-for-People", "metta"],
  ["Trust-in-Oneself", "self-trust"],
  ["Безопасность-среды", "safety-of-the-environment"],
  ["Итеративное-разотождествление", "iterative-deidentification"],
  ["Собственничество", "possession"],
  ["Possessiveness", "possession"],
  ["Нецепляние", "liberation"],
  ["Non-clinging", "liberation"],
  ["Прекращение-цепляний", "letting-go-of-the-mission"],
  ["Cessation-of-Clinging", "letting-go-of-the-mission"],
  ["Дереификация-поиска", "absence-of-the-seeker"],
  ["Dereification-of-Seeking", "absence-of-the-seeker"],
  ["Прекращение-удержания", "non-holding"],
  ["Cessation-of-Holding", "non-holding"],
  ["Иллюзия-изгнания", "fear-of-exile"],
  ["Illusion-of-Exile", "fear-of-exile"],
  ["Радикальное-принятие", "self-acceptance"],
  ["Radical-Acceptance", "self-acceptance"],
  ["Таковость", "direct-seeing"],
  ["Suchness", "direct-seeing"],
  ["Джхана", "four-jhanas"],
  ["Jhana", "four-jhanas"],
  ["Экспозиция-переживания", "experiential-exposure"],
  ["экспозиция-переживания", "experiential-exposure"],
  ["Самоспасение", "self-salvation"],
  ["Коллективное-самоспасение", "collective-self-salvation"],
]) {
  for (const lang of languages) {
    const prefix = siteLanguages[lang].atomPrefix
    register(`${prefix}${oldName}`, `${lang}/atoms/${current}` as FullSlug)
  }
}

for (const lang of languages) {
  register(`${lang}/atoms/love-for-people`, `${lang}/atoms/metta` as FullSlug)
  register(`${lang}/atoms/dereification-of-seeking`, `${lang}/atoms/absence-of-the-seeker` as FullSlug)
  register(`${lang}/atoms/jhana`, `${lang}/atoms/four-jhanas` as FullSlug)
  register(`${lang}/atoms/suchness`, `${lang}/atoms/direct-seeing` as FullSlug)
  register(`${lang}/atoms/radical-acceptance`, `${lang}/atoms/self-acceptance` as FullSlug)
  register(`${lang}/atoms/illusion-of-exile`, `${lang}/atoms/fear-of-exile` as FullSlug)
  register(`${lang}/atoms/possessiveness`, `${lang}/atoms/possession` as FullSlug)
  register(`${lang}/atoms/non-clinging`, `${lang}/atoms/liberation` as FullSlug)
  register(`${lang}/atoms/cessation-of-holding`, `${lang}/atoms/non-holding` as FullSlug)
  register(
    `${lang}/atoms/cessation-of-clinging`,
    `${lang}/atoms/letting-go-of-the-mission` as FullSlug,
  )
}

export function canonicalRoute(source: string): FullSlug | undefined {
  let key: string
  try {
    key = decodeURI(source)
  } catch {
    return undefined
  }
  key = key
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.(?:html|md)$/, "")
    .replace(/\/index$/, "")
  if (!key) key = "index"
  return routes.get(key) ?? routes.get(key.toLowerCase())
}

export function routeAliases(target: FullSlug): string[] {
  return [...(originals.get(target) ?? [])].filter((value) => value !== target)
}

export function publicPath(source: string): string {
  const target = canonicalRoute(source)
  return target ? `/${simplifySlug(target)}` : `/${source.replace(/^\//, "")}`
}
