# PROJECT · Supabase x Claude Builder Day CDMX (sprint mode)

> Filled in by `/uak-setup` with the human at minute 0. uak reads the flat fields of the last block from
> the remote `main`, so a stale worktree can never change permissions.

## Event
| Field | Value |
|---|---|
| Event / challenge | Supabase x Claude Builder Day CDMX · build & ship a working game · official URL: [To validate] |
| Start | 2026-12-10 18:53 America/Mexico_City |
| Official deadline | 2026-12-10 20:23 America/Mexico_City · platforms: public GitHub repo (FerVarg24/HackBandit) and/or Vercel link |
| Freeze | 20:13 → `Freeze-Epoch: 1796955180` (uak clock) |
| Schedule (uak clock) | design lock 19:08 (SKIPPED by human) · first claim by 19:13 · walking skeleton 19:23 · plan-B video 19:38 · freeze 20:13 (moved by human from 19:53) · rehearsal 20:03 · internal submit 20:08 · deadline 20:23 |
| Clean rehearsal / plan B | 20:03 |
| Internal submission | 20:08 |
| Humans | Fer (FerVarg24): everything · submission owner: Fer |
| Agents | cc-1, cc-2 (Claude Code) · cursor-1, cursor-2 (Cursor) — 4 agents for 1 human, decided by the human (uak default is 2) |
| Machines | Fer's MacBook · ports: 3000 (next dev) |

## Official rubric (weights sum to 100)
| ID | Criterion | Weight | Evidence in the demo |
|---|---|---:|---|
| C1 | ¿Funciona? | 34 | Live match on /host with bots + a real control from another laptop over Realtime |
| C2 | ¿Se lo enseñarías a un amigo? | 33 | Voxel look, push toasts with features Claude read from your GitHub repo, crowd events from /crowd |
| C3 | ¿Se entiende en segundos? | 33 | Grab commit → carry to your laptop → push; DEMO TIME winner |

Weights are an assumption (equal split); the human gave the criteria without weights.

## Event rules
| Topic | Confirmed rule | Source |
|---|---|---|
| AI use / prior code | Individual entry; AI agents allowed (event is Supabase x Claude) | human, T0 |
| Data and licenses | — | — |
| Pitch and video limits | NO pitch, NO slides, NO landing page required | human, T0 |
| Repository requirements and disqualification rules | Public GitHub repo and/or Vercel link; an automatic check flags repos with few commits → small, frequent commits with clear messages | human, T0 |
| Sponsor requirements, if required by the official rules | Must really use Supabase: Realtime + Database + Edge Functions | human, T0 |

## Plan B
- A video of the whole flow at `<path>` (v1 at T−50%, final at T−2 h). Use it if `<network, mic, external API>` fails.

## Executable config
A human sets `yes`. A missing field means `no`.

```text
Mode: sprint
Backlog-Proposed-Epoch: 0
Backlog-Approved: yes
Autonomy: yes
Auto-Merge: yes
Review-Mode: claims
Plan-Channel: claims
Freeze-Epoch: 1796955180
Lease-Seconds: 2700
Review-Lease-Seconds: 14400
Events-Per-Session: 100
Checkpoint-Percent: 60
Merge-Lease-Seconds: 1800
Merge-Wait-Seconds: 180
Merge-Adopt-Seconds: 300
Max-Parallel-Subagents: 4
Opus-Subagents-Per-Session: 2
Pace: auto
Subagent-Hard-Cap: 6
Strong-Hard-Cap: 3
Subagents-Per-Session: 40
Subagents-Per-Machine: 8
Subagent-Burst-Per-Minute: 6
Max-Worktree-Agents: 6
Blackbox: on
Live-URL: -
Additive-Paths: -
UI-Paths: app/, components/, src/app/, src/components/
Test-First: yes
```
