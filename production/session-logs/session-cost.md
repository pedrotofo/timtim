# Session Subagent Cost

**Session:** `9e0367ed-e716-504e-98ee-189dfb4aaa28`  
**Updated:** 20261128_202911

Subagent spawns this session: **14**

| Agent | Spawns |
|-------|--------|
| art-director | 4 |
| qa-tester | 3 |
| technical-artist | 2 |
| ux-designer | 1 |
| narrative-director | 1 |
| level-designer | 1 |
| audio-director | 1 |
| ai-programmer | 1 |

Each spawn is a fresh context window that re-reads its own inputs.
To reduce this: lower `modes.review_mode` (`/project-settings modes.review_mode=solo`)
or `modes.rigor` (`/project-settings modes.rigor=minimal`).
