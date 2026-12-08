# Same But Different

This is an interactive website for CSE 194/291A (Race, Gender & Computing, UC San Diego, Fall 2026). Team Coffee makes it.

You make two people. The two people are the same, but one or two traits are different. Traits are race, gender, age, disability, religion, sexual orientation, class and skin tone. The site compares some areas of life for the two people: college, jobs, pay, loans, health care and AI recognition. Each difference has a fact about a group and a source for that fact. Some groups have no data. The site shows these gaps, because a gap is also a result.

**Status:** in development. The facts are in `data/facts.csv`.

## How to run the site
You need [Bun](https://bun.sh) (`curl -fsSL https://bun.sh/install | bash`) or Node.js 22.

| Task | Bun | npm |
|---|---|---|
| Install | `bun install` | `npm install` |
| Start a local server (http://localhost:4321) | `bun run dev` | `npm run dev` |
| Run the tests | `bun run test` | `npm test` |
| Check the types | `bun run check` | `npm run check` |
| Build the site (also checks the facts) | `bun run build` | `npm run build` |

Live site: https://same-but-different.vercel.app. Each push to `main` deploys the site. If the build fails, the last good version stays online.

## Setup
1. Follow Bun instructions OR click on live link above
2. Select characteristics for "Left person" by clicking on the preferred features. Modifications user is able to make: Skin tone, Race / ethnicity, Gender, Age, Ability, Religion, Sexual orientation, and Class / education. The avatar of the character will change upon most feature changes.
3. Select characteristics for "Right person" by clicking on the preferred features.
4. Between the two built people, there is a menu with different situations: Finishing college, Getting hired, Getting promoted, Equal pay, Getting a loan, Quality health care, and Recognized by AI. One or more of these categories will be bolded. The user can cycle through and click each category to learn about the different statistics the user's created people will experience in the real world. Within each bolded category, there is a fact card along with its direct source as a link at the end. NOTE: some categories do not bold upon character creation - that is due to the fact that real data comes with many gaps, which in itself is a finding!
5. User can play around and create different people with same traits and only one or two differing traits, and learn about the differences people of varying characteristics experience in these life categories.

## Where to work
| You work on | Files |
|---|---|
| Facts | `data/facts.csv`. `data/README.md` gives the columns and the trait tags. |
| Text pages | `src/pages/about.md`, `src/pages/method.md`. Write Markdown. |
| Sources and Gaps pages | `src/pages/sources.astro`, `src/pages/gaps.astro`. The fact file makes the lists. |
| The Explore page | `src/components/` (React) |
| The comparison rule (scoring) | `src/lib/compare.ts` only |
| Traits and life areas | `src/lib/traits.ts` only |
| Colors, font, spacing | `src/styles/tokens.css` |
| Accessibility menu (Read aloud, colorblind-friendly colors) | `src/components/AccessibilityMenu.astro`, `src/scripts/accessibility.ts`, `src/styles/accessibility.css`. The `data-tts-*` attributes on the Explore page tell Read aloud what the sections are (see the top of the script). |
| Fact checks and file formats | `src/data/` |

## Prototype
This screenshot shows the first prototype. The prototype is not online. The live site above replaces it.

![Prototype: two people with different race and skin tone, and the comparison of areas of life](docs/prototype.png)

## Other files
| Path | Contents |
|---|---|
| `docs/specs/codebase-setup.md` | The specification for this codebase. |
| `research/data-sources.md` | Possible sources for each area of life, UCSD data access, data gaps, and a check of the prototype facts. |
| `ai-chats/` | Copies of the conversations with AI tools. The final submission must include them. |

## Team
Liza Babior · Nicholas Adams · Christine Manoukian · Anthony Huynh · Macylene De Leon

## Maintenance
Last update: 2026-12-06. Maintenance plan: update yearly as new data is made available. Contact: Christine Manoukian (see more info below).

## License
Code: MIT (`LICENSE`). Fact data and site text: CC BY 4.0 (`LICENSE-DATA.md`).

## CONTACT
Christine Manoukian
christinemanoukian18@gmail.com

## AI disclosure
AI tools were used to help with research, writing and code. The team reviewed and checked all content and facts. The `ai-chats/` folder has copies of all conversations with AI tools.

## A Note on Why
This project is a surface level overview of the real intersectional disparities that are faced by everyday Americans belonging to marginalized groups. We make no claims of why these disadvantages exist, only that they do exist and it is important to acknowledge them. Rather this tool should encourage us to ask what the causes of such statistics are, why they began, and what we can do. Keeping these facts in mind can help us to make more conscious decisions in how we treat others and engage with our government and bring about a more equitable society.

## Limitations and Accountability

Our dataset aggregates findings from various sources, each using different methodologies, sample sizes, and demographic definitions. While curating these sources, we excluded statistics older than ten years to prevent outdated data from misrepresenting current conditions. However, because existing studies do not measure all groups equally, this recency filter left noticeable holes and uneven empirical coverage, particularly at under-researched intersections involving disability, religion, and sexual orientation. Because measurement blind spots shift burdens onto marginalized groups, we chose to surface these missing statistics explicitly rather than hiding them, treating each data gap as an important finding in itself that shows where institutional research falls short.
