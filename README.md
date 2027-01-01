# Garden

I’m still figuring out how to learn alongside AI agents. If my agent fixes a slow query by adding an index, I want to know why it worked. My Garden is a collection of short guides I keep up to date as my agents and I run into new questions.

## 🌱 What's Inside

- [Garden](https://garden.hwendev.com/) — Explore my notes or follow a learning path through a topic.
- [LeetCode Solutions](https://leetcode.hwendev.com/) — Browse my solutions to the problems I’ve worked through.

## Garden for agents

After release, connect an OAuth-capable Streamable HTTP client to `https://garden.hwendev.com/mcp` and sign in as the owner. For example, with a current [Claude Code](https://code.claude.com/docs/en/mcp) client, run these commands from the project where you want to use Garden.

```sh
claude mcp add --transport http garden https://garden.hwendev.com/mcp
claude mcp login garden
```

Follow the browser prompt on the same machine. No Garden checkout or token copying is needed. Try “Use Garden to explain how to retry an order safely. Read the supporting passage and cite its title and URL.”

The [read-only MCP service](mcp/README.md) sends usage instructions and four tool descriptions when a client connects. It reads published notes independently of the static site. See the guide for client requirements, Codex setup, loopback development and release checks.

<details>
<summary>Running and updating the Garden</summary>

Use Node.js 22 (see [.node-version](.node-version)) and npm 10.9.2 or later. From a clean checkout, run the same checks as [CI](.github/workflows/site.yml).

```sh
npm ci --ignore-scripts --no-audit
npm run typecheck
npm test
npm run build
node verify.mjs
```

The build fetches fonts for social cards and writes the site to `public/`. [compat/](compat/) keeps older bookmarks working outside the search index and feeds.

Only put reviewed public Markdown in [content/](content/). Never stage drafts or private material, even temporarily.

1. Review the changes and update only the corresponding SHA-256 entries in [release.json](release.json). It pins every tracked file except itself.
2. Stage the reviewed files and manifest by name. Run `git diff --cached`, then `node publish.mjs --check`. The working files must match the index.
3. Repeat the checks above on a clean copy of the staged tree. Compare the rendered output and have a second reviewer check the staged changes, manifest digest and Git tree ID before release.

</details>

## License

Quartz is licensed under the [MIT License](LICENSE.txt). Notes, illustrations and linked materials retain their respective rights and credits.

---

_Built with [Quartz](https://quartz.jzhao.xyz/), a fast, batteries-included static-site generator_ 🪴
