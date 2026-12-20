# AI Video Skills Platform — Skill Package Specification

Every published skill follows the flexible package specification enforced by `packages/skill-spec`.

## Package Layout
Only `SKILL.md` is required at the package root (or inside a single `<skill-slug>/` wrapper folder). All other folders are optional:

```text
<skill-slug>/
  SKILL.md          # Required: core instructions & workflow
  README.md         # Strongly recommended: beginner setup guide
  references/       # Optional: supporting Markdown docs & reference notes
  prompts/          # Optional: reusable prompt templates
  scripts/          # Optional: helper scripts (triggers security review & warning)
  assets/           # Optional: images, overlays, icons
  examples/         # Optional: example project files
  config/           # Optional: configuration templates
```

## Mandatory Quality & Honesty Disclosures
Every published skill must explicitly declare:
1. What the skill does
2. What kind of output it helps create
3. Which AI agents it supports
4. What tools it requires
5. Whether external APIs are required
6. Whether those APIs cost money (`hasPaidExternalApis`)
7. How to install it
8. How to use it
9. What files it creates or modifies
10. Its known limitations

## Security Guardrails
- Max ZIP size: **50 MB**
- Max uncompressed size: **150 MB**
- Max file count: **500**
- Max path depth: **8**
- Blocked: executables/binaries (`.exe`, `.dll`, `.so`, `.dmg`, `.bat`, `.ps1`, `.wasm`, nested archives), `.env*`, `.git`, absolute paths, backslashes, null bytes, and `..` traversal.
- Any script/code file (`.sh`, `.py`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`) triggers `containsExecutableScripts = true`, admin security review, and clear user warnings.
- Downloaded scripts are **never** automatically executed on a user's computer.

## Agent Adapters (MVP)
- **Google Antigravity** (`antigravity`) — ZIP download + manual install instructions
- **Claude Code** (`claude-code`) — ZIP download + manual install instructions
- **Generic Compatible Agent** (`generic`) — portable folder ZIP + manual instructions
