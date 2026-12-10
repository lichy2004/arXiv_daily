# arXiv Daily

Fetch papers from arXiv every day, review them in Notion, and export saved papers back to GitHub.

## Workflow

```text
arXiv API
  → docs/paper_arxiv.json
  → Notion Papers database
  → Review Papers: Unread / Read / Save
  → Saved Papers: Table / Gallery
  → docs/paper_save.json
```

GitHub owns fetched arXiv metadata. Notion owns review status, notes, manual links, categories, and cover images. `paper_save.json` is a generated export and should not be edited manually.

## Notion structure

The [arXiv Paper](https://app.notion.com/p/3c138e7ccd39802a8afdd62b6e4bdc26) page contains:

- `Papers`: the single underlying data source.
- [Review Papers](https://app.notion.com/p/3c138e7ccd3981ba8e6eeea6d03944d0): a page with the `All Papers` table showing `Paper`, `Category`, `Paper Link`, and `Status`. `Authors` remains in the underlying data source but is hidden from this review view.
- [Saved Papers](https://app.notion.com/p/3c138e7ccd398167be89d00c3f308691): a page with `Table` and `Gallery` views filtered to `Status = Save`.

All three interfaces reference the same records; changing `Status` never creates a duplicate.

Status values:

- `Unread`: waiting for review.
- `Read`: reviewed but not retained.
- `Save`: retained and included in the saved views and GitHub export.

### Add a paper manually

Add both arXiv and non-arXiv papers from `Review Papers`:

1. Create a row and fill `Paper` immediately.
2. Fill `Paper Link`, `Category`, and other useful fields. `Authors` is optional and can be edited from the paper page even though it is hidden from the review table.
3. Use `Unread`, `Read`, or `Save` as needed.
4. For a paper without an arXiv version, leave `Arxiv ID` empty. Do not put a DOI or OpenReview ID in that field.

Manual records are not changed by the arXiv sync. A saved manual paper is exported with a stable `notion:<page-id>` key; an arXiv paper uses its versionless arXiv ID.

## Repository layout

| Path | Purpose |
| --- | --- |
| [`arxiv_daily/`](arxiv_daily/) | Python modules for collection, Notion sync, and saved-paper export |
| [`config/arxiv.json`](config/arxiv.json) | Topic queries, result limits, and archive settings |
| [`config/paper_watchlist.json`](config/paper_watchlist.json) | Required authors and byline aliases |
| [`docs/paper_arxiv.json`](docs/paper_arxiv.json) | Generated arXiv archive |
| [`docs/paper_save.json`](docs/paper_save.json) | Generated export of Notion records marked Save |
| [`.github/workflows/`](.github/workflows/) | Scheduled fetch, sync, and export |
| [`tests/`](tests/) | Standard-library unit tests |

Run the commands from the repository root with Python 3.11 or later. The modules use only the Python standard library.

The [mobile paper reader](https://lichy2004.github.io/arXiv_daily/) is deployed from the separate [`paper-readings` branch](https://github.com/lichy2004/arXiv_daily/tree/paper-readings).

## Configuration

Edit [`config/arxiv.json`](config/arxiv.json).

```json
{
  "output_path": "docs/paper_arxiv.json",
  "max_results_per_category": 25,
  "max_items": 1000,
  "categories": [
    {"name": "Dexterous", "filters": ["dexterous"]},
    {
      "name": "Physical",
      "filters": ["physical"],
      "required_context": ["robot", "robots", "robotic", "robotics"]
    },
    {"name": "RSI", "filters": ["RSI"]}
  ]
}
```

Keyword queries are restricted to arXiv Computer Science categories (`cat:cs.*`). Filters within one category are joined with `OR`. A category with `required_context` must match a filter term and a context term in the title or abstract. The Physical category requires `physical` plus at least one of `robot`, `robots`, `robotic`, or `robotics`. The RSS fallback applies the same constraint and matches whole terms, so `version` does not match `RSI`. A paper matching multiple categories keeps all matching category names.

Maintain required authors in [`config/paper_watchlist.json`](config/paper_watchlist.json). Each key is the display name and each value lists verified byline spellings. The daily arXiv job searches these names independently of keyword and subject filters, using a rolling 14-day UTC window. It keeps papers with a matching byline, deduplicates by arXiv ID, and gives recent matches priority when trimming the archive. A paper found only by author gets no topic category. New arXiv records follow the usual Notion review status.

The fetcher waits three seconds between category requests. Server errors and network timeouts are retried up to four times. RSS requests also retry on HTTP 429. Retries use `Retry-After` when present or exponential backoff (10, 20, 40, 80 seconds), with a minimum wait of three seconds.

HTTP failures log the request URL, UTC time, selected response headers, and the first 2000 bytes of the response body. If the query endpoint returns HTTP 406 or HTTP 429, the fetcher stops querying that endpoint, switches to arXiv's official Computer Science RSS feed, and applies keyword and required-author matching locally. The feed is downloaded only once per run and reused. This fallback covers the current Computer Science feed rather than the API's full lookback window and subject coverage. Other persistent failures still fail the workflow and leave the existing archive unchanged.

## Local commands

Fetch papers:

```bash
python -m arxiv_daily.fetch_arxiv
```

Preview or run the Notion sync:

```bash
NOTION_TOKEN=secret_xxx python -m arxiv_daily.sync_to_notion --dry-run
NOTION_TOKEN=secret_xxx python -m arxiv_daily.sync_to_notion
```

Export saved papers:

```bash
NOTION_TOKEN=secret_xxx python -m arxiv_daily.export_notion_saved
```

Run tests:

```bash
python -m unittest discover -s tests -v
```

## GitHub Actions

- `Run arXiv Papers Daily`: runs at 00:00 UTC, commits `paper_arxiv.json`, then syncs it to Notion.
- `Export Saved Notion Papers`: runs at 00:30 UTC and can be triggered manually; it commits `paper_save.json` only when content changes.

If a daily run fetches and commits papers but later fails during Notion sync, rerun `Run arXiv Papers Daily` manually with `sync_only = true`. This reuses the committed archive without sending duplicate requests to arXiv.

Required setup:

1. Create a Notion internal integration with read, insert, and update content access.
2. Share the `Papers` database with the integration.
3. Add its token as the repository Actions secret `NOTION_TOKEN`.
4. Give GitHub Actions read/write repository permission.

The data source ID is already configured in both workflows. Never commit the Notion token or expose it in client-side code.

## Synchronization rules

- arXiv IDs are normalized without version suffixes and used for deduplication.
- New fetched papers start as `Unread`.
- Fetched title, authors, paper link, and date may be refreshed. Abstracts are not stored in `paper_arxiv.json`.
- `Status`, `Category`, `Notes`, and `Cover Image` are never overwritten after creation.
- `Web Link` and `Code Link` are filled only when the Notion field is empty.
- Transient Notion rate limits, server errors, network errors, and request timeouts are retried automatically.
- Manual records with an empty `Arxiv ID` are ignored by the arXiv sync.
- `Read` changes stay in Notion. `Save` records are exported on the next saved-paper workflow run.
