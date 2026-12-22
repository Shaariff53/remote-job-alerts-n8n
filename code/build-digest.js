// n8n Code node, mode: Run Once for All Items. Turns the matches into one Markdown message.
const jobs = $input.all().map((item) => item.json).sort((a, b) => b.posted.localeCompare(a.posted));
const lines = jobs.map((j) => `- **${j.title}**, ${j.company} (${j.type}, ${j.salary}, posted ${j.posted})\n  ${j.url}`);
return [{ json: { count: jobs.length, digest: `## ${jobs.length} new remote jobs\n\n${lines.join('\n')}` } }];
