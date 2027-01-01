# Garden

I’m still figuring out how to learn alongside AI agents. If my agent fixes a slow query by adding an index, I want to know why it worked. My Garden is a collection of short guides I keep up to date as my agents and I run into new questions.

## 🌱 What's Inside

- [Garden](https://garden.hwendev.com/) — Explore my notes or follow a learning path through a topic.
- [LeetCode Solutions](https://leetcode.hwendev.com/) — Browse my solutions to the problems I’ve worked through.

## Garden for agents

The [read-only MCP service](mcp/README.md) lets agents search published notes, read a passage with its citation, follow related articles and list topics. It runs separately from Quartz. Remote clients sign in through Cloudflare Access Managed OAuth. The service verifies the owner on every request and stays locked without private configuration. See the guide for sign-in after release, loopback development and deployment checks.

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
