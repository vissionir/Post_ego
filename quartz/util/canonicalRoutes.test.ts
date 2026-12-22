import test from "node:test"
import assert from "node:assert/strict"
import { asciiSlug, canonicalRoute, languages, publicPath, routeAliases } from "./canonicalRoutes"
import { FilePath, FullSlug, slugifyFilePath, transformLink } from "./path"
import atoms from "./atom-routes.json"
import { siteLanguages } from "./siteLanguages"

test("renamed meanings keep their published routes apart from the new atoms", () => {
  const pairs = [
    ["Правильное-Я", "ideal-self", "Идеальное-Я", "desired-ideal-self"],
    ["Имманентность-ресурсов", "noncontingency", "Неконтингентность", "noncontingent-self-regard"],
    ["Самозабота", "self-care", "Забота-о-себе", "care-for-oneself"],
    ["Трансляция-миссии", "existential-transmission", "Экзистенциальная-трансляция", "existential-expression"],
    ["Благоприятность-среды", "safety-of-the-environment", "Безопасная-среда", "safe-environment"],
    ["Отпускание-текущей-миссии", "letting-go-of-the-mission", "Отпускание-миссии", "letting-go-of-mission"],
  ]
  for (const lang of languages) {
    const prefix = siteLanguages[lang].atomPrefix
    for (const [oldMeaning, oldRoute, newMeaning, newRoute] of pairs) {
      assert.equal(canonicalRoute(prefix + oldMeaning), `${lang}/atoms/${oldRoute}`)
      assert.equal(canonicalRoute(prefix + newMeaning), `${lang}/atoms/${newRoute}`)
    }
    assert.equal(canonicalRoute(prefix + "Безопасность-среды"), `${lang}/atoms/safety-of-the-environment`)
  }
})

test("nondualism and nonduality retain distinct identities after the name split", () => {
  for (const language of languages) {
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${prefix}Нондуализм`), `${language}/atoms/nonduality`)
    assert.equal(canonicalRoute(`${prefix}Nonduality`), `${language}/atoms/nonduality`)
    assert.equal(canonicalRoute(`${prefix}Недвойственность`), `${language}/atoms/nondual-experience`)
    assert.equal(canonicalRoute(`${prefix}Nondual-Experience`), `${language}/atoms/nondual-experience`)
  }
})

test("the old separateness illusion and the new subject-object illusion never share a route", () => {
  for (const language of languages) {
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${prefix}Иллюзия-разделённости`), `${language}/atoms/illusion-of-duality`)
    assert.equal(canonicalRoute(`${prefix}Illusion-of-Duality`), `${language}/atoms/illusion-of-duality`)
    assert.equal(canonicalRoute(`${prefix}Иллюзия-двойственности`), `${language}/atoms/illusion-of-subject-object-duality`)
    assert.equal(canonicalRoute(`${prefix}Illusion-of-Subject-Object-Duality`), `${language}/atoms/illusion-of-subject-object-duality`)
  }
})

test("absence of the seeker replaces the old seeking dereification page", () => {
  for (const language of languages) {
    const target = `${language}/atoms/absence-of-the-seeker`
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${prefix}Отсутствие-ищущего`), target)
    assert.equal(canonicalRoute(`${prefix}Дереификация-поиска`), target)
    assert.equal(canonicalRoute(`${language}/atoms/dereification-of-seeking`), target)
  }
})

test("all languages use the same ASCII atom path", () => {
  assert.equal(
    canonicalRoute("Атомы/Непредсказуемость-мира"),
    "ru/atoms/unpredictability-of-the-world",
  )
  assert.equal(
    canonicalRoute("en/Атомы/Unpredictability-of-the-world"),
    "en/atoms/unpredictability-of-the-world",
  )
  assert.equal(
    canonicalRoute("th/Atoms/Unpredictability-of-the-world"),
    "th/atoms/unpredictability-of-the-world",
  )
})

test("Chinese English-named sources map to the same stable ASCII atom slugs", () => {
  assert.deepEqual(languages, ["ru", "en", "th", "zh"])
  const source = slugifyFilePath("zh/Atoms/Unpredictability of the world.md" as FilePath)
  assert.equal(canonicalRoute(source), "zh/atoms/unpredictability-of-the-world")
  assert.equal(publicPath("/zh/Atoms/Reality"), "/zh/atoms/reality")
  assert.equal(publicPath("/zh/Atoms/Freedom"), "/zh/atoms/freedom")
  assert.equal(publicPath("/zh/atoms/reality/"), "/zh/atoms/reality")
  assert.equal(publicPath("/th/Atoms/Reality"), "/th/atoms/reality")
})

test("self-liberation renaming preserves published and legacy source routes", () => {
  for (const language of languages) {
    const prefix = siteLanguages[language].atomPrefix
    for (const name of ["Самоспасение", "Самоосвобождение", "Self-Salvation"]) {
      assert.equal(canonicalRoute(`${prefix}${name}`), `${language}/atoms/self-salvation`)
    }
    for (const name of ["Коллективное-самоспасение", "Коллективное-самоосвобождение", "Collective-Self-Salvation"]) {
      assert.equal(canonicalRoute(`${prefix}${name}`), `${language}/atoms/collective-self-salvation`)
    }
  }
})

test("freedom is distinct from inner freedom in every language", () => {
  for (const language of languages) {
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${language}/atoms/freedom`), `${language}/atoms/freedom`)
    assert.equal(canonicalRoute(`${prefix}Freedom`), `${language}/atoms/freedom`)
    assert.equal(canonicalRoute(`${prefix}Свобода`), `${language}/atoms/freedom`)
    assert.equal(canonicalRoute(`${language}/atoms/inner-freedom`), `${language}/atoms/inner-freedom`)
    assert.equal(canonicalRoute(`${prefix}Inner-Freedom`), `${language}/atoms/inner-freedom`)
  }
})

