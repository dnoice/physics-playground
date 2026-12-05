<!--
✒ Metadata
    - Title: Interface Icon Inventory (digiSpace Edition - v2.30)
    - File Name: ICONS.md
    - Relative Path: docs/ICONS.md
    - Artifact Type: docs
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields'
      Path tool, route, the 93rd glyph, with Story glyphs for the path, the
      loop, the plate's image and the spectrometer.
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Cloth's
      Weight tool and Weights section, weight, the 92nd glyph, with Story
      glyphs for the catenary, the parabola and the weighed pins. Chaos's
      Start and Gate tools, its Section view and Gate and section, grain
      and sensors, the 90th and 91st, and the sea and finished flip map
      moments, which 2.28.0 added to the subset without listing here.
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to keep names out of rendered text: the coffee glyph's
      row describes the colophon's credit rather than quoting it. No new
      glyphs: the subset stays at 89.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Waves more involved: Waves' Probe tool
      (point_scan), the beats moment (monitor_heart) and the probe moment;
      resonance now Waves' as well. No new glyphs: the subset stays at 89.
    - 2.23.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Fluid more involved: sailing, Fluid's Float tool
      and its float moment, the 89th glyph; the sink and spread moments; the
      New posts and floats section. Caught up from 2.22.0: Collisions' Divider
      section and its cradle, equal, mixed and sorted moments.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a camera that can hold still: videocam, Gravity's
      Chase in the view controls, the 88th glyph.
    - 2.20.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Created
      on Dennis's request for a list of every icon in the interface and where
      it sits. Taken from the code's own tables and markup and checked
      against a scan of the running app, in 2D and 3D, in all seven labs. The
      survey found one glyph that nothing drew (deployed_code), which left the
      font subset in the same release, and gave Graphics' Fine-tune fold
      instant_mix in place of tune, which the Controls tab wears. The scan
      also caught the Guide's Random row losing its glyph when the dice key
      went with cube; dice stayed, and tests/boot.py now checks that every
      glyph drawn is in the subset.

✒ Description:
    Every Material Symbols glyph the workspace draws: where each one appears,
    what it stands for there, and which file puts it on the page. Read it
    before adding, swapping or removing an icon, or to find which control a
    glyph belongs to.

✒ Key Features:
    - The routes a glyph takes onto the page (markup, helpers, tables, lab
      sections, CSS) and the rules every glyph follows.
    - A walk through the interface, region by region, naming each glyph with
      its control, element id and source file.
    - Tables for the glyphs that vary by lab: tools, views, control sections
      and the Story's moments.
    - An alphabetical index of all 93 glyphs in the font subset.
    - The steps for adding, swapping or removing a glyph, and what
      tools/check.mjs does and does not catch.

✒ Other Important Information:
    - Dependencies: none; it describes index.html, js/core/icons.js, the
      modules under js/shell and js/labs that draw glyphs, and css/
    - Compatible platforms: Any Markdown viewer
    - Keep in step: update this file in the same change as any edit to the
      icon_names list in index.html or the tables in js/core/icons.js.
---------
-->
# Interface icons

[README](../README.md) ✦ [Architecture](../ARCHITECTURE.md) ✦
[Changelog](../CHANGELOG.md) ✦ **Icons**

Every icon in the workspace is a glyph from one font, **Material Symbols
Rounded**. Google Fonts serves the font cut down to exactly the glyphs the
interface uses: the `icon_names` list in the font link of `index.html`. As of
release 2.30.0 that list holds **93 glyphs**, and every one of them is drawn
somewhere. This document says where.

## How a glyph reaches the page

