const crypto = require('crypto');
const fs = require('fs/promises');
const http = require('http');
const path = require('path');
const { URL } = require('url');

const port = Number(process.env.PORT) || 3000;
const publicDir = path.join(__dirname, 'School Web');
const dataDir = path.join(__dirname, 'data');
const enquiriesFile = path.join(dataDir, 'admission-enquiries.jsonl');

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function cleanText(value) {
  return String(value || '').trim();
}

function validateAdmissionEnquiry(body) {
  const enquiry = {
    firstName: cleanText(body.firstName),
    lastName: cleanText(body.lastName),
    mobile: cleanText(body.mobile),
    email: cleanText(body.email).toLowerCase(),
    program: cleanText(body.program),
    privacyAccepted: Boolean(body.privacyAccepted),
  };

  const errors = [];
  if (!enquiry.firstName) errors.push('First name is required.');
  if (!enquiry.lastName) errors.push('Last name is required.');
  if (!/^[0-9+\-\s()]{8,20}$/.test(enquiry.mobile)) errors.push('Valid mobile number is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email)) errors.push('Valid email is required.');
  if (!enquiry.program) errors.push('Program is required.');
  if (!enquiry.privacyAccepted) errors.push('Privacy policy acceptance is required.');

  return { enquiry, errors };
}

async function readRequestBody(req) {
  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > 20 * 1024) {
      throw new Error('Request body too large.');
    }
    chunks.push(chunk);
  }

  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function handleAdmission(req, res) {
  let body;

  try {
    body = await readRequestBody(req);
  } catch (error) {
    return sendJson(res, 400, { ok: false, errors: ['Invalid JSON request body.'] });
  }

  const { enquiry, errors } = validateAdmissionEnquiry(body);
  if (errors.length) {
    return sendJson(res, 400, { ok: false, errors });
  }

  const savedEnquiry = {
    ...enquiry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  await fs.mkdir(dataDir, { recursive: true });
  await fs.appendFile(enquiriesFile, `${JSON.stringify(savedEnquiry)}\n`, 'utf8');

  sendJson(res, 201, {
    ok: true,
    message: 'Admission enquiry received.',
    id: savedEnquiry.id,
  });
}

async function serveStatic(req, res, pathname) {
  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const decodedPath = decodeURIComponent(requestedPath);
  const filePath = path.normalize(path.join(publicDir, decodedPath));

  if (!filePath.startsWith(publicDir)) {
    return sendJson(res, 403, { ok: false, error: 'Forbidden' });
  }

  try {
    const file = await fs.readFile(filePath);
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(file);
  } catch (error) {
    sendJson(res, 404, { ok: false, error: 'Not found' });
  }
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, service: 'genius-kids-public-school' });
    }

    if (req.method === 'POST' && pathname === '/api/admissions') {
      return await handleAdmission(req, res);
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      return await serveStatic(req, res, pathname);
    }

    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { ok: false, error: 'Internal server error' });
  }
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
