const { button, createLayout, escapeHtml, link, text } = require('./shared');

function createOwnerNotification({ name, email, message, timestamp }) {
    const safeEmail = escapeHtml(email);

    return {
        subject: `New message from ${String(name).replace(/[\r\n]+/g, ' ').trim().slice(0, 100)}`,
        plain: `Name: ${name}\nEmail: ${email}\nSent: ${timestamp}\n\n${message}\n\nReply to this email to answer them directly.`,
        html: createLayout('New message from your site', `
            <p style="background-color:#FFFFFF;${text(18, '#0C1A3E', 'font-weight:bold;')}">${escapeHtml(name)}</p>
            <p style="background-color:#FFFFFF;${text(15, '#4A5A82')}">${link(`mailto:${safeEmail}`, safeEmail)}<br>${escapeHtml(timestamp)}</p>
            <p style="background-color:#F3F6FD;${text(16, '#0C1A3E', 'margin:22px 0 26px;padding:18px 20px;white-space:pre-wrap;')}">${escapeHtml(message)}</p>
            ${button(`mailto:${safeEmail}?subject=${encodeURIComponent('Re: your message to CJ Walet')}`, 'Reply')}`)
    };
}

module.exports = { createOwnerNotification };
