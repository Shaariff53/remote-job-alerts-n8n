// n8n Code node, mode: Run Once for All Items.
// Input: one item per API page, each with a `jobs` array. Output: one item per matching job.
const settings = $('Settings').first().json;
const words = (text) => text.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
const include = words(settings.includeTitles);
const exclude = words(settings.excludeTitles);
const has = (title, list) =>
  list.some((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(title));

// Links already reported by earlier scheduled runs. n8n saves this only for active workflows.
const memory = $getWorkflowStaticData('global');
const seen = new Set(memory.seen ?? []);
const oldest = Date.now() / 1000 - settings.maxAgeDays * 86400;
const matches = [];

for (const { json } of $input.all()) {
  for (const job of json.jobs ?? []) {
    const title = (job.title ?? '').toLowerCase();
    const url = (job.applicationLink ?? '').split('?')[0];
    if (!url || seen.has(url)) continue;
    if (!has(title, include) || has(title, exclude)) continue;
    if (job.pubDate < oldest) continue;
    seen.add(url);
    matches.push({
      title: job.title,
      company: job.companyName,
      type: job.employmentType,
      salary: job.minSalary ? `${job.currency} ${job.minSalary}-${job.maxSalary} (${job.salaryPeriod})` : 'Not stated',
      posted: new Date(job.pubDate * 1000).toISOString().slice(0, 10),
      url,
    });
  }
}

memory.seen = [...seen].slice(-1000);
return matches.map((json) => ({ json }));
