# Scripture reference and repair (Phases 1–2)

Scribe prefers existing `Bible_VerseText_Wide.WEBU` Scripture. Missing or
conflicting Scripture can be resolved temporarily against the bundled, exact
publisher text, then existing ESV, CSB, AMP or MSG columns if necessary.
Labels accompany non-SharePoint-WEBU text in the study context and quotation.
The application must not invent Scripture to fill a gap.

## Provenance

- World English Bible Updated, American English, eBible.org ID `engwebu`.
- Publisher release: 2026-12-25 (archive timestamp).
- Publisher edition and public-domain terms:
  https://ebible.org/details.php?id=engwebu
- Original archive: https://ebible.org/Scriptures/engwebu_vpl.zip
- SHA-256 of original ZIP:
  `5efe75ab4c72f3888890ed20c49c21b7a378d7ebe2a3a020c346e874581e42d2`
- Source within archive: `engwebu_vpl.txt` (publisher's verse-per-line text).
- 66 canonical Protestant books, 1,189 chapters, 31,103 publisher verse keys
  (including five keys with no publisher text). The deuterocanonical records
  are not included. Verse numbering is from the publisher, not guessed.
- Eleven gzip JSON files, grouped by six canonical book numbers. The text
  after each source verse reference is stored without editorial changes.
  `reliability.js` includes chapter coverage and SHA-256 checksums for both
  compressed and uncompressed representations.
- The World English Bible is public domain; its name identifies the
  publisher's unmodified text, not alternate translations.

## Behavior and safety

The reference is lazy-loaded by book group, on the same origin as Scribe.
A supported HTTPS browser verifies checksums before using publisher text.
If the reference cannot be downloaded or verified, SharePoint remains the
primary source and existing alternate translations can be used with labels.
Missing chapter context no longer blocks a valid individual verse study.
Chapter generation is blocked if required Scripture is unavailable, including
missing verses at the end of a chapter. Publisher omission keys are distinct
from missing source data; selected omitted verses require actual available
text from another translation.

The **Scripture data quality** panel shows reviewed publisher proposals.
Temporary use never writes Scripture to SharePoint. A repair is only eligible
for an existing unique row with an actually blank WEBU field, an exact
publisher quotation, and nearby matching WEBU text without nearby wording
conflicts. User approval is required. The app re-reads the chapter, rechecks
eligibility, gets the exact row by ID, checks BookNum/Chapter/Verse and the
blank field again, then patches only the WEBU field using the current item
ETag. Missing rows, duplicate rows, nonempty fields and unconfirmed edition
alignment require manual review. A repaired chapter refresh does not replace
study editor text, Resources records, other translations or Q&A history.
The app clears cached hover results for the repaired chapter.

No full-library bulk repair is included. That is a separate Phase 3.
No changes to Gemini settings, SharePoint schema, or Power Apps are required.

## Regression tests

```sh
node tests/scripture-reliability.test.cjs
```

For browser validation using a mocked Graph backend, install Playwright and
a compatible Chromium browser, then run
`node tests/scripture-workspace.test.cjs` (set `CHROMIUM_PATH` if needed).
The integration test does not access any live M365 account.
