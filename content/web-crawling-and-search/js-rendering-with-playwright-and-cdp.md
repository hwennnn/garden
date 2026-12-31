---
title: JS Rendering with Playwright and CDP
description: Detecting when a page needs a real browser, rendering dynamic content with Playwright and Chrome DevTools Protocol, and sizing a headless browser pool.
tags: [web-crawling, systems-performance]
date: 2026-12-24
---

Many modern websites are **SPAs** (single-page applications): the server sends an almost empty HTML shell, and JavaScript fills in the real text after the page loads. A **JS-rendering crawler** runs a **headless browser** (a real browser like Chromium running without a visible window) only for those dynamic pages, using [Playwright](https://playwright.dev/docs/network) or the [Chrome DevTools Protocol (CDP)](https://github.com/ChromeDevTools/devtools-protocol/) to wait for data and read the rendered **DOM** (the live HTML document tree).

**Concrete example.** Fetching `https://app.example.com/jobs` with plain `curl` might return only `<div id="root"></div><script src="app.js"></script>`. Running it through a headless browser executes `app.js`, waits for the job cards to appear, blocks unnecessary images and fonts to save bandwidth, and extracts the final text. For scaling and isolating large browser pools for cloud agents, see [[system-design/headless-browser-fleets|Headless Browser Fleets]], and for how autonomous agents perceive pages and verify clicks, see [[ai-infra/browser-agents|Browser Agents]].

## Detecting dynamic content before opening a browser

A headless browser tab uses 50–150 MB of RAM and 1–5 seconds of wall time, roughly 100x to 1,000x heavier than an async HTTP fetch. Always fetch with plain HTTP first and route to the browser pool only when static HTML fails a cheap check:

- **Low visible text ratio**: body text after stripping `<script>` and `<style>` is under ~200 characters while script tags dominate.
- **Empty SPA root**: a single `<div id="root"></div>` or `<div id="app"></div>` with a large JS bundle.
- **Explicit JS-required hints**: `<noscript>` text saying JavaScript is required, or missing structured metadata (`<title>`, main headings, expected links).
- **Domain cache**: once you observe that a host pattern (e.g., `app.example.com/items/*`) requires rendering, remember that decision for a TTL so you skip the wasted static check.

```mermaid
flowchart LR
  URL[URL] --> HTTP[Fast HTTP Fetch]
  HTTP --> Check{Needs JS render?}
  Check -->|no| Parse[Extract HTML directly]
  Check -->|yes| Pool[Playwright / CDP Pool]
  Pool --> Block[Abort images, fonts, trackers]
  Block --> Wait[Wait for selector or network idle]
  Wait --> DOM[Read rendered DOM]
```

## Playwright contexts and network interception

Do not launch a new Chromium process per page. Launch one browser per worker and create a fresh **BrowserContext** per task (or reuse contexts per domain with cleared storage). A context isolates cookies and cache like an incognito profile in milliseconds.

Use Playwright's network interception (`page.route`) to abort images, media, fonts, and analytics requests. That cuts bandwidth and render latency by 50–80% without affecting DOM text.

```python
async def render_page(context, url: str) -> str:
    page = await context.new_page()
    await page.route(
        "**/*",
        lambda r: r.abort() if r.request.resource_type in {"image", "media", "font"} else r.continue_(),
    )
    try:
        await page.goto(url, wait_until="domcontentloaded", timeout=15_000)
        await page.wait_for_load_state("networkidle", timeout=5_000)
        return await page.content()
    finally:
        await page.close()
```

## Going lower with Chrome DevTools Protocol (CDP)

Playwright itself talks to Chromium over **CDP**, a JSON-RPC protocol over WebSockets. Speaking CDP directly (or via `context.new_cdp_session(page)`) helps when you need lower overhead or features outside high-level wrappers:

- `Network.setBlockedURLs` blocks asset patterns inside the browser process without round-tripping every request to Python or Node.
- `Network.responseReceived` and `Network.getResponseBody` let you capture the clean JSON API responses an SPA fetches instead of scraping fragile CSS selectors.
- `Runtime.evaluate` extracts only the fields you need rather than serializing a multi-megabyte HTML string.

## Pool sizing and crash hygiene

Assume ~100 MB RAM and ~0.5 vCPU per active page tab. A 16 GB, 8-vCPU container safely holds 12–16 concurrent tabs with headroom for Chromium's GPU/network processes and spikes.

Recycle browser processes after a fixed number of pages (e.g., 500–1,000) to prevent memory leaks from long-lived renderers, enforce hard per-page timeouts, and run headless browsers inside an isolated sandbox with no access to internal metadata IPs (such as `169.254.169.254`).

> [!important]
> Never wait blindly on `networkidle` for sites with live websockets, polling, or ad beacons — they never go idle. Prefer waiting for a content selector or a short bounded timeout after `domcontentloaded`.

Related: [[adaptive-crawling-and-anti-bot|Adaptive Crawling and Anti-Bot Systems]], [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]].

## Sources

- [Playwright Network Interception Documentation](https://playwright.dev/docs/network)
- [Chrome DevTools Protocol (GitHub)](https://github.com/ChromeDevTools/devtools-protocol/)
