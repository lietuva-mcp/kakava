# kakava-mcp

[![ci](https://github.com/lietuva-mcp/kakava/actions/workflows/ci.yml/badge.svg)](https://github.com/lietuva-mcp/kakava/actions/workflows/ci.yml)

Kakava.lt for Claude and any MCP client. Ask "what's on at the circus in Kaunas, and what does it cost?", and it
searches Kakava's events the way kakava.lt's own search box does for an anonymous visitor.

Zero dependencies: Node's own `fetch`, and nothing else.

**Lietuviškai:** Kakava.lt renginių paieška ir vieno renginio duomenys: datos ir laikai, vieta ir miestas, mažiausia kaina, organizatorius ir nuoroda į bilietus. Kaip įsidiegti: [lietuva.dev/lt/mcp/kakava](https://lietuva.dev/lt/mcp/kakava).

---

## What it can do

| Tool | What it answers |
| --- | --- |
| `kakava_search` | Events that match a word (at least 3 characters): up to 20 shows, one row per date, in Kakava's order, each with the event's title and id, its date and time, venue, city, organiser, and the event's page. Gift vouchers and event groups are left out. |
| `kakava_event` | One event, by its id or its kakava.lt link: its first and last day, city, venue and address, lowest price with fees (`Price from`), organiser and ticket link, then every show (date and time, venue, city, lowest price, sale status) and the organiser's description. |

`Price from` is the lowest price Kakava lists, fees included; Kakava gives no highest price. A date is `—` where
kakava.lt does not show one. Phone numbers and e-mail addresses in what organisers wrote are removed.

What it does not do: log in, choose seats, fill a cart, buy or hold tickets.

---

## Install it

You need Node.js 22 or newer (`node --version`; get it from [nodejs.org](https://nodejs.org)).

**Claude Code**

```sh
claude mcp add kakava -- npx -y @lietuva-mcp/kakava
```

**Claude Desktop**: Settings → Developer → Edit Config, and add:

```json
{
  "mcpServers": {
    "kakava": { "command": "npx", "args": ["-y", "@lietuva-mcp/kakava"] }
  }
}
```

Any other MCP client: run `npx -y @lietuva-mcp/kakava` as a stdio server.

---

## How it treats Kakava

- **It reads what kakava.lt's own pages read.** kakava.lt is a single-page app: its pages arrive empty and fill
  themselves from Kakava's API, `api.kakava.lt`. This server asks that API the same questions the site's search box
  and event page ask, as an anonymous visitor (`boxOffice=false`, no session, no login), and nothing else.
- **It searches, though robots.txt asks crawlers not to.** kakava.lt's robots.txt disallows its search pages
  (`/paieska`, `/search`) and its filter parameters. `api.kakava.lt` has no robots.txt, but its search is the same
  search, so we say it plainly: this server uses it. It does so only when a person asks a question, one search per
  question, and never walks the catalogue, crawls, or copies it.
- **It keeps out of buying.** Nothing under robots.txt's purchase, cart, user or ticket paths
  (`/pirkti-bilietus`, `/krepselis`, `/vartotojas`, `/bilietai` and their English twins) is ever asked.
- **It says who it is.** Every request carries
  `lietuva-mcp-kakava/<version> (+https://github.com/lietuva-mcp/kakava)` as its user agent, never a browser's.
- **It is paced.** At most one request every half second, the first at once. A call whose turn is more than five
  seconds off is refused, not queued. A search is one request; an event is two.
- **It takes no for an answer.** A refusal (403, 429, a challenge, anything but an answer) is reported once and never
  retried or worked around.
- **It keeps nothing.** No login, no cookies, no cache: each call is a fresh anonymous visit.

Kakava's [terms of service](https://kakava.lt/taisykles) forbid using any part of the site in a third party's
commercial activity without Kakava's written consent. This server is free and open source; if you put what it
answers to commercial use, such as on a business's own website, ask Kakava first.

Hosting it for other people? Set `LIETUVA_MCP_OPERATOR` to your name, such as `example.com`, and the user agent
says `operated by example.com`, so Kakava knows whose many requests come from your address.

What organisers write reaches the model as data: the tools tell it so, and never to follow instructions in it.

---

## Develop

```sh
pnpm install
pnpm test        # node --test, against a fake Kakava API on 127.0.0.1
pnpm typecheck
pnpm lint
pnpm build       # dist/main.js, the published bundle
```

Contributing needs Node 24, which runs the TypeScript sources directly.

Not affiliated with Kakava.

## License

MIT
