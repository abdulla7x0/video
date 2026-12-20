# AI Video Skills Platform — Product Requirements Document (PRD)

> **Product Promise:** "Give your AI the skills to create better videos."

## 1. What This Product Is
A specialized **skill marketplace and distribution platform** where users discover, inspect, download, and manage professional AI video-production skills—and install them into **Google Antigravity**, **Claude Code**, or other compatible AI coding agents.

The AI agent is the worker (running on the user's computer).
The skill package is the expertise and workflow.
This web platform handles discovery, documentation, style browsing, compatibility guidance, package validation, versioning, distribution, creator submissions, and admin moderation.

## 2. What This Product Is NOT (MVP)
- Not an AI video-generation model or replacement for Runway, Kling, or Sora.
- Not a CapCut or Premiere Pro competitor.
- Not a generic prompt marketplace.
- Not a hosted video-rendering SaaS with per-video credits, FFmpeg worker queues, or server-side video generation APIs.

## 3. Target Users
YouTube, TikTok, Instagram Reels, faceless, documentary, and short-form creators; video editors; content agencies; AI enthusiasts; and beginners who cannot use complex editing software.

## 4. MVP Scope
- Searchable skill catalog with 7 admin-manageable categories (3D Video, Documentary, 2D Animation, Social Media, Video Editing, Research & Creative Tools, Technical Skills).
- Video Styles Library (editorial visual discovery without claiming affiliation with protected IP).
- Skill Detail Pages (`/skills/[slug]`) with full quality/safety disclosures, API cost disclosures, version history, changelogs, compatibility guides, and versioned ZIP downloads.
- Honest installation adapters for Google Antigravity, Claude Code, and generic compatible agents.
- User Dashboard (account, downloaded skills history, favorites, recently accessed, future purchases).
- Creator Dashboard (drafts, ZIP upload, metadata/media, review submission, versioned updates, real download analytics).
- Admin Dashboard (server-side RBAC, package review/approval/rejection/quarantine, categories/tags, featuring, reports, announcements, audit logs, real platform analytics).

## 5. Honesty & Safety Principles
- No fake testimonials, download counts, ratings, or activity metrics.
- Clearly label any seed/demo content.
- Never advertise a skill as free without disclosing paid external API requirements.
- Treat third-party skill ZIPs as untrusted code; validate, scan/quarantine, require admin approval, warn on executable scripts, and never auto-execute downloaded scripts.
- Never show fake one-click install buttons or fake checkout flows.
