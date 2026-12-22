const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const load = (f) => new Function('$', '$input', '$getWorkflowStaticData', fs.readFileSync(`${__dirname}/../code/${f}`, 'utf8'));
const settings = { includeTitles: 'data, ai, python', excludeTitles: 'senior,lead', maxAgeDays: 14 };
const now = Math.floor(Date.now() / 1000);
const job = (title, extra = {}) => ({ title, companyName: 'Acme', employmentType: 'Intern', pubDate: now, applicationLink: `https://x.test/${encodeURIComponent(title)}?utm=1`, ...extra });
const filter = (pages, memory = {}) =>
  load('filter-jobs.js')(() => ({ first: () => ({ json: settings }) }), { all: () => pages.map((jobs) => ({ json: { jobs } })) }, () => memory).map((i) => i.json);

test('keeps matching titles and drops excluded ones', () => {
  assert.deepEqual(filter([[job('Data Analyst'), job('Senior Data Analyst'), job('Nurse')]]).map((j) => j.title), ['Data Analyst']);
});
test('matches whole words only', () => assert.equal(filter([[job('Maintenance Engineer')]]).length, 0));
test('reports a job found by two searches once', () => assert.equal(filter([[job('AI Intern')], [job('AI Intern')]]).length, 1));
test('skips jobs reported by an earlier run', () => {
  const memory = {};
  assert.equal(filter([[job('AI Intern')]], memory).length, 1);
  assert.equal(filter([[job('AI Intern')]], memory).length, 0);
});
test('drops old postings and tolerates an empty response', () => {
  assert.equal(filter([[job('AI Intern', { pubDate: now - 15 * 86400 })]]).length, 0);
  assert.equal(load('filter-jobs.js')(() => ({ first: () => ({ json: settings }) }), { all: () => [{ json: {} }] }, () => ({})).length, 0);
});
test('digest lists every job, newest first', () => {
  const items = [{ json: { title: 'Old', posted: '2026-12-01' } }, { json: { title: 'New', posted: '2026-12-20' } }];
  const [{ json }] = load('build-digest.js')(null, { all: () => items });
  assert.equal(json.count, 2);
  assert.ok(json.digest.indexOf('New') < json.digest.indexOf('Old'));
});
test('workflow.json contains the current scripts', () => {
  const wf = JSON.parse(fs.readFileSync(`${__dirname}/../workflow.json`, 'utf8'));
  const code = wf.nodes.map((n) => n.parameters.jsCode);
  for (const f of ['filter-jobs.js', 'build-digest.js']) assert.ok(code.includes(fs.readFileSync(`${__dirname}/../code/${f}`, 'utf8')));
});
