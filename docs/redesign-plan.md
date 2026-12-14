# Redesign plan (approved 2026-12-13)

**Design:** round 5 of the canvas "SvitloMap redesign outlines"
(https://claude.ai/artifact/FKgKqDT8BrQQyymBAuaZZG).

**Done when:** on a phone-sized screen the app looks like round 5, shows block zones when zoomed
out and buildings when zoomed in, and still opens offline.

## Decisions for gaps in the mockups
- "Outage within 30 minutes": fourth legend item, orange (yellow is the button colour).
- A block takes the subqueue holding at least 60% of its matched building area, else uncoloured.
- Added while building: a block with no matched buildings that is under 1 ha or narrower than
  20 m takes its neighbour's colour (traffic islands, medians).
- Added 2026-12-13: a mixed block of 5 ha or more (a park with houses at its streets) colours
  only the ground within 40 m of each house, by that house's subqueue.
- Changed 2026-12-14: every block with houses colours only the ground within 30 m of each house,
  by that house's subqueue (nearest house wins); enclosed holes under 0.3 ha are filled. Parks and
  lakes stay blank; a house on another subqueue at a block's edge gets its own colour. Houses on
  several subqueues get ground labelled "mixed", drawn uncoloured.
- Place dots stay as now, hidden on the far zone view, shown from the transition zoom.
- Street labels in Ukrainian only.
- The "Дім" button next to search opens saved lines.
- Update time and the ЛОЕ source stay, as a small line under the legend.
- Address, nearest and saved-line panels keep their layout; new colours and font.
- No + and − buttons.

## Palette
Navy `#232f63`, text `#1d2f6f`, yellow `#fac748` (buttons), background `#f4f0f4`.
Status: green `#2fae68`, red `#e5484d`, grey `#9a9db0`, soon `#f08a24` (orange).
Font: Onest, bundled with the app (`@fontsource/onest`).

## Steps
| # | Work | Who (medium effort) |
|---|---|---|
| 0 | Branch `redesign`, this doc, handoff | Main session |
| 1 | Zone check: OSM street lines, blocks, share uncoloured. Stop if too high | Main session |
| 2 | Import: `zones.geojson` (blocks and borders), tests, `shapely` | Opus 5.5 |
| 3 | Map: zones below zoom 14, fade 14 to 15, buildings above; borders only where colours differ; offline | Opus 5.5 |
| 4 | Screens: colours, search bar, legend, main button, panels, font | Sonnet 5.5 |
| 5 | Review, tests, browser check at phone size and offline | Main session, one Opus 5.5 reviewer |

Steps 3 and 4 run in parallel after step 2.

**Not included:** Phase 3 features, a dark theme, public deploy.
