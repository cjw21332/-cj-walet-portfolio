// node scripts/mailer.test.cjs
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const tls = require('node:tls');

process.env.SMTP_USERNAME = 'smtp-user-name';
process.env.SMTP_PASSWORD = 'smtp-p4ssword-value';
process.env.MAILEROO_FROM_EMAIL = 'from@example.com';
delete process.env.PORTFOLIO_LINKEDIN_URL;

let connections = 0;
let hang = false;
let lastSocket = null;

// Speaks just enough SMTP for sendMail; replies arrive asynchronously like a real socket.
function fakeConnect() {
    connections += 1;
    const socket = new EventEmitter();
    const reply = (text) => setImmediate(() => socket.emit('data', Buffer.from(text)));
    let step = 0;
    let inData = false;
    let buffer = '';
    socket.written = [];
    socket.end = () => {};
    socket.write = (text) => {
        socket.written.push(text);
        buffer += text;
        if (inData) {
            if (!buffer.endsWith('\r\n.\r\n')) return true;
            inData = false;
            buffer = '';
            reply('250 queued\r\n');
            return true;
        }
        const line = buffer.trim();
        buffer = '';
        if (line.startsWith('EHLO')) reply('250-mail\r\n250 AUTH LOGIN\r\n');
        else if (line === 'AUTH LOGIN') reply('334 VXNlcm5hbWU6\r\n');
        else if (step === 0 && !/^[A-Z]+[ :]/.test(line)) { step = 1; reply('334 UGFzc3dvcmQ6\r\n'); }
        else if (step === 1 && !/^[A-Z]+[ :]/.test(line)) { step = 2; reply('235 ok\r\n'); }
        else if (line.startsWith('MAIL FROM') || line.startsWith('RCPT TO')) reply('250 ok\r\n');
        else if (line === 'DATA') { inData = true; reply('354 go\r\n'); }
        else if (line === 'QUIT') reply('221 bye\r\n');
        return true;
    };
    lastSocket = socket;
    if (!hang) reply('220 hello\r\n');
    return socket;
}
tls.connect = fakeConnect;

const logs = [];
for (const level of ['info', 'warn', 'error', 'log']) {
    console[level] = (...args) => logs.push(args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
}

const { sendMail, isEmailAddress } = require('../api/_mailer');

const mail = (to) => ({
    from: { address: 'from@example.com', display_name: 'Sender' },
    to: [{ address: to }],
    subject: 'Hi',
    html: '<p>x</p>',
    plain: 'x'
});

async function main() {
    assert.equal(isEmailAddress('a@b.co'), true);
    for (const bad of ['a@b', 'a b@c.d', 'a@b.c\r\n', '<a@b.c>', 'a,b@c.d', 'a@b..c', 'a@.b.c', 'a"@b.c', 'a@[1.2].c', 42, `${'a'.repeat(250)}@b.co`]) {
        assert.equal(isEmailAddress(bad), false, String(bad));
    }

    assert.equal(await sendMail(mail('to@example.com')), true);
    assert.equal(connections, 1);
    const output = logs.join('\n');
    for (const secret of ['smtp-user-name', 'smtp-p4ssword-value', Buffer.from('smtp-user-name').toString('base64'), Buffer.from('smtp-p4ssword-value').toString('base64')]) {
        assert.ok(!output.includes(secret), `leaked ${secret}`);
    }
    assert.equal(lastSocket.listenerCount('data') + lastSocket.listenerCount('close'), 0);

    await assert.rejects(sendMail(mail('a@b.co>\r\nRCPT TO:<x@y.z')), /Invalid email address/);
    assert.equal(connections, 1);

    hang = true;
    process.env.SMTP_TIMEOUT_MS = '50';
    await assert.rejects(sendMail(mail('to@example.com')), /did not respond/);
    assert.equal(connections, 2);
    assert.equal(lastSocket.listenerCount('data') + lastSocket.listenerCount('close'), 0);
    delete process.env.SMTP_TIMEOUT_MS;

    const closing = sendMail(mail('to@example.com'));
    setImmediate(() => lastSocket.emit('close'));
    await assert.rejects(closing, /closed unexpectedly/);
    hang = false;

    // send-email: every bad body is a 400 and never reaches the captcha call
    let fetchCalls = 0;
    global.fetch = async () => { fetchCalls += 1; throw new Error('network'); };
    const handler = require('../api/send-email');
    const good = { name: 'Ann', email: 'ann@example.com', message: 'Hello', captchaToken: 'tok' };
    const cases = [
        undefined,
        { ...good, email: { a: 1 } },
        { ...good, email: 'a@b.co\r\nRCPT TO:<x@y.z>' },
        { ...good, name: 'n'.repeat(101) },
        { ...good, message: 'm'.repeat(2501) },
        { ...good, captchaToken: undefined }
    ];
    for (const body of cases) {
        const res = { code: 0, status(c) { this.code = c; return this; }, json(p) { this.payload = p; return this; }, setHeader() {} };
        await handler({ method: 'POST', body }, res);
        assert.equal(res.code, 400, JSON.stringify(body));
    }
    assert.equal(fetchCalls, 0);

    // a good message: the owner's copy decides the answer, and the visitor's text never reaches the address they typed
    process.env.HCAPTCHA_SECRET = 'test';
    global.fetch = async () => ({ ok: true, json: async () => ({ success: true }) });
    const send = async (body) => {
        const res = { code: 0, status(c) { this.code = c; return this; }, json(p) { this.payload = p; return this; }, setHeader() {} };
        await handler({ method: 'POST', body }, res);
        return res.code;
    };
    const mails = [];
    const connect = tls.connect;
    tls.connect = () => { const socket = connect(); mails.push(socket); return socket; };
    assert.equal(await send({ ...good, name: 'Account locked, visit evil-site.com/x' }), 200);
    assert.equal(mails.length, 2);
    const decoded = mails.map(m => m.written.join('') + m.written.join('').split(/\r\n\r\n/).map(p => Buffer.from(p, 'base64').toString()).join(''));
    assert.ok(decoded[0].includes('evil-site.com') && !decoded[1].includes('evil-site.com'));
    let nth = 0;
    tls.connect = () => { const socket = connect(); if (++nth === 2) setImmediate(() => socket.emit('close')); return socket; };
    assert.equal(await send(good), 200); // only the auto-reply failed
    nth = 1;
    assert.equal(await send(good), 502); // the owner's copy failed
    tls.connect = connect;

    // templates
    const load = () => {
        for (const key of Object.keys(require.cache)) if (key.includes('emailTemplates')) delete require.cache[key];
        const { createClientAutoReply } = require('../api/_emailTemplates/autoReplyClient');
        const { createOwnerNotification } = require('../api/_emailTemplates/notifyOwner');
        const emails = [createClientAutoReply(), createOwnerNotification({ name: 'Ann', email: 'ann@example.com', message: 'Hi', timestamp: 'now' })];
        return emails.flatMap(e => [e.plain, e.html]).join('\n');
    };
    let text = load();
    assert.ok(!/vercel\.app/.test(text));
    assert.ok(!/linkedin/i.test(text));
    process.env.PORTFOLIO_LINKEDIN_URL = 'https://www.linkedin.com/in/someone';
    text = load();
    assert.ok(!/vercel\.app/.test(text));
    assert.ok(text.includes('https://www.linkedin.com/in/someone'));

    process.stdout.write('mailer ok\n');
}

main().catch((error) => {
    process.stderr.write(`${error.stack}\n`);
    process.exit(1);
});
