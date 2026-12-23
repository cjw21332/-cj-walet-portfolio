const { GITHUB_URL, PORTFOLIO_URL, createLayout, link, text } = require('./shared');

function createClientAutoReply() {
    return {
        subject: 'Your message to CJ Walet arrived',
        plain: `Hi,\n\nThanks for writing. Your message arrived, and I'll reply within a day or two.\n\nIf you'd like to look around in the meantime:\nAll eight projects: ${PORTFOLIO_URL}/work/\nMy code: ${GITHUB_URL}\n\nCJ Walet`,
        html: createLayout('Your message arrived', `
            <p style="background-color:#FFFFFF;${text(16, '#0C1A3E')}">Hi,</p>
            <p style="background-color:#FFFFFF;${text(16, '#0C1A3E', 'margin-top:14px;')}">Thanks for writing. I’ll reply within a day or two.</p>
            <p style="background-color:#FFFFFF;${text(16, '#0C1A3E', 'margin-top:14px;')}">If you’d like to look around in the meantime:</p>
            <p style="background-color:#FFFFFF;${text(16, '#0C1A3E', 'margin-top:6px;')}">${link(`${PORTFOLIO_URL}/work/`, 'All eight projects, with their code explained')}<br>${link(GITHUB_URL, 'Everything on GitHub')}</p>
            <p style="background-color:#FFFFFF;${text(16, '#0C1A3E', 'margin-top:22px;')}">CJ Walet</p>`)
    };
}

module.exports = { createClientAutoReply };
