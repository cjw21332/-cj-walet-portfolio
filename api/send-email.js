const { createClientAutoReply } = require('./_emailTemplates/autoReplyClient');
const { createOwnerNotification } = require('./_emailTemplates/notifyOwner');
const { isEmailAddress, sendMail } = require('./_mailer');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Name, Email, and Message are required.' });
    }

    if (typeof body.name !== 'string' || typeof body.email !== 'string' || typeof body.message !== 'string') {
        return res.status(400).json({ error: 'Name, Email, and Message must be text.' });
    }

    const name = body.name.trim();
    const email = body.email.trim();
    const message = body.message.trim();
    if (!name || !email || !message) {
        return res.status(400).json({ error: 'Name, Email, and Message are required.' });
    }

    if (name.length > 100) {
        return res.status(400).json({ error: 'Name must be 100 characters or fewer.' });
    }

    if (!isEmailAddress(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    if (message.length > 2500) {
        return res.status(400).json({ error: 'Message must be 2500 characters or fewer.' });
    }

    if (!body.captchaToken) {
        return res.status(400).json({ error: 'Please complete the captcha before sending your message.' });
    }

    if (typeof body.captchaToken !== 'string' || body.captchaToken.length > 20000) {
        return res.status(400).json({ error: 'Captcha token is invalid. Please try again.' });
    }
    const captchaToken = body.captchaToken.trim();

    const captchaSecret = (
        process.env.HCAPTCHA_SECRET
        || process.env.HCAPTCHA_SECRET_KEY
        || process.env.HCAPTCHA_PRIVATE_KEY
        || ''
    ).trim();
    if (!captchaSecret) {
        console.error('hCaptcha verification is not configured.');
        return res.status(500).json({ error: 'Captcha verification is not configured.' });
    }

    try {
        const captchaResponse = await fetch('https://api.hcaptcha.com/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                secret: captchaSecret,
                response: captchaToken
            })
        });
        const captchaResult = await captchaResponse.json();
        if (!captchaResponse.ok || !captchaResult.success) {
            console.warn('hCaptcha rejected contact form submission:', captchaResult['error-codes'] || 'unknown error');
            return res.status(403).json({ error: 'Captcha verification failed. Please try again.' });
        }
    } catch (error) {
        console.error('hCaptcha verification request failed:', error);
        return res.status(502).json({ error: 'Captcha verification is temporarily unavailable.' });
    }

    const fromEmail = process.env.MAILEROO_FROM_EMAIL;
    if (!fromEmail) {
        return res.status(500).json({ error: 'Mail service is not configured.' });
    }

    const timestamp = new Date().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Manila'
    });
    const ownerEmail = 'waletcharlesjames3@gmail.com';
    const commonMail = {
        from: {
            address: fromEmail,
            display_name: 'CJ Walet'
        }
    };
    const notify = createOwnerNotification({ name, email, message, timestamp });
    const autoReply = createClientAutoReply();

    try {
        await sendMail({
            ...commonMail,
            to: [{ address: ownerEmail, display_name: 'Charles James Walet' }],
            reply_to: { address: email },
            ...notify
        });
        // The message has arrived, so a mistyped visitor address must not turn into an error (and a duplicate).
        // Nothing the visitor typed goes into this mail: the address might not be theirs.
        await sendMail({ ...commonMail, to: [{ address: email }], ...autoReply })
            .catch(error => console.error('Auto-reply was not delivered:', error));

        return res.status(200).json({ success: true, message: 'Message sent successfully.' });
    } catch (error) {
        console.error('Maileroo delivery failed:', error);
        return res.status(502).json({ error: 'The message could not be sent.' });
    }
};
