# Remote Job Alerts (n8n)

An n8n workflow that searches the public [Himalayas](https://himalayas.app) job API for remote roles open to your country, filters them, removes duplicates and builds a short Markdown digest. It needs no API key.

```mermaid
flowchart LR
    A[Run manually] --> C[Settings]
    B[Every morning] --> C
    C --> D[One item per search]
    D --> E[Search Himalayas]
    E --> F[Filter and remove duplicates]
    F --> G[Build digest]
```

## Use it

1. In n8n, create a workflow and choose **Import from File**, then select `workflow.json`.
2. Edit the **Settings** node.
3. Select **Execute workflow**. The digest is in the output of the last node.

| Setting | Purpose | Default |
|---|---|---|
| `country` | ISO country code the job must be open to | `PK` |
| `searches` | Comma-separated search terms | `python,data scientist,machine learning` |
| `includeTitles` | A title must contain one of these words | `data,python,machine learning,...` |
| `excludeTitles` | A title must contain none of these words | `senior,sr,staff,...` |
| `maxAgeDays` | Ignore older postings | `14` |

To receive the digest, connect an email, Slack or Telegram node after **Build digest** and use `{{ $json.digest }}` as the message. The daily trigger runs at 08:00 once you activate the workflow.

## How it works

- Requests go out one at a time, a second apart, with up to three attempts each.
- Titles are matched on whole words, so `ai` does not match "Maintenance".
- An active workflow remembers the last 1,000 links, so a job is reported once. Manual runs do not save this memory, which is how n8n treats workflow static data.
- When nothing matches, the workflow stops before the digest and sends nothing.

## Development

The Code node scripts live in `code/`. `build.js` puts them into `workflow.json`, and the tests run the same files.

```bash
node build.js
node --test
```

## Limitations

- It reads the first page of results (20 jobs) for each search.
- It filters on titles only, so check the experience and eligibility rules in each posting.
- Country eligibility comes from the job board. Confirm it with the employer.

## License

[MIT](LICENSE)