| Route | Where it is written | Used for |
| --- | --- | --- |
| Markup | `<span class="ms" aria-hidden="true">name</span>` in `index.html` | The fixed chrome: top bar, deck and inspector tabs, player bar, view controls, Settings, colophon |
| Helpers | `ms(name)` returns markup, `msEl(name)` a DOM node, `icon(key)` looks the key up in `ICON` first (all in `js/core/icons.js`) | Anything built by code: dials, experiment cards, Story moments, the Guide |
| `ICON` table | `js/core/icons.js` | Each tool, the Library's item kinds and actions, the Insights levels, Gravity's Follow button, the director's preview |
| `LAB_ICON` table | `js/core/icons.js` | Each lab's glyph and the animation it plays on the rail |
| `STORY_ICON` table | `js/core/icons.js` | The glyph of each kind of moment in Insights › Story |
| A lab's `groups` | `icon:` on each section in `js/labs/<lab>.js`, drawn by `js/shell/panel.js` | The section headers in Inspector › Controls |
| Swapped glyphs | Code writes a new name into an existing span; listed in `SWAPPED_GLYPHS` | Play and pause, Focus, the experiment banner (Story moments and the stage title swap glyphs from their own tables) |
| CSS | A pseudo-element with `content: "name" / ""`, or `content: attr(data-ico) / ""` | The Save state mark, the fold chevrons in Settings, the Library's action and rename glyphs |

### Rules every glyph follows

- **Decorative only.** Each glyph is `aria-hidden="true"`, or empty alt text
  in CSS (`/ ""`). The control's name comes from its label, its `title` or
  `aria-label`, or a `.sr-only` span, so a screen reader never reads a
  ligature name such as "dock_to_bottom".
- **Outlined, then filled.** `.ms` draws the outline at weight 400
  (`css/icons.css`). It turns filled at weight 500 with `.ms.fill`, or when
  the glyph sits directly inside a control that is pressed, selected or
  checked. That is how a selected tab or a pressed button shows its state in
  the glyph itself.
- **Lab glyphs move.** On the rail, the selected lab's glyph and a hovered
  one play their animation: `spin`, `bob`, `pulse`, `sway` or `flash`
  (`css/icons.css`).
- **Offline.** If the font has not loaded after 6 seconds, `js/shell/layout.js`
  adds `html.no-icons`, which hides every `.ms` span so no glyph name shows as
  text. The CSS glyphs fall back on their own:
  - the Settings folds show ▾ and the Capture columns fold shows ›;
  - the Library's Delete shows ×;
  - the Library's action and rename glyphs hide;
  - the Save state mark becomes a small square.

## Adding, swapping or removing a glyph

1. Find the glyph's name in Material Symbols Rounded.
2. Add it to `icon_names` in `index.html`, keeping the list in alphabetical
   order. A name missing from the list draws nothing, because the browser
   only has the subset.
3. Draw it by one of the routes above. A tool, lab, alert or Story moment
   goes in its table in `js/core/icons.js`. A control section goes in the
   lab's `groups`. Anything else goes in markup or a helper call.
4. Run `npm run check`. It fails when a glyph in use is missing from the
   subset, or when the list is out of order. It notes subset entries that
   nothing uses.
5. Update this file: the region it sits in, and the index at the end.

The goal, as [ARCHITECTURE.md](../ARCHITECTURE.md) puts it, is that a glyph
means one thing. Before giving a new control a glyph, look it up in the
index below; if a control already wears it for a different purpose, pick
another. A glyph that comes back for the same meaning is the point:
`restart_alt` always sets a value back, `close` always dismisses, and
`show_chart` always means Telemetry. The Story's moments are the one
deliberate exception: they borrow the glyphs of the tools and sections they
resemble, so a splash wears Pour's `water_drop`.

To remove a glyph, take it out of `icon_names` and out of its table in the
same change. `tools/check.mjs` counts **every value in the tables** as used,
whether or not any code reads its key, so a table key nothing reads keeps
its glyph in the download and the check still passes. That is how
`deployed_code` stayed in the subset after its last user was gone, until
release 2.20.0.

Before removing a table key, search for it as a bare string as well as
`ICON.key`: code can pass a key through a variable. The Guide's Random row
calls `row('dice', …)`, which reaches `icon('dice')`, so the `dice` key is
live although nothing names `ICON.dice`. Removing a key that is still read
draws its bare name, which the font subset does not carry. The checker
cannot see that, but `tests/boot.py` can: in every lab it checks that each
glyph on the page is in the subset.

## Region by region

The tables below follow the workspace from top to bottom. An id in the
Control column is the element's own, or that of the nearest element that has
one.

