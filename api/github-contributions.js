// GET /api/github-contributions?year=2025  (omit year for the rolling last 12 months, like github.com)
// Response: { username, years, year, total, days: [[date, count, level 0-4], ...] }
const USERNAME = 'cjw21332';
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

function range(year) {
    if (year) return { from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` };
    const to = new Date();
    const from = new Date(to);
    from.setUTCFullYear(from.getUTCFullYear() - 1);
    from.setUTCDate(from.getUTCDate() + 1);
    return { from: from.toISOString(), to: to.toISOString() };
}

async function fromGraphQL(token, year) {
    const { from, to } = range(year);
    const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
      user(login:$login){
        contributionsCollection(from:$from,to:$to){
          contributionYears
          contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount contributionLevel } } }
        }
      }
    }`;
    const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'CJ-Walet-Portfolio' },
        body: JSON.stringify({ query, variables: { login: USERNAME, from, to } })
    });
    const body = await response.json();
    if (!response.ok || body.errors || !body.data?.user) throw new Error(`GitHub GraphQL HTTP ${response.status}`);
    const collection = body.data.user.contributionsCollection;
    const days = collection.contributionCalendar.weeks
        .flatMap(week => week.contributionDays)
        .map(day => [day.date, day.contributionCount, LEVELS[day.contributionLevel] ?? 0]);
    return { years: collection.contributionYears, total: collection.contributionCalendar.totalContributions, days };
}

// No token: public mirror of the profile calendar (includes private counts when the profile shows them).
async function fromPublicMirror(year) {
    const headers = { 'User-Agent': 'CJ-Walet-Portfolio' };
    const [calendar, all] = await Promise.all([
        fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=${year || 'last'}`, { headers }),
        fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}`, { headers })
    ]);
    if (!calendar.ok) throw new Error(`Public contribution API HTTP ${calendar.status}`);
    const body = await calendar.json();
    const days = (body.contributions || []).map(day => [day.date, day.count, day.level]);
    if (!days.length) throw new Error('Public contribution API returned no calendar data.');
    const totals = all.ok ? (await all.json()).total || {} : {};
    const years = Object.keys(totals).map(Number).filter(y => y >= 2024).sort((a, b) => b - a);
    return { years, total: days.reduce((sum, day) => sum + day[1], 0), days };
}

module.exports = async (req, res) => {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });

    const raw = String(req.query?.year || '');
    const year = /^\d{4}$/.test(raw) ? Number(raw) : null;
    if (raw && !year) return res.status(400).json({ error: 'year must be a four-digit year.' });

    try {
        const token = process.env.GITHUB_TOKEN;
        const data = token ? await fromGraphQL(token, year) : await fromPublicMirror(year);
        res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=3600');
        return res.status(200).json({ username: USERNAME, year: year || 'last', ...data });
    } catch (error) {
        console.error('[GitHub] Contribution request failed:', error);
        return res.status(502).json({ error: 'GitHub contributions could not be loaded.' });
    }
};
