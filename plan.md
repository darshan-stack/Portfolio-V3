# Portfolio UI Redesign Plan

## Goal and implementation approach

Redesign the existing portfolio as a clean, minimalist black-and-white website while preserving the project's current fonts and existing routes. Keep the current Next.js 15 App Router, Tailwind CSS 4, React components, and installed dependencies; do not add packages or replace the font setup. Make the shared layout responsible for site-wide width, navigation, and footer. Recompose the homepage around a clearer personal introduction followed by the most useful work and profile sections; remove empty/redundant homepage blocks without deleting their existing route pages or source components. Restyle shared navigation, section headings, and project presentation for a consistent monochrome visual system. Use the supplied CV PDF as the local document served by the existing resume route.

## Project structure and responsibilities

- `src/app/layout.tsx`: font loading, theme provider, common page frame, shared navigation and footer.
- `src/app/page.tsx`: landing-page section order and spacing.
- `src/app/globals.css`: monochrome palette, typography tokens, accessible focus treatment, restrained motion and reusable surface styles.
- `src/components/common/Navbar.tsx`, `HeaderThemeToggle.tsx`, `Footer.tsx`, `SectionHeading.tsx`, `Container.tsx`: shared site chrome, an accessible theme toggle using the existing `next-themes` provider, and spacing primitives.
- `src/components/landing/*`: existing portfolio content modules, reused without rewriting their data.
- `src/components/projects/*`: existing featured project cards and list behavior; update card presentation as needed to fit the new palette.
- `src/config/*`: current copy, links, and portfolio data; the resume configuration points to the local supplied PDF.
- `src/data/projects/*.mdx`: case-study content and frontmatter loaded by the existing `/projects/[slug]` detail route.
- `public/DarshanMistari-edgeaicv.pdf`: the user-supplied CV, served by the existing Resume page.

## Design

- **Design Movement:** Swiss editorial minimalism, tuned to the existing technical/monospace identity.
- **Core Principles:** Clear typographic hierarchy; generous but intentional whitespace; thin rules instead of heavy card chrome; monochrome contrast with no decorative color accents.
- **Color Philosophy:** White canvas and near-black text establish a calm, legible reading surface. Grays are reserved for metadata, dividers, and secondary copy; black is used selectively for emphasis and controls.
- **Layout Paradigm:** A wide, left-aligned editorial page with a compact sticky header, a clear introduction, and vertically ordered content sections separated by whitespace and fine rules; avoid a crowded card dashboard.
- **Signature Elements:** Small uppercase section labels with tracking; one-pixel horizontal dividers; understated monochrome link arrows/hover underlines.
- **Interaction Philosophy:** Navigation remains direct and keyboard accessible; the shared header exposes a light/dark toggle; hover/focus states use contrast, underlines, and subtle movement only.
- **Animation:** Preserve existing content interactions, but avoid adding motion. Existing global smooth scrolling remains; new/adjusted transitions should be short and subtle, with reduced-motion respected.
- **Typography System:** Preserve the project's current font assignments: Geist Mono for body/UI, Newsreader for editorial headings, and Orbitron for existing branded accents. Do not introduce or substitute fonts.
- **Brand Essence:** A practical portfolio for an ML and robotics developer, focused on work and technical interests; thoughtful, precise, direct.
- **Brand Voice:** Keep the existing copy, labels, and calls to action. Use clear, compact section titles and plain-language navigation; examples: “Selected work” and “Explore all projects”.
- **Wordmark & Logo:** Retain the existing configured logo asset in the header, paired with the current name where available; avoid adding a new icon or font treatment.
- **Signature Brand Color:** None beyond black and white; accent identity comes from typography and layout rather than a third color.

## Page structure

Use the existing configured routes as the source of navigation. The homepage will foreground the hero, then feature experience, selected projects, about/skills, open source/community work, GitHub activity, and writing/contact content in a cleaner sequence. Empty or duplicative landing-page modules can be omitted from the homepage while their files and dedicated routes remain untouched. Shared header/footer are applied at the root layout so secondary pages receive the same clean frame. The existing Resume page embeds the user-supplied local PDF through `src/config/Resume.ts`.
