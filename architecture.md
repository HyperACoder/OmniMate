# OmniMate Architecture & Design

## Product and safety boundaries
OmniMate is an editorial, atmospheric cancer-care organizer with Today, Records, Scan, Companion, Timeline and Journal destinations. This build uses browser IndexedDB for local-first persistence (records and original file Blobs stay in the active browser profile). It is not an account system, encrypted medical vault, or authenticated multi-user product; no such security capability is claimed, and the app needs no account, database or platform key to run. Users should use a trusted device and can delete individual or all local data. There is no database and no platform service in this build: the server serves the built app, and every record stays in the browser.

PDF.js extracts selectable PDF text into page-numbered excerpts. Scanned pages/images are retained as files but no OCR engine is configured. Deterministic report review only recognizes explicitly labeled lines and links every match to an exact page excerpt; absent labels are “Not reported,” not negative findings. AI analysis and the Companion are modular: the UI can connect to an OpenAI-compatible local Ollama endpoint from the browser when the user explicitly configures a base URL and model. No API key is stored in browser settings. Providers requiring secrets must be implemented through a server-side adapter before use. The interface never claims an AI reply when the request fails.

## Design
- **Design movement:** iOS Liquid Glass interpreted through quiet editorial wellness design.
- **Core principles:** calm and legible; warm and human; source-transparent; quiet by default.
- **Color philosophy:** warm ivory foundations, deep forest ink and natural sage with limited blush/terracotta accents; emotional softness without clinical blue or alarming contrast.
- **Layout paradigm:** editorial centered canvas with asymmetric card proportions, two-column dashboard on desktop, one-column on small screens, and persistent floating six-destination dock.
- **Signature elements:** dotted paper-like ambient ground; frosted glass cards with fine inner highlights; orbiting sage companion orb.
- **Interaction philosophy:** direct manipulation, visible confirmation, reversible CRUD, source quotes beside extracted values, and honest provider status.
- **Animation:** a visible React canvas continuously drifts soft warm/sage/lavender color pools at 30 fps, without decorative dots or drawn background lines; motion is on by default and a persistent in-app switch pauses/resumes it. Reading content remains steady.
- **Typography system:** a system serif for display headings and the system UI sans for interface/body (nothing fetched from a font CDN); small letter-spaced uppercase labels.
- **Brand essence:** a gentle care organizer for people navigating cancer care; thoughtful, grounded, reassuring.
- **Brand voice:** gentle and direct, never prescriptive. Examples: “Care, connected.” “Your records, in one quieter place.”
- **Wordmark & logo:** custom interlocking O/M monogram drawn as thin forest-green outline.
- **Signature brand color:** deep forest `#465648`.

## Technical structure
React + TypeScript + Vite client served by a small Express server; no database, API router or session layer. `client/src/lib/localStore.ts` owns IndexedDB entities and file Blobs; `client/src/lib/pdfReader.ts` owns PDF.js extraction; `client/src/features/scan/fieldEvidence.ts` maps report keywords to page-linked excerpts without making medical interpretations; `client/src/pages/Home.tsx` composes app screens and interaction flows; `client/src/index.css` owns application tokens and responsive Liquid Glass styling. The field-evidence logic and its tests live together under `client/src/features/scan/`. PDF files are parsed client-side and never uploaded anywhere. Optional Ollama-compatible calls are made only after explicit local provider configuration and are not persisted as credentials. Grammar improvement is a user-clicked provider request for the selected note, with instructions to preserve clinical meaning; users review the returned text before saving.

## Limitations
There is no sign-in and no account: the account screen only explains that records stay on this device, and local health records are neither synced nor encrypted. The app is an installable PWA, not a native App Store/Play Store binary. No AI provider or OCR for image-only documents is configured by default. Browser-local persistence is not a substitute for clinical records storage or professional care. Report interpretation and companion content are informational only.