### Top bar

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `orbit` | The brand mark before "Physics Playground" | Filled | `index.html` |
| `view_in_ar` | Graphics, `#btn-gfx` | Opens Settings at Graphics; its label names the tier | `index.html` |
| `dock_to_bottom` | Show or hide the instruments, `#btn-bay` (Shift+B) | Filled while the deck shows | `index.html` |
| `fullscreen`, `fullscreen_exit` | Focus the stage, `#btn-focus` (F) | `fullscreen_exit` while focused | `index.html`, swapped by `js/shell/layout.js` |
| `settings` | Settings, `#btn-settings` (Shift+S) | | `index.html` |

### Lab rail

The lab rail is the top bar's row of lab tabs. Each tab shows its glyph from
`LAB_ICON` (`js/core/icons.js`), drawn by
`js/shell/workspace.js`. `science` stands in for a lab with no entry; none of
the seven needs it.

| Glyph | Lab | Animation |
| --- | --- | --- |
| `orbit` | Gravity | spin |
| `bubble_chart` | Collisions | bob |
| `water_drop` | Fluid | bob |
| `airwave` | Waves | pulse |
| `cyclone` | Chaos | spin |
| `texture` | Cloth | sway |
| `electric_bolt` | Fields | flash |

### Stage

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| The lab's glyph | Stage title, `#stage-icon` | The selected lab's `LAB_ICON` glyph (`orbit` in the markup until boot) | `index.html`, swapped by `js/shell/workspace.js` |
| `expand_more` | Change the scene, `#scene-btn` | | `index.html` |
| `remove` | Zoom out, `#nav-out` (−) | View controls | `index.html` |
| `add` | Zoom in, `#nav-in` (+) | View controls | `index.html` |
| `ads_click` | Select mode, `#nav-select` (Q) | View controls | `index.html` |
| `pan_tool` | Pan mode, `#nav-pan` (Space-drag) | View controls | `index.html` |
| `fit_screen` | Frame the scene, `#nav-fit` (0) | View controls | `index.html` |
| `my_location` | Follow, `#nav-follow` | Gravity only, from the lab's `navExtras` (`ICON.follow`) | `js/shell/navigator.js` |
| `videocam` | Chase the selected body, `#nav-chase` | Gravity only, beside Follow (`ICON.chase`); pressed while the camera chases a selected body | `js/shell/navigator.js` |
| A tool's glyph | Each tool in the tool dock, `#dock` | See [Tools and views](#tools-and-views) | `js/shell/dock.js` |
| A view's glyph | Each view, `#views` | Chaos and Waves; see [Tools and views](#tools-and-views) | `js/shell/dock.js` |
| `casino` | Random, `#dock-dice` | Gravity, Collisions, Fluid, Waves and Fields; Chaos and Cloth place nothing at random | `index.html` |
| `science`, `task_alt` | The experiment banner over the stage | `science` while an experiment runs, `task_alt` once it is finished | `js/shell/experiments.js` |
| `close` | Stop the experiment, on the banner | | `js/shell/experiments.js` |

### Player bar

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `history` | The rewind timeline's label | | `index.html` |
| `pause`, `play_arrow` | Play or pause, `#btn-play` (Space) | Filled; `play_arrow` while paused | `index.html`, swapped by `js/shell/transport.js` |
| `skip_next` | Step one frame, `#btn-step` (.) | | `index.html` |
| `replay` | Restart the run, `#btn-reset` (R) | | `index.html` |
| `speed` | The speed control's label | | `index.html` |
| `restart_alt` | Reset speed to 1×, `#speed-reset` | Shows only away from 1× | `index.html` |
| `bookmark` | Save state, `#btn-state` | Drawn in CSS on `.cap-btn[data-kind="state"] .cap-mark::before`. Record clip and Record data draw their marks as shapes, not glyphs | `css/stage.css` |
| `video_settings` | Capture settings, `#btn-cap-settings` | Opens Settings at Capture | `index.html` |

