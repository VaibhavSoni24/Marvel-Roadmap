# 📊 Marathon Calculator & Pace Guide

The standout interactive feature of the **Marvel Multiverse Roadmap** is its minimalist **Section-Scoped Sticky HUD Progress Rail** (`LEFT`, `PACE`, `SKIPPED`, and `DONE`). Every section (`Core Timeline` by default on load, `All`, `Animation`, `Shorts & Specials`, `LEGO & Crossovers`, `Documentaries & Extras`, and `Legacy & Archive`) computes its own real-time metrics, `Continue >` button, and `Go to Bottom` target.

---

## 🎯 Target Date: Next Upcoming Dated Movie or End of Current Year

The pace estimate uses the next upcoming dated theatrical movie (`type: 'movie'` with exact `YYYY-MM-DD > today`, ignoring undated TBA entries and TV series) inside the currently selected section, falling back to December 31 of the current calendar year when a section has no upcoming dated movies:
* **When future dated movies exist in the active section** (e.g., **All**, **Core Timeline**, or **Animation**): **PACE** targets the next scheduled movie `release_date` within that section (*Avengers: Secret Wars* on `2027-12-17` in **Core Timeline**, and *Spider-Man: Beyond the Spider-Verse* on `2027-06-18` in **Animation** and **All**).
* **When no upcoming dated movies are scheduled in the active section** (e.g., **Shorts & Specials**, **LEGO & Crossovers**, **Documentaries & Extras**, or **Legacy & Archive**): **PACE** targets **December 31 of the current year** (`YYYY-12-31`, such as `2026-12-31` in 2026 and `2027-12-31` automatically in 2027), giving you a concrete daily goal to finish that catalog before year-end.

---

## 📐 The Pacing Formulas

### 1. Remaining Watch Time (`LEFT`)
The total duration of all titles that have **neither been marked as Watched nor Skipped**:

$$\text{Remaining Minutes} = \sum_{i \notin \text{Watched} \cup \text{Skipped}} \text{runtime\_mins}_i$$

The remaining watch time is displayed in hours and minutes (e.g. `430h 24m`).

### 2. Daily Watch Pace (`PACE`)
The daily viewing commitment required to finish by the active section's target date (next upcoming dated movie, or December 31 of the current year if none are scheduled):

$$\text{Days Remaining} = \max\left(1, \left\lceil \frac{\text{Target Date} - \text{Current Date}}{86,400,000 \text{ ms}} \right\rceil\right)$$

$$\text{Pace (hours/day)} = \frac{\text{Remaining Hours}}{\text{Days Remaining}}$$

* As the target release approaches, the required daily pace naturally increases if titles remain unwatched.
* Marking titles as **Watched** or **Skipped** immediately recalculates and lowers your daily required pace.

### 3. Skipped Watch Time (`SKIPPED`)
Not every fan wants or has time to rewatch all 16 seasons of the Defenders saga or secondary Legacy films.
* Clicking **Skip** on any title removes its runtime from your remaining obligation (`LEFT`) and relieves your daily pace (`PACE`).
* The **SKIPPED** counter tracks exactly how much viewing time you have bypassed (e.g. `233h 32m`).
* Unskipping a title instantly restores its runtime into `LEFT` and recalibrates your `PACE`.

### 4. Re-release & Extended Cut Watch-Time Rule
For theatrical re-releases or extended cuts of movies already in the roadmap (such as *Avengers: Endgame Encore* and *Spider-Man: (Brand New) Brand New Day*):
* `runtime_mins` and `watch_time` record **only** the newly added footage (`0h 06m` for Encore, `0h 10m` for `(Brand New) Brand New Day`), preventing marathoners from double-counting the original film.
* Upcoming titles whose `watchable_from_date` (or `release_date` when unset) is in the future, or whose release date is a season window / `Date Not Released Yet`, are locked from **Watched** status. For a verified earlier territory opening, the watchable date can precede the displayed release date; *Avengers: Doomsday* opened in China on December 16, 2026, before its listed December 18 date.

### 5. Progress Percentage (`DONE`)
Calculated dynamically against the total count $N_{\text{section}}$ of the active section (e.g. `285` in **All**, `117` in **Core Timeline**, `80` in **Animation**, `34` in **Shorts & Specials**, `8` in **LEGO & Crossovers**, `9` in **Documentaries & Extras**, `37` in **Legacy & Archive**):

$$\text{Completion Percentage} = \text{round}\left( \frac{|\text{Watched}_{\text{section}}|}{N_{\text{section}}} \times 100 \right)$$

---

## 💾 LocalStorage Persistence & Migration

Every toggle, episode marker, custom roadmap, and rating is stored privately in your browser's local storage under:
* `marvel_roadmap_watched_v1`: Set of watched title IDs.
* `marvel_roadmap_watching_v1`: Set of currently watching title IDs (ratings remain locked while watching).
* `marvel_roadmap_skipped_v1`: Set of skipped title IDs.
* `marvel_roadmap_ratings_v1`: Map of personal star ratings (`{ [id]: rating }`).
* `marvel_roadmap_episodes_v1`: Map of current episode numbers for multi-episode series marked as **Watching**.
* `marvel_roadmap_custom_roadmaps_v1`: User-created custom roadmaps (managed via `#customRoadmapDropdown`, drag-and-drop reorder, and **Organize in Watch Order**).
* `marvel_roadmap_view_mode_v1`: Preferred view density (`detailed` or `compact`).
* `marvel_roadmap_migrated_v2_284`: The original one-time migration marker preserving legacy v1 IDs (`1-122`) in the expanded chronological catalogue. The key remains unchanged for returning users.

All of these progress keys can be backed up or moved between browser origins via **Export Progress** and **Import Progress** in the footer, strictly client-side with no remote server storage.

### One-Click Reset
If you want to start fresh or wipe test progress, click **Reset All Progress** in the website footer.
