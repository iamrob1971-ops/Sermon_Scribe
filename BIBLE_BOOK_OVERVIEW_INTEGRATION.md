# Bible Book Overview integration with Power Apps

This feature adds an isolated `Bible_Books.BookTheme` Graph target for the existing **Devotional** mode. It does **not** reuse the `Resources` devotional pipeline or the `Devotional_Topics` sermon pipeline.

## Power Apps entry point

On `BibleReading`, retain `Bookiconinfo.OnSelect` and `ContainerBooktheme`. Add an **AI Book Overview** button to the existing book theme editor and a new selection modal resembling `cntLaunchScribeModal` from the Welcome Page. The selected book record supplies **`cmbBook.Selected.ID`**, not `BookNum`, as `itemId`.

Example Power Apps launch:

```powerfx
Launch(
    "https://iamrob1971-ops.github.io/Sermon_Scribe/",
    {
        mode: "devotional",
        targetList: "Bible_Books",
        itemId: Text(cmbBook.Selected.ID),
        bookNum: Text(cmbBook.Selected.BookNum),
        bookName: cmbBook.Selected.BookName,
        presetId: Coalesce(varSelectedBibleInstructionRecord.Title, "bible-book-overview"),
        autoRun: "1",
        autoClose: "1"
    },
    LaunchTarget.New
)
```

Manual: omit `autoRun` and `autoClose`. Research/Ask: use `openChat:"1"` and `chatQ:<question>` instead of `autoRun`.

After a save, Power Apps should `Refresh(Bible_Books)`, re-read `BookTheme` by `ID`, and `Reset(RichTextBooktheme)`; existing `cmbBook.OnChange` is not sufficient to pick up a save made in another tab.

## SharePoint AI_Instructions preset

- `Title`: `bible-book-overview`
- `Instruction_Title`: `Bible Book Overview + Chapter Guide`
- `App_Theme`: `Devotional`
- `IsActive`: Yes
- `Slot_Default`: blank
- `AI Instructions`: study-ready Reformed Bible-book overview, sectioned thematic summary and chapter-by-chapter guide.

The same instruction text is bundled as a fallback `BUILTIN_PRESETS['bible-book-overview']` in `index.html`, so new launch links continue to work before the SharePoint preset row is added. SharePoint overrides it when the same `Title` exists.

## Graph behavior

1. Verify `itemId` as a positive integer and GET `Bible_Books/items/{id}?expand=fields`.
2. Compare the incoming `bookNum` against `fields.BookNum`, when passed.
3. Load `BookName`, `ChapterCount`, and existing `BookTheme`. The Scribe input explicitly discloses that the full Scripture text has not been fetched.
4. Auto-run generates and PATCHes **only `{BookTheme: html}`** to `Bible_Books/items/{id}/fields`.
5. Manual generation/edit uses the same scoped PATCH, with a replacement confirmation if the field is nonempty.
6. Interactive Chat reads the book context; its explicit **Save Answer to BookTheme** and **Save Thread to BookTheme** buttons use the same guarded PATCH.
7. The standard devotional `Resources` chat-history save is suppressed for book-overview links to prevent writing a Bible book ID to the wrong list.

## Operational notes

- Auto-Run is a **replacement**, equivalent in scope to the existing `RichTextBooktheme` editor; choose it only when replacing the existing overview is intended.
- Manual and Q&A saves require explicit user confirmation when the existing `BookTheme` is populated.
- The first version uses Bible book metadata and any existing overview as source context, **not** a complete Graph download of every chapter. Use Manual mode to add pasted Scripture for a more tightly grounded textual analysis.
- Before save, the selected book must be successfully loaded and verified via Microsoft Graph.
- Microsoft login may require an explicit sign-in or retry if the browser blocks popups. Failure to authenticate or generate does not overwrite `BookTheme`.

## Validation

- JavaScript inline scripts syntax-checked after editing.
- Graph write targets isolated to `Bible_Books.BookTheme`.
- The original sermon and devotional save code is left in place.
- Browser-based Microsoft Graph, Gemini and Power Apps integration tests remain necessary before merging.