### Instruments deck

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `show_chart` | Telemetry tab, `#dt-telemetry` | | `index.html` |
| `frame_inspect` | Inspect tab, `#dt-inspect` | | `index.html` |
| `monitor_heart` | Insights tab, `#dt-insights` | | `index.html` |
| `close` | Clear the selection, `#details-close` | Inspect | `index.html` |
| `show_chart` | Pin to Telemetry, `#details-pin` | Inspect; shows while the focused figure can follow the object over time | `index.html` |
| `ads_click` | "Nothing selected", `#inspect-empty` | Inspect's empty state | `index.html` |
| `expand_more` | The objects list's sorted column heading | Inspect; shows on the column the list is sorted by, and turns over with the order | `js/shell/objects.js` |
| `error`, `warning`, `info` | Each insight card's level: critical, caution, note | Insights › Now (`ICON.crit`, `ICON.warn`, `ICON.info`) | `js/shell/diagnostics.js` |
| `check_circle` | "No warnings" | Insights › Now, while nothing needs a look | `js/shell/diagnostics.js` |
| `history` | The empty Story, `#story-empty` | Insights › Story, before the run has a moment to tell | `index.html` |
| A moment's glyph | Each moment in Insights › Story | See [Story moments](#story-moments); `info` for a kind with no entry | `js/shell/story.js` |
| `my_location` | Show, on a moment | Selects or follows what the moment is about | `js/shell/story.js` |

### Inspector

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `tune` | Controls tab, `#nt-controls` | | `index.html` |
| `science` | Experiments tab, `#nt-experiments` | | `index.html` |
| `school` | Guide tab, `#nt-guide` | | `index.html` |
| `functions` | Math tab, `#nt-math` | | `index.html` |
| `video_library` | Library tab, `#nt-library` | | `index.html` |
| A section's glyph | Each section header in Controls | See [Control sections](#control-sections); `tune` for a lab without sections, and for a "More" section of loose controls | `js/shell/panel.js` |
| `expand_more` | Each section header's chevron | Turns aside while the section is folded | `js/shell/panel.js` |
| `restart_alt` | Reset, beside a control set away from the scene's value | | `js/shell/panel.js` |
| `restart_alt` | Reset, on a section header | Shows once any control in the section is away from the scene's values | `js/shell/panel.js` |
| `chevron_left`, `chevron_right` | A dial's step arrows | Every dial in Controls | `js/shell/dial.js` |
| `science` | The Experiments summary line | | `js/shell/experiments.js` |
| `radio_button_unchecked`, `play_circle`, `check_circle` | Each experiment card | Not started, running, finished | `js/shell/experiments.js` |
| A tool's glyph | Each tool in the Guide's list, beside its name and key | The same glyph as the dock | `js/shell/guide.js` |
| `casino` | The Guide's Random row | In the labs that place things at random (`ICON.dice`) | `js/shell/guide.js` |
| `movie` | A clip in the Library | Item kind (`ICON.clip`) | `js/shell/library.js` |
| `monitoring` | A dataset in the Library | Item kind (`ICON.data`) | `js/shell/library.js` |
| `bookmark` | A saved state in the Library | Item kind (`ICON.state`) | `js/shell/library.js` |
| `play_arrow` | Preview, on a clip | CSS from `data-ico` (`ICON.preview`) | `js/shell/library.js`, `css/library.css` |
| `visibility` | Details, on a dataset | CSS from `data-ico` (`ICON.details`) | `js/shell/library.js`, `css/library.css` |
| `history` | Load, on a saved state | CSS from `data-ico` (`ICON.load`) | `js/shell/library.js`, `css/library.css` |
| `download` | ZIP, on a dataset | CSS from `data-ico` (`ICON.download`) | `js/shell/library.js`, `css/library.css` |
| `edit` | After an item's title, to rename it | CSS from `data-ico` (`ICON.rename`) | `js/shell/library.js`, `css/library.css` |
| `delete` | Delete, on any item | CSS from `data-ico` (`ICON.erase`); × when the font is missing | `js/shell/library.js`, `css/library.css` |

