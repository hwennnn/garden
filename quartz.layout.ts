import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// One instance of each component. Content pages and list pages share them.
// A second Explorer() would bake a different overflow-list id into its script,
// so both copies would be emitted and both would append the file tree.
const explorer = Component.Explorer({
  // Paths folder first, then the default order: folders before files, alphabetical.
  sortFn: (a, b) => {
    const ap = a.slugSegment === "paths" ? 0 : 1
    const bp = b.slugSegment === "paths" ? 0 : 1
    if (ap !== bp) return ap - bp
    if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
    return a.displayName.localeCompare(b.displayName, undefined, { numeric: true, sensitivity: "base" })
  },
})
const graph = Component.Graph()
const search = Component.Search()
const darkmode = Component.Darkmode()
const readerMode = Component.ReaderMode()
const toc = Component.DesktopOnly(Component.TableOfContents())
const backlinks = Component.Backlinks()
const breadcrumbs = Component.Breadcrumbs()
const articleTitle = Component.ArticleTitle()
const contentMeta = Component.ContentMeta()
const tagList = Component.TagList()
const pageTitle = Component.PageTitle()
const spacer = Component.MobileOnly(Component.Spacer())
const toolbar = Component.Flex({
  components: [
    { Component: search, grow: true },
    { Component: darkmode },
    { Component: readerMode },
  ],
})

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [],
  footer: Component.Footer({
    links: {
      Archive: "/archive/",
      GitHub: "https://github.com/hwennnn",
      LinkedIn: "https://www.linkedin.com/in/houmanwai",
    },
  }),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: breadcrumbs,
      condition: (page) => page.fileData.slug !== "index",
    }),
    articleTitle,
    contentMeta,
    tagList,
  ],
  left: [pageTitle, spacer, toolbar, explorer],
  right: [graph, toc, backlinks],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [breadcrumbs, articleTitle, contentMeta, tagList],
  left: [pageTitle, spacer, toolbar, explorer],
  right: [graph, toc, backlinks],
}
