# Engineering diagram previews

SVG previews for DIA-001..018. The canonical editable Mermaid sources remain inside the corresponding foundation documents, indexed in [DIAGRAM-INDEX](../foundation/DIAGRAM-INDEX.md). GitHub pages embed these SVG files and expose the original source in collapsible plain-text blocks; they do not invoke the GitHub Mermaid renderer.

- All 18 original Mermaid sources were parsed and rendered locally in Chromium. Source fingerprints were compared against the branch.
- DIA-001 is the original Mermaid SVG export. DIA-002..018 are simplified static vector previews derived from the same source; layout may differ. These previews were structurally checked during generation, not individually visually inspected in GitHub. The underlying diagrams remain draft architecture.
- Maintenance: edit the canonical Mermaid source first, export a fresh SVG using a reviewed and version-pinned Mermaid CLI, inspect it, and update the source and preview in the same PR. Never treat the preview as a separate source of truth. Automate regeneration/validation in M01 after toolchain verification.