### Settings dialog

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `settings` | The dialog's mark, beside "Settings" | | `index.html` |
| `close` | Close, `#settings-close` (Esc) | | `index.html` |
| `view_in_ar` | Graphics, `#st-graphics` | Section tab | `index.html` |
| `straighten` | Units, `#st-units` | Section tab | `index.html` |
| `center_focus_strong` | Head-up display, `#st-hud` | Section tab | `index.html` |
| `video_settings` | Capture, `#st-capture` | Section tab | `index.html` |
| `keyboard` | Keyboard, `#st-keys` | Section tab | `index.html` |
| `restart_alt` | Reset to tier, `#gfx-reset` | Graphics; shows once a setting of your own is set | `index.html` |
| `memory` | This machine, `#gfx-machine-sum` | Graphics fold | `index.html` |
| `instant_mix` | Fine-tune, `#gfx-fine-sum` | Graphics fold | `index.html` |
| `expand_more` | Each Graphics fold's chevron | CSS `::after`; turns as the fold opens | `css/settings.css` |
| `restart_alt` | Reset, on a fine-tune setting of your own | Graphics › Fine-tune | `js/shell/mode.js` |
| `movie` | Preview direction, `#btn-dir-preview` | Capture (`ICON.clip`) | `js/shell/director.js` |
| `expand_more` | The data columns fold's chevron | Capture; CSS `::before` | `css/settings.css` |

The Units, Head-up display and Keyboard sections draw no glyphs beyond their
tabs.

### Colophon

| Glyph | Control | Notes | Source |
| --- | --- | --- | --- |
| `orbit` | "Brought to you by digiSpace Studio" | Filled | `index.html` |
| `coffee` | The colophon's coffee credit for the author | Filled | `index.html` |

The engine's release between the two credits is text, not a glyph.

## Glyphs that vary by lab

### Tools and views

Tools sit in the stage's tool dock and in the Guide; their glyphs come from
`ICON` by the key each lab names. Views sit beside the tools in Chaos and
Waves.

| Lab | Tools (key) | Views |
| --- | --- | --- |
| Gravity | Throw (T) `arrow_outward` · Delete (X) `delete` | — |
| Collisions | Grab (G) `back_hand` · Heat (H) `local_fire_department` · Cool (C) `ac_unit` · Erase (X) `delete` | — |
| Fluid | Stir (S) `cyclone` · Push (P) `open_in_full` · Pull (L) `close_fullscreen` · Pour (O) `water_drop` · Obstacle (B) `radio_button_checked` · Float (K) `sailing` · Drain (X) `format_color_reset` | — |
| Waves | Pulse (P) `radar` · Wall (W) `view_column` · Erase (E) `ink_eraser` · Source (S) `adjust` · Glass (G) `lens_blur` · Probe (I) `point_scan` | Height `waves` · Intensity `blur_on` |
| Chaos | Start (S) `flag` · Gate (G) `sensors` | Pendulum `linear_scale` · Phase map `scatter_plot` · Both `vertical_split` · Section `grain` |
| Cloth | Grab (G) `back_hand` · Cut (C) `content_cut` · Pin (N) `keep` · Ball (B) `sports_baseball` · Weight (W) `weight` | — |
| Fields | Add + (P) `add_circle` · Add − (N) `do_not_disturb_on` · Move (G) `open_with` · Launch (L) `rocket_launch` · Probe (I) `point_scan` · Path (A) `route` · Erase (X) `delete` | — |

### Control sections

Each lab names a glyph for every section of Inspector › Controls in its
`groups` list.

| Lab | Sections |
| --- | --- |
| Gravity | Physics `balance` · New bodies `add_circle` · Display `visibility` |
| Collisions | Setup `flag` · Physics `balance` · Divider `vertical_split` · New balls `add_circle` · Display `visibility` |
| Fluid | Setup `flag` · Physics `balance` · New posts and floats `radio_button_checked` · Display `visibility` |
| Waves | Medium `balance` · Sources `radar` · Display `visibility` |
| Chaos | Starting conditions `flag` · Gate and section `sensors` · Physics `balance` · Display `visibility` |
| Cloth | Setup `flag` · Forces `balance` · Fabric `texture` · Weights `weight` · Ball `sports_baseball` · Display `visibility` |
| Fields | Forces `balance` · New charges and particles `add_circle` · Display `visibility` |

### Story moments

Insights › Story gives each moment the glyph of its kind (`STORY_ICON`). A
kind shared by labs means the same thing in each; `energy` is the energy check
in Gravity and in Chaos.

