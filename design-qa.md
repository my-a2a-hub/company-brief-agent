# Company Brief homepage review

## Findings and fixes

No open P0, P1, or P2 issues remain.

- **P2 · Cover and sample typography, resolved.** In `first-pass.jpg`, the title ended too far from the folder and “financials” wrapped onto the first line. The company names and revenue figures looked compressed. Optical sizing, tracking, and the 17.15em text measure now preserve the three-line title and the two-line introduction. See `headline.jpg` and `figures.jpg`.
- **P2 · Tablet cover, resolved.** At 768px, `tablet-first-pass.jpg` showed a strip of flat color cutting across the masthead. Cover scaling removed the seam. The intermediate crop in `tablet-crop.jpg` then clipped the imprint. A 25rem minimum cover height and 64% horizontal positioning keep the imprint and tabs legible in `tablet.jpg` and at 737px.
- **P2 · Direct links, resolved.** Reloading a company fragment could scroll to a closed row because the browser had not yet applied the target pseudo-class. The script now reads the fragment by ID on arrival and on hash changes. Both company links opened the corresponding row after a fresh load. See `msft.jpg`.

## Evidence

The visual reference is the selected first design. Local QA files live under `~/.codex/visualizations/2026/11/29/01a2272c-36dd-7ef0-848e-cb5b4f0d0521/brief-folder-qa/`.

- Source image — `~/.codex/generated_images/01a2272c-36dd-7ef0-848e-cb5b4f0d0521/exec-86c49d42-6033-48bd-b2a9-779891241f7a.png`, also saved as `selected.png`.
- Implementation screenshot — `~/.codex/visualizations/2026/11/29/01a2272c-36dd-7ef0-848e-cb5b4f0d0521/brief-folder-qa/desktop.jpg`, captured from `http://127.0.0.1:4100/` at the top of the English page, light theme, both rows collapsed.
- Both images are 1487 × 1058 pixels. The in-app browser used 1487 × 1058 CSS pixels at device scale factor 1. The reference was treated as 1×. The full comparison in `comparison.jpg` scales both to 50%, reference on the left. The 1× crops in `headline.jpg` and `figures.jpg` show the reference on the left and above, respectively.
- Responsive captures at 1× include `tablet.jpg` (768 × 1024), `mobile.jpg` (390 × 844), and `msft.jpg` (320 × 690). `both-open.jpg` shows the desktop comparison state. The desktop mockup did not specify these layouts.

## Visual checks

- **Type.** Source Serif 4 with Georgia and Times New Roman fallbacks sets the 103px headline at weight 665 with 0.87 line height, tight tracking, and a separate italic cut. Labels use an 18px Helvetica Neue, Helvetica, or Arial stack. The 38px figures are lighter than the names. Text stays sharp and unclipped. The ampersand and italic strokes vary slightly from the mockup.
- **Spacing.** The cover ends at 735px. The 80px outer margin, 314 × 62px primary action at y=576, and approximately 102px rows align with the reference. Revenue and margin start at x=720 and x=999. Four-pixel button corners, thin rules, and flat surfaces preserve the hierarchy.
- **Palette.** Navy text and cobalt actions contrast with the warm paper. The image contains the shadows. Focus outlines and hover underlines identify interactive controls.
- **Imagery.** The two WebP images preserve the folder, tabs, buildings, paper clip, and lighting. The original vector brand mark and Bootstrap company icons retain clear edges. No visible compression halos or broken images appeared.
- **Copy.** The headline, actions, fiscal year, tickers, revenues, and margins match the reference. The folder omits the illustrative edition date to avoid suggesting the samples are updated daily.

## Open questions and polish

No unresolved product decisions. The paper below the image has less grain than the original (P3). The review covered the in-app browser. Safari, Firefox, and physical phones were not tested.

## Implementation checklist

- [x] Compare the full page and focused typography and financial rows after the fixes.
- [x] Check phone, tablet, and desktop widths, including both sides of the 736px breakpoint.
- [x] Exercise sample and integration navigation, simultaneous expansion, Enter, Space, direct links, Back to top, and the Copy URL success message.
- [x] Inspect new-tab attributes for financial statements, news, and both Agent Card links. Verify the local Agent Card response.
- [x] Check the browser console for errors and warnings. None appeared in the final checks.

final result: passed
