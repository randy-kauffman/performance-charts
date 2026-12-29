# Performance charts

A page that draws the measurements kept in a GitHub repository, private or not. It has no data of its own and no server: the browser asks GitHub directly.

**https://randy-kauffman.github.io/performance-charts/**

## Use it

1. [Make a key](https://github.com/settings/personal-access-tokens/new) for only that repository, with "Contents" as "Read-only".
2. Open the page, write `owner/name` and paste the key.

The key stays in that browser. The page's security policy lets it talk only to `api.github.com`. Whoever has the key can read all the code in that repository, so revoke it if a device is lost.

## What a repository needs

- `performance/results/**/*.json`: one file per session, with `"schema": 1`.
- `performance/charts.json`, optional: names for this page.

```json
{
  "title": "My project",
  "tests": { "start-cold": "Cold start" },
  "measures": { "start_ms": ["Start", "ms", 1] },
  "show": ["start-cold"],
  "compare": "measure --base {base} --head {head}"
}
```

A measure is its name, its unit and the number to multiply by. `show` lists the tests chosen at first.

A session looks like this. Lower is always better.

```json
{
  "schema": 1,
  "started_at": "2026-01-31T12:00:00Z",
  "reason": "Load the images later",
  "issue": 12,
  "machine": { "id": "a", "virtual": false, "cpu": "", "cores": 8, "memory_gib": 16, "gpu": "", "os": "linux", "os_version": "", "arch": "x64" },
  "conditions": {},
  "builds": { "base": { "commit": "", "engine": "" }, "head": { "commit": "", "engine": "" } },
  "tests": [{
    "subtype": "start-cold",
    "version": 1,
    "samples": { "base": { "start_ms": [410, 402] }, "head": { "start_ms": [310, 305] } },
    "results": { "start_ms": { "base": 406, "head": 307.5, "verdict": "better" } }
  }],
  "notes": ""
}
```