test("all seven Chinese source pages resolve without undefined aliases", () => {
  const pages = [
    ["zh/index.md", "zh/index"],
    ["zh/Atoms/index.md", "zh/atoms/index"],
    ["zh/Graph.md", "zh/graph"],
    ["zh/Нейронавигатор.md", "zh/neuronavigator"],
    ["zh/How the research is structured.md", "zh/how-the-research-is-structured"],
    ["zh/Scope of the research.md", "zh/scope-of-the-research"],
    ["zh/Project Mission.md", "zh/project-mission"],
  ]
  for (const [source, target] of pages) {
    assert.equal(canonicalRoute(slugifyFilePath(source as FilePath)), target)
    assert(routeAliases(target as FullSlug).every((alias) => !alias.includes("undefined")))
  }
  for (const language of languages) assert.equal(canonicalRoute(`${language}/undefined`), undefined)
})

test("every registered atom's shortest link survives adding the Chinese English-name mirror", () => {
  const allSlugs = Object.entries(atoms).flatMap(([ru, en]) =>
    languages.map((language) =>
      slugifyFilePath(
        `${siteLanguages[language].atomPrefix}${language === "ru" ? ru : en}.md` as FilePath,
      ),
    ),
  )
  for (const [ru, en] of Object.entries(atoms)) {
    for (const language of languages) {
      const source = `${siteLanguages[language].atomPrefix}Other` as FullSlug
      const link = transformLink(source, language === "ru" ? ru : en, {
        strategy: "shortest",
        allSlugs,
      })
      const target = new URL(link, `https://post-ego.com/${source}`)
      assert.equal(
        canonicalRoute(target.pathname),
        `${language}/atoms/${asciiSlug(en)}`,
        `${language}: ${en} resolved to ${target.pathname}`,
      )
    }
  }
})
test("fear of exile preserves the old public and source routes in every language", () => {
  for (const language of languages) {
    const expected = `${language}/atoms/fear-of-exile`
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${language}/atoms/illusion-of-exile`), expected)
    assert.equal(canonicalRoute(`${prefix}Illusion-of-Exile`), expected)
    assert.equal(canonicalRoute(`${prefix}Иллюзия-изгнания`), expected)
    assert.equal(canonicalRoute(`${prefix}Fear-of-Exile`), expected)
    assert.equal(canonicalRoute(`${prefix}Страх-изгнания`), expected)
    assert(routeAliases(expected as FullSlug).includes(`${language}/atoms/illusion-of-exile`))
  }
})

test("merged radical acceptance routes resolve to self-acceptance in every language", () => {
  for (const language of languages) {
    const expected = `${language}/atoms/self-acceptance`
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${language}/atoms/radical-acceptance`), expected)
    assert.equal(canonicalRoute(`${prefix}Radical-Acceptance`), expected)
    assert.equal(canonicalRoute(`${prefix}Радикальное-принятие`), expected)
    assert(routeAliases(expected as FullSlug).includes(`${language}/atoms/radical-acceptance`))
  }
})

test("merged love for people routes resolve to metta in every language", () => {
  for (const language of languages) {
    const expected = `${language}/atoms/metta`
    const prefix = siteLanguages[language].atomPrefix
    assert.equal(canonicalRoute(`${language}/atoms/love-for-people`), expected)
    assert.equal(canonicalRoute(`${prefix}Love-for-People`), expected)
    assert.equal(canonicalRoute(`${prefix}Любовь-к-людям`), expected)
    assert(routeAliases(expected as FullSlug).includes(`${language}/atoms/love-for-people`))
  }
})

test("encoded, folder and mixed-language legacy URLs resolve without loops", () => {
  assert.equal(publicPath("/"), "/ru/")
  assert.equal(publicPath("/Атомы/"), "/ru/atoms/")
  assert.equal(publicPath("/ru/atoms/"), "/ru/atoms/")
  assert.equal(publicPath("/en/Атомы/Реальность"), "/en/atoms/reality")
  assert.equal(publicPath("/Атомы/Reality"), "/ru/atoms/reality")
  assert.equal(publicPath(encodeURI("/Атомы/Реальность")), "/ru/atoms/reality")
  assert.equal(publicPath("/static/icon.png"), "/static/icon.png")
})
