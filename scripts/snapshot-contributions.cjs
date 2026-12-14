// Writes src/data/contributions.json by calling the real API handler (fallback for `vite dev` / API outages).
// Run: GITHUB_TOKEN=$(gh auth token) node scripts/snapshot-contributions.cjs   (works without a token via the public mirror)
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const handler = require('../api/github-contributions.js');

function call(year) {
    return new Promise((resolve, reject) => {
        const res = {
            setHeader() {},
            status(code) { this.code = code; return this; },
            json(body) { this.code === 200 ? resolve(body) : reject(new Error(`${this.code} ${JSON.stringify(body)}`)); }
        };
        handler({ method: 'GET', query: year ? { year: String(year) } : {} }, res);
    });
}

(async () => {
    const last = await call(null);
    const byYear = {};
    for (const year of last.years) {
        const data = await call(year);
        assert(data.days.every(([date]) => date.startsWith(String(year))), `days outside ${year}`);
        assert.strictEqual(data.total, data.days.reduce((s, d) => s + d[1], 0), `total mismatch for ${year}`);
        byYear[year] = { total: data.total, days: data.days };
    }
    const out = { username: last.username, generatedAt: new Date().toISOString(), years: last.years, last: { total: last.total, days: last.days }, byYear };
    fs.writeFileSync(path.join(__dirname, '../src/data/contributions.json'), JSON.stringify(out));
    console.log('years', last.years.join(','), '| last', last.total, '|', Object.entries(byYear).map(([y, d]) => `${y}=${d.total}`).join(' '));
})().catch(error => { console.error(error); process.exit(1); });
