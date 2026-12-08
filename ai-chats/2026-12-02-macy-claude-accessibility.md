# Accessibility settings: Read aloud and colorblind-friendly colors

- **Date:** 2026-12-02
- **Tool:** Claude (claude.ai, model Claude Opus 5.5)
- **Topic:** An Accessibility menu for the site, with text to speech and keyboard navigation for blind users, and a colorblind mode

---

## User

so were working on this site https://github.com/lizababior/same-but-different for the final project. i was tasked with coding to make the site have an assessibility setting. i wanted to do something that was like text to speech, where someone blind could possibly use the up and down arrows to navigate between sections (first) then buttons of the section. this instruction of using the up down / left and right / all arrows or even wasd can be read allowed when the ttc option is turned on. and then another one for colorblindness. i was thinking we can have some sort of dropdown somewhere that reads accessibility and the options are there, with someway to turn them on and indicate they are on?

## Claude

I'll pull down the repo, see how the site is built, and then add an Accessibility dropdown with a text-to-speech keyboard navigation mode and colorblind options.

### What Claude did

1. Cloned the repo and read the code: the Astro layout, the React components on the Explore page (`Explorer`, `TraitPicker`, `FactCard`, `Avatar`), the styles and the trait data.
2. Installed the packages and ran the tests and the build first, to make sure everything worked before any change.
3. Wrote the new files:
   - `src/components/AccessibilityMenu.astro`: the dropdown button and the panel with two switches.
   - `src/scripts/accessibility.ts`: the Read aloud logic (speech, sections and items, keys) and the saved settings.
   - `src/styles/accessibility.css`: the styles for the menu, the outlines and the caption box.
4. Changed the existing files:
   - `src/layouts/Base.astro`: added the menu to the header, a hidden "Read this page aloud" button (second Tab stop), and the caption box.
   - `Explorer.tsx`, `TraitPicker.tsx`, `FactCard.tsx`: added `data-tts-*` attributes so Read aloud knows the sections and what to say; numbered the skin tones; added a screen reader message for the selected life area.
   - `tokens.css`, `Explorer.css`, `global.css`: colorblind colors, the ≠ sign, the numbers on skin tones, and the header layout on narrow screens.
   - `about.md` and `README.md`: a short "Accessibility" section and a line in the "Where to work" table.
5. Tested in headless Chrome with a script that pressed the keys and recorded what would be spoken. Problems found and fixed:
   - Some sentences ended with two periods.
   - The caption box cut off the last line of text.
   - On phones, the new button pushed the page links into one narrow column, and the menu panel went off the left edge of the screen.
   - A late announcement after a button press could cut off newer speech when keys were pressed quickly.
6. Ran `bun run check`, `bun run test` and `bun run build` again (0 errors, 21 tests passed), and checked that the patch applies to a fresh copy of the repo.
7. Sent a patch file, a zip of the 12 changed files, and two screenshots.

### Claude's answer

I added the Accessibility dropdown with both settings. It builds, the existing tests pass, and I tested it in Chrome. I couldn't push it because your GitHub account isn't linked to this session. Instead, `accessibility-settings.patch` has all the changes; from the repo folder, run `git apply accessibility-settings.patch`. If you'd rather copy files, `accessibility-files.zip` has the 12 changed files.

**The menu:** there's an "Accessibility" button in the header next to the light/dark toggle. A small number on the button shows how many settings are on. Each setting is a switch that shows its state three ways: the knob moves, the track fills in, and it says ON or OFF. Settings are saved in the browser, like the theme choice.

**Read aloud (text to speech):**
- **Moving around:**
  - ↑/↓ or W/S move between sections.
  - ←/→ or A/D move between the buttons in a section.
  - Enter or Space presses the button.
- **Other keys:**
  - H repeats the instructions, and Esc stops speaking.
  - Alt+Shift+R turns Read aloud on or off from any page.
- **When it turns on,** it reads the instructions out loud.
- **What counts as a section:** each trait group is its own section, like "Left person, Race or ethnicity. 7 options. None selected." I didn't make each whole person one section, because that would mean pressing left/right through 31 buttons.
- **After you press a button,** it says the result, like "Black, selected. 5 life areas differ."
- **Fact cards** are read out in full, and Enter opens the source.
- **Other pages** (About, Sources, Gaps) are split into sections at each heading, and the paragraphs are the items.
- **On screen:** a dashed outline marks the current section, a solid outline marks the current button, and a caption box in the bottom left shows what's being said. The captions should help when you demo it.

**Colorblind-friendly colors:**
- The yellow highlight becomes blue. I chose blue because it stays distinct from both black and white for every type of colorblindness.
- Traits that only one person has also get a ≠ sign, and the skin tones are numbered 1–6. That way nothing depends on color alone.

**Things to know:**
- **Speech needs a key press first.** Browsers block speech until you click or press a key on the page. So when Read aloud is already on and you open a new page, it stays silent until the first key press. Then it starts with the page name, like "About page."
- **Finding it with the keyboard:** pressing Tab twice on any page reaches a hidden "Read this page aloud" button. That helps keyboard users turn it on without finding the menu.
- **Screen reader users don't need this mode.** They have their own software, and the site already works with it. I said so on the About page, where I also added a short "Accessibility" section and a line about it to the README.
- **On narrow screens** the header now puts the site name and the two buttons on the first row and the page links below them, so the new button fits.

Your README says the final submission must include copies of AI chats in `ai-chats/`, so remember to add this one.