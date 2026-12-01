# vineetvora.dev

Personal site for **Vineet Vora** — software engineer, AI systems. MS in Artificial
Intelligence at NJIT.

**Live:** [vineetvora.dev](https://vineetvora.dev) · deployed on Cloudflare Workers (static assets + one Worker) from `main`.

## Concept

Recruiter-first and interactive. The top of the page answers who, what role, when and
what proof in a few seconds: name, "AI systems engineer, new grad", availability, a
photo with three proof badges and a Resume button. Below that: an at-a-glance strip, a
"don't take my word for it" row of verifiable links, Problem / What I built / Result case
studies with a scripted TRIDENT SQL console, a "Right now" section, Experience, skills tied
to the projects that use them, research and contact.

Details: a cursor-lit dot grid, a hand-built ⌘K command menu with recruiter shortcuts,
card tilt, scroll progress, a résumé dock on phones, and live GitHub activity when the
API answers. Everything respects `prefers-reduced-motion`.

## Stack

- Vanilla HTML, CSS and JavaScript. No framework, no build step for the site itself.
  The repo carries dev dependencies (vitest, wrangler) only to test and run the Ask
  endpoint's Worker — the pages ship as static assets.
- Times New Roman throughout (system font, nothing to download); code in the console is monospace.
- "Golden hour" palette: espresso `#14110E`, marigold `#FFB627`, sage `#9CCBB2`; light mode on
  warm paper with amber `#9C5D00`.

## Files

```
index.html        structure and content
styles.css        palette tokens, layout, both themes, responsive
app.js            theme, reveals, console replay, ⌘K menu, dot grid, live GitHub activity
ask.js            the previous design's Ask assistant (not wired into this page yet)
worker/           /api/ask — Workers AI endpoint, guards, prompt, citations
corpus/           facts.md (the assistant's only knowledge) and eval.md
test/             vitest suite for the Worker
scripts/          eval runner (node scripts/eval.js against a dev server)
vineet.jpeg       portrait
Vineet_Vora.pdf   CV
wrangler.jsonc    Cloudflare Workers config (assets + AI + analytics bindings)
```

## Accessibility

- Every ink and accent token meets WCAG AA against its background in both the paper and
  night editions. Floor 4.79:1.
- One `<h1>`, no heading-level skips, all tables captioned with scoped row headers,
  decorative marks are `aria-hidden`.
- Works with JavaScript disabled — scroll reveals are progressive enhancement.
- `prefers-reduced-motion` disables reveals and transitions.

## Local

```bash
npm install
npx wrangler dev --remote   # site + /api/ask (remote gives the Worker real Workers AI)
npm test                    # worker unit tests
```

## History

The previous version of this site — dark, amber, canvas particle network — is preserved on
the [`v1-original`](https://github.com/VineetV2/portfolio/tree/v1-original) branch.
