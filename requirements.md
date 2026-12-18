# OmniMate Requirements

## Experience
- Deliver a responsive, premium, atmospheric iOS-inspired application named OmniMate with tagline “Care, connected.”
- The six always-available destinations are Today, Records, Scan, Companion, Timeline and Journal.
- Use warm ivory, sage, blush, terracotta and forest tones, editorial serif headings, translucent glass surfaces, soft ambient texture, clearly visible motion and readable contrast.
- Animate the background continuously with soft drifting color fields by default; avoid decorative dots and drawn background lines, and provide a saved in-app control to pause or resume the movement.
- Provide a spacious two-column Today dashboard on desktop and a compact one-column/mobile layout with fixed bottom navigation.

## Functional behavior
- Today displays upcoming appointment, medications, wellbeing mood selection, journey overview, and recent documents with actionable empty states.
- Records support upload, search, category filters, open/download, extracted text view and delete.
- Scan accepts PDFs and common images, extracts selectable PDF text with page references, reports processing/errors, and shows source excerpts. It distinguishes Found in report, Not reported, Unclear, Not applicable and Needs review; absence is never a negative finding. Image-only documents must be identified as requiring OCR when no text can be extracted.
- Companion has a persistent local conversation, supportive interface, optional explicit provider configuration, actual provider requests when configured, and clear errors if unavailable. It does not claim feelings, therapy, diagnosis or emergency coverage.
- Timeline supports create, edit, delete, and chronological view of user-entered appointments, tests, medication records and milestones; never invent events.
- Journal supports private local mood/symptom/note/sleep/energy entries, history, and deletion.
- Writing notes provide browser spellcheck/autocorrect plus an explicit Improve grammar action using the configured AI provider; send selected text only after the user clicks, preserve clinical details, and leave edits for review before saving.
- Provide an installable PWA and account screen with sign-in/create-account handoff: installed mobile use returns to OmniMate, while desktop authentication uses the secure browser redirect. Sign-in must not imply that local health records are synced or protected.
- All CRUD and uploaded files persist in browser IndexedDB across reloads; users can clear their local data.

## Privacy and medical boundaries
- Current build is local-first: user entries and file Blobs are stored in the current browser profile only. No patient content is sent to the managed backend by default.
- There is no account or sign-in; records stay in this browser and are not synced, uploaded or encrypted.
- Do not seed real or synthetic patient records as if they belonged to the user.
- AI is not configured by default. Never fabricate AI output or present heuristics as AI. A user may configure an OpenAI-compatible local Ollama endpoint and model; errors remain visible and no credential is stored in the browser.
- Medical disclaimer: “OmniMate provides informational support and helps organise medical records. It does not diagnose medical conditions or replace professional medical advice.”

## Verification
- Verify typecheck, production build, PDF.js wiring, route manifest HTTP response, server readiness, responsive CSS and the key interaction paths by code inspection.
