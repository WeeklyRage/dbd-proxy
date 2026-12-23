/**
 * Посредник к открытому API реестра юрлиц Таиланда (DBD) — Render, регион Singapore.
 * GET /juristic_person/<13 цифр> с заголовком X-Proxy-Key → ответ реестра как есть.
 * GET /health → "ok" (для проверки Render). Ничего не хранит.
 * Ключ — переменная окружения PROXY_KEY в настройках сервиса Render.
 */
const http = require('http');

const KEY = process.env.PROXY_KEY || '';
const PORT = process.env.PORT || 10000;

http.createServer(async (req, res) => {
	const send = (code, obj) => {
		res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
		res.end(JSON.stringify(obj));
	};
	const path = (req.url || '').split('?')[0];

	if (path === '/health') {
		res.writeHead(200, { 'Content-Type': 'text/plain' });
		return res.end('ok');
	}
	if (!KEY || req.headers['x-proxy-key'] !== KEY) {
		return send(401, { error: 'unauthorized' });
	}
	const m = /^\/juristic_person\/(\d{13})\/?$/.exec(path);
	if (req.method !== 'GET' || !m) {
		return send(400, { error: 'expected GET /juristic_person/<13 digits>' });
	}
	try {
		const r = await fetch('https://openapi.dbd.go.th/api/v1/juristic_person/' + m[1], {
			headers: { Accept: 'application/json' },
			signal: AbortSignal.timeout(12000),
		});
		const body = await r.text();
		res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
		res.end(body);
	} catch (e) {
		send(504, { error: 'dbd_unreachable', message: String((e && e.message) || e) });
	}
}).listen(PORT, () => console.log('dbd-proxy listening on ' + PORT));
