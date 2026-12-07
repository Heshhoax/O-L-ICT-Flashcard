# O/L ICT Revision

A static practice website for the Sri Lankan Grade 10 and Grade 11 English-medium ICT textbooks. It contains 775 flashcards, including 195 worked exercises, across all 15 textbook chapters.

## Run

Extract the ZIP. In the extracted directory, run `python -m http.server 8000` and open `http://localhost:8000/`. The browser loads JavaScript modules and JSON over HTTP.

For GitHub Pages, copy the extracted contents, including `.nojekyll`, into the root of the branch used by Pages. Keep `index.html`, `style.css`, `app.js`, `schedule.js` and the `data` directory together. The website uses relative paths and needs no backend, framework, API credentials or build command.

## Study modes

- **Review** shows due scheduled cards first, followed by unseen cards. After revealing an answer, select Again, Hard, Good or Easy to schedule the next review. Again schedules a retry in 10 minutes. On the first review Hard, Good and Easy schedule 1, 3 or 7 days. Later intervals grow up to a year.
- **Browse** lets you search chapters, questions and answers and open cards in any order.
- **Exam practice** samples from the current filters. Write your answer, reveal the model answer and mark your response. The session summary lists missed questions and their references.

The counters reflect the current filters. **Reviewed** counts cards with a review history. **Due now** counts prior reviews whose scheduled time has arrived. Unseen cards are included in the review queue. Progress is stored in this browser for this site address. Exam sessions are temporary and self-marked.

## Database and checkpoints

| File | Purpose |
| --- | --- |
| `data/flashcards.json` | Website database with IDs, grades, chapters, questions, answers and references |
| `data/flashcards.csv` | Editable database for spreadsheet workflows |
| `data/chapters.json` | Starter chapter index and printed page ranges |
| `data/progress.json` | Batch ledger with page ranges and card counts |
| `data/batches/` | Individual JSON checkpoints using the starter batch boundaries |
| `data/page-audit.csv` | Inventory of all 500 PDF pages with detected headings and direct citation counts |
| `COVERAGE.md` | Chapter coverage, validation and limitations |