| Glyph | Moment kinds (lab) |
| --- | --- |
| `add_circle` | added (Gravity) |
| `radar` | pass (Gravity) · arrive (Waves) |
| `bubble_chart` | merge (Gravity) · pile (Collisions) |
| `local_fire_department` | infall, plunge (Gravity) |
| `rocket_launch` | escape (Gravity, Fields) |
| `my_location` | capture (Gravity) · trapped (Fields) |
| `open_in_full` | loss (Gravity) |
| `adjust` | binary (Gravity) |
| `balance` | bary (Gravity) · equal (Collisions) |
| `orbit` | perturb (Gravity) · gyration (Fields) |
| `task_alt` | orbit (Gravity) |
| `linear_scale` | resonance (Gravity, Waves) · cradle (Collisions) · regular (Chaos) · catenary, parabola (Cloth) |
| `warning` | cross, packed (Gravity) |
| `straighten` | scale (Gravity) · spectro (Fields) |
| `arrow_outward` | momentum (Gravity) · sink (Fluid) · beam (Waves) · lean (Cloth) · drift (Fields) |
| `check_circle` | energy (Gravity, Chaos) · still (Collisions) · settle (Fluid, Cloth) |
| `radio_button_unchecked` | empty (Gravity) · round (Fluid) |
| `scatter_plot` | relax (Collisions) |
| `ac_unit` | cooling (Collisions) |
| `monitoring` | pressure (Collisions) · damped (Chaos) |
| `sports_baseball` | break (Collisions) |
| `point_scan` | walk (Collisions) · probe (Waves) |
| `waves` | surge (Fluid) |
| `view_column` | runup (Fluid) |
| `close_fullscreen` | squash (Fluid) |
| `water_drop` | splash (Fluid) |
| `lens_blur` | blobs (Fluid) |
| `radio_button_checked` | wake (Fluid) · absorbed (Fields) |
| `sailing` | float (Fluid) |
| `blur_on` | mixed (Collisions) · spread (Fluid) · fringes (Waves) |
| `airwave` | standing (Waves) · mode (Chaos) |
| `format_color_reset` | absorb (Waves) |
| `speed` | doppler (Waves) |
| `center_focus_strong` | focus (Waves) |
| `monitor_heart` | beats (Waves) |
| `show_chart` | lyapunov (Chaos) |
| `vertical_split` | sorted (Collisions) · parted (Chaos) · image (Fields) |
| `cyclone` | flip, flipmap (Chaos) |
| `grain` | sea (Chaos) |
| `content_cut` | tear, rip (Cloth) |
| `flag` | flutter (Cloth) |
| `keep` | fall (Cloth) |
| `weight` | weighed (Cloth) |
| `electric_bolt` | deflect (Fields) |
| `route` | path (Fields) |
| `replay` | loop (Fields) |

## Alphabetical index

All 93 glyphs in the font subset, with every place each one appears. "Story"
means a moment in Insights › Story; the lab and kind are in the table above.

