import assert from "node:assert/strict"
import { test } from "node:test"
import { render } from "preact-render-to-string"
import { formatDate } from "./Date"
import { PageList } from "./PageList"
import type { QuartzComponentProps } from "./types"

for (const [published, listDate, expected] of [
  ["2026-12-29", "2026-11-30", "2026-11-30"],
  ["2026-12-21", "2026-12-20", "2026-12-20"],
  ["2026-12-29", undefined, "2026-12-29"],
  ["2026-12-29", "invalid", "2026-12-29"],
] as const) {
  test(`atom list shows the date used for sorting: ${listDate ?? "default"}`, () => {
    const props = {
      cfg: {},
      fileData: { slug: "ru/atoms/index" },
      allFiles: [
        {
          slug: "ru/atoms/example",
          frontmatter: { title: "Пример", published, listDate },
          dates: { published: new Date(published) },
        },
      ],
    } as unknown as QuartzComponentProps
    const html = render(<PageList {...props} />)
    const time = new Date(expected)
    assert(html.includes(`data-page-date="${time.getTime()}"`))
    assert(
      html.includes(`<time datetime="${time.toISOString()}">${formatDate(time, "ru-RU")}</time>`),
    )
  })
}
