// Assembles workflow.json from the scripts in code/, so the tests and n8n run the same code.
const fs = require('fs');
const read = (f) => fs.readFileSync(`${__dirname}/code/${f}`, 'utf8');
const node = (id, name, type, typeVersion, x, y, parameters, extra = {}) =>
  ({ parameters, id, name, type: `n8n-nodes-base.${type}`, typeVersion, position: [x, y], ...extra });
const field = (id, name, value, type = 'string') => ({ id, name, value, type });
const nodes = [
  node('1', 'Run manually', 'manualTrigger', 1, 0, 0, {}),
  node('2', 'Every morning', 'scheduleTrigger', 1.2, 0, 200, { rule: { interval: [{ triggerAtHour: 8 }] } }),
  node('3', 'Settings', 'set', 3.4, 220, 100, { assignments: { assignments: [
    field('a', 'country', 'PK'),
    field('b', 'searches', 'python,data scientist,machine learning'),
    field('c', 'includeTitles', 'data,python,machine learning,ai,software,developer'),
    field('d', 'excludeTitles', 'senior,sr,staff,principal,lead,manager,director,head'),
    field('e', 'maxAgeDays', 14, 'number') ] }, options: {} }),
  node('4', 'One item per search', 'code', 2, 440, 100, { jsCode:
    "const s = $input.first().json;\nreturn s.searches.split(',').map((q) => ({ json: { q: q.trim(), country: s.country } }));" }),
  node('5', 'Search Himalayas', 'httpRequest', 4.2, 660, 100, {
    url: 'https://himalayas.app/jobs/api/search', sendQuery: true,
    queryParameters: { parameters: [
      { name: 'q', value: '={{ $json.q }}' }, { name: 'country', value: '={{ $json.country }}' }, { name: 'sort', value: 'recent' } ] },
    options: { timeout: 20000, batching: { batch: { batchSize: 1, batchInterval: 1000 } } } },
    { retryOnFail: true, maxTries: 3, waitBetweenTries: 2000 }),
  node('6', 'Filter and remove duplicates', 'code', 2, 880, 100, { jsCode: read('filter-jobs.js') }),
  node('7', 'Build digest', 'code', 2, 1100, 100, { jsCode: read('build-digest.js') }),
];
const chain = ['Settings', 'One item per search', 'Search Himalayas', 'Filter and remove duplicates', 'Build digest'];
const link = (to) => ({ main: [[{ node: to, type: 'main', index: 0 }]] });
const connections = { 'Run manually': link('Settings'), 'Every morning': link('Settings') };
chain.slice(0, -1).forEach((n, i) => { connections[n] = link(chain[i + 1]); });
fs.writeFileSync(`${__dirname}/workflow.json`, JSON.stringify(
  { id: 'remoteJobAlerts1', name: 'Remote job alerts', nodes, connections, active: false, settings: { executionOrder: 'v1' } }, null, 2) + '\n');