| Glyph | Where it appears |
| --- | --- |
| `ac_unit` | Collisions' Cool tool · Story |
| `add` | Zoom in |
| `add_circle` | Fields' Add + tool · the New bodies, New balls and New charges and particles sections · Story |
| `adjust` | Waves' Source tool · Story |
| `ads_click` | Select mode · Inspect's empty state |
| `airwave` | Waves on the rail · Story |
| `arrow_outward` | Gravity's Throw tool · Story |
| `back_hand` | The Grab tool in Collisions and Cloth |
| `balance` | The Physics, Forces and Medium sections · Story |
| `blur_on` | Waves' Intensity view · Story |
| `bookmark` | Save state in the player bar · a saved state in the Library |
| `bubble_chart` | Collisions on the rail · Story |
| `casino` | Random, on the stage · the Guide's Random row |
| `center_focus_strong` | Settings › Head-up display tab · Story |
| `check_circle` | Insights' "No warnings" · a finished experiment · Story |
| `chevron_left` | A dial's step back |
| `chevron_right` | A dial's step forward |
| `close` | Clear the selection in Inspect · close Settings · stop an experiment |
| `close_fullscreen` | Fluid's Pull tool · Story |
| `coffee` | The colophon's author credit |
| `content_cut` | Cloth's Cut tool · Story |
| `cyclone` | Chaos on the rail · Fluid's Stir tool · Story |
| `delete` | The Delete and Erase tools in Gravity, Collisions and Fields · Delete in the Library |
| `do_not_disturb_on` | Fields' Add − tool |
| `dock_to_bottom` | Show or hide the instruments |
| `download` | ZIP, on a dataset in the Library |
| `edit` | Rename, after a Library item's title |
| `electric_bolt` | Fields on the rail · Story |
| `error` | A critical insight |
| `expand_more` | The scene button · Controls section chevrons · the objects list's sorted column · the Settings fold chevrons |
| `fit_screen` | Frame the scene |
| `flag` | The Setup and Starting conditions sections · Chaos' Start tool · Story |
| `format_color_reset` | Fluid's Drain tool · Story |
| `frame_inspect` | The Inspect tab |
| `fullscreen` | Focus the stage |
| `fullscreen_exit` | Leave focus |
| `functions` | The Math tab |
| `grain` | Chaos' Section view · Story |
| `history` | The rewind timeline · Story's empty state · Load, on a saved state in the Library |
| `info` | A note in Insights · a Story moment with no glyph of its own |
| `ink_eraser` | Waves' Erase tool |
| `instant_mix` | Settings › Graphics › Fine-tune |
| `keep` | Cloth's Pin tool · Story |
| `keyboard` | Settings › Keyboard tab |
| `lens_blur` | Waves' Glass tool · Story |
| `linear_scale` | Chaos' Pendulum view · Story |
| `local_fire_department` | Collisions' Heat tool · Story |
| `memory` | Settings › Graphics › This machine |
| `monitor_heart` | The Insights tab · Story |
| `monitoring` | A dataset in the Library · Story |
| `movie` | A clip in the Library · Preview direction in Settings › Capture |
| `my_location` | Gravity's Follow · Show, on a Story moment · Story |
| `open_in_full` | Fluid's Push tool · Story |
| `open_with` | Fields' Move tool |
| `orbit` | The brand mark · Gravity on the rail and the stage title · the colophon's studio credit · Story |
| `pan_tool` | Pan mode |
| `pause` | Play or pause, while running |
| `play_arrow` | Play or pause, while paused · Preview, on a clip in the Library |
| `play_circle` | A running experiment |
| `point_scan` | Fields' and Waves' Probe tools · Story |
| `radar` | Waves' Pulse tool · the Sources section · Story |
| `radio_button_checked` | Fluid's Obstacle tool · the New posts and floats section · Story |
| `radio_button_unchecked` | An experiment not yet started · Story |
| `remove` | Zoom out |
| `replay` | Restart the run · Story |
| `restart_alt` | Reset speed · a control's reset and a section's reset · Reset to tier · a fine-tune setting's reset |
| `rocket_launch` | Fields' Launch tool · Story |
| `route` | Fields' Path tool · Story |
| `sailing` | Fluid's Float tool · Story |
| `scatter_plot` | Chaos' Phase map view · Story |
| `school` | The Guide tab |
| `science` | The Experiments tab and summary · the experiment banner while running |
| `sensors` | Chaos' Gate tool and its Gate and section section |
| `settings` | The Settings button · the Settings dialog's mark |
| `show_chart` | The Telemetry tab · Pin to Telemetry · Story |
| `skip_next` | Step one frame |
| `speed` | The speed control · Story |
| `sports_baseball` | Cloth's Ball tool and Ball section · Story |
| `straighten` | Settings › Units tab · Story |
| `task_alt` | The experiment banner once finished · Story |
| `texture` | Cloth on the rail · the Fabric section |
| `tune` | The Controls tab · a "More" or unsectioned Controls list |
| `vertical_split` | Chaos' Both view · Collisions' Divider section · Story |
| `video_library` | The Library tab |
| `video_settings` | Capture settings in the player bar · Settings › Capture tab |
| `videocam` | Gravity's Chase |
| `view_column` | Waves' Wall tool · Story |
| `view_in_ar` | The Graphics button · Settings › Graphics tab |
| `visibility` | The Display section in every lab · Details, on a dataset in the Library |
| `warning` | A caution in Insights · Story |
| `water_drop` | Fluid on the rail · Fluid's Pour tool · Story |
| `waves` | Waves' Height view · Story |
| `weight` | Cloth's Weight tool and Weights section · Story |
