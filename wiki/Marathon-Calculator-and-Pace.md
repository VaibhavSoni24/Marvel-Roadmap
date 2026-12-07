# 📊 Marathon Calculator & Pace Guide

The standout interactive feature of the **Marvel Multiverse Roadmap** is its **Section-Scoped Sticky HUD Progress Rail**. Every section (`All`, `Core Timeline`, `Animation`, `Shorts & Specials`, `LEGO & Crossovers`, `Documentaries & Extras`, and `Legacy & Archive`) computes its own real-time metrics (`LEFT`, `PACE`, `SKIPPED`, `DONE`), `Continue >` button, and `Go to Bottom` target.

---

## 🎯 Target Date: Latest Scheduled Release in Active Section

The pace estimate uses the latest future release date inside the currently selected section. When viewing **All** or **Core Timeline**, it targets the latest scheduled release across that scope; when viewing an archive or completed section with no upcoming releases (such as **Animation** or **LEGO & Crossovers**), the pace indicator displays `--`.
* **Target Date**: Latest future `release_date` within the active section
* **When no releases are upcoming in the active section**: The pace field displays `--`.

---

## 📐 The Pacing Formulas

### 1. Remaining Watch Time (`LEFT`)
The total duration of all titles that have **neither been marked as Watched nor Skipped**:

$$\text{Remaining Minutes} = \sum_{i \notin \text{Watched} \cup \text{Skipped}} \text{runtime\_mins}_i$$

The remaining watch time is displayed in hours and minutes (e.g. `430h 24m`).

### 2. Daily Watch Pace (`PACE`)
The daily viewing commitment required to finish by the latest scheduled release:

$$\text{Days Remaining} = \max\left(1, \left\lceil \frac{\text{Latest Upcoming Release Date} - \text{Current Date}}{86,400,000 \text{ ms}} \right\rceil\right)\quad\text{when a future release exists}$$$$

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
* Upcoming titles whose `release_date` is still in the future are automatically locked from being marked as **Watched** until release day, keeping completion counts honest.

### 5. Progress Percentage (`DONE`)
Calculated dynamically against the total count $N_{\text{section}}$ of the active section (e.g. `284` in **All**, `116` in **Core Timeline**, `80` in **Animation**, `34` in **Shorts & Specials**, `8` in **LEGO & Crossovers**, `9` in **Documentaries & Extras**, `37` in **Legacy & Archive**):

$$\text{Completion Percentage} = \text{round}\left( \frac{|\text{Watched}_{\text{section}}|}{N_{\text{section}}} \times 100 \right)$$

---

## 💾 LocalStorage Persistence & Migration

Every toggle and rating is stored privately in your browser's local storage under:
* `marvel_roadmap_watched_v1`: Set of watched title IDs.
* `marvel_roadmap_skipped_v1`: Set of skipped title IDs.
* `marvel_roadmap_ratings_v1`: Map of personal star ratings (`{ [id]: rating }`).
* `marvel_roadmap_migrated_v2_284`: Automatic one-time migration marker preserving legacy v1 IDs (`1-122`) into chronological v2 IDs (`1-284`).

### One-Click Reset
If you want to start fresh or wipe test progress, click **Reset All Progress** in the website footer.
