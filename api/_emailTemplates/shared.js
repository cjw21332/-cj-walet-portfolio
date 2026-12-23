const PORTFOLIO_URL = 'https://cjwalet.is-a.dev';
const GITHUB_URL = 'https://github.com/cjw21332';
const LINKEDIN_URL = process.env.PORTFOLIO_LINKEDIN_URL || '';

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Mail clients drop stylesheets, so every element carries its own styles, backgrounds included (dark modes repaint bare ones).
const FONT = 'font-family:Arial,Helvetica,sans-serif;';
const text = (size, color, extra = '') => `${FONT}font-size:${size}px;line-height:${Math.round(size * 1.55)}px;color:${color};margin:0;${extra}`;
const button = (href, label) => `<a href="${href}" style="display:inline-block;background-color:#1F4FE0;border-radius:6px;color:#FFFFFF;${FONT}font-size:15px;font-weight:bold;line-height:20px;padding:13px 20px;text-decoration:none;">${label}</a>`;
const link = (href, label) => `<a href="${href}" style="background-color:#FFFFFF;color:#1F4FE0;${FONT}font-size:15px;line-height:24px;">${label}</a>`;

function createLayout(title, content) {
    const links = [[PORTFOLIO_URL, 'cjwalet.is-a.dev'], [GITHUB_URL, 'GitHub'], LINKEDIN_URL && [LINKEDIN_URL, 'LinkedIn']]
        .filter(Boolean)
        .map(([href, label]) => `<a href="${href}" style="background-color:#0B1A45;color:#C3D0F0;">${label}</a>`)
        .join(' &nbsp; ');
    return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#EEF3FC;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#EEF3FC;">
        <tr>
            <td align="center" style="background-color:#EEF3FC;padding:28px 12px;">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background-color:#FFFFFF;">
                    <tr><td style="background-color:#0B1A45;padding:30px 32px 26px;border-bottom:5px solid #FFC773;">
                        <h1 style="background-color:#0B1A45;${text(28, '#FFFFFF', 'font-weight:bold;letter-spacing:-0.6px;line-height:32px;')}">${title}</h1>
                    </td></tr>
                    <tr><td style="background-color:#FFFFFF;padding:28px 32px 34px;">${content}</td></tr>
                    <tr><td style="background-color:#0B1A45;padding:20px 32px;">
                        <p style="background-color:#0B1A45;${text(13, '#C3D0F0')}">CJ Walet, web and mobile developer, Quezon City<br>${links}</p>
                    </td></tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

module.exports = { GITHUB_URL, LINKEDIN_URL, PORTFOLIO_URL, button, createLayout, escapeHtml, link, text };
