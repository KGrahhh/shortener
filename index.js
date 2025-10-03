

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');
const { URL } = require('url');

const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: false })); 
app.use(express.json()); 
app.use('/public', express.static(`${process.cwd()}/public`));

// Serve homepage (optional)
app.get('/', (req, res) => {
res.sendFile(process.cwd() + '/views/index.html');
});

const urlDatabase = new Map();

const reverseLookup = new Map();
let nextId = 1;

function validateAndLookup(userInput, cb) {
let parsed;
try {
parsed = new URL(userInput);
} catch (err) {
return cb(new Error('invalid url'));
}

// Only allow http or https
if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
return cb(new Error('invalid url'));
}

// dns.lookup expects hostname only
const hostname = parsed.hostname;

dns.lookup(hostname, (err) => {
if (err) {
return cb(new Error('invalid url'));
} else {
return cb(null, parsed.href);
}
});
}

app.post('/api/shorturl', (req, res) => {
const submittedUrl = req.body.url || req.body.original_url || req.body.input;

if (!submittedUrl) {
return res.json({ error: 'invalid url' });
}

validateAndLookup(submittedUrl, (err, normalizedUrl) => {
if (err) {
return res.json({ error: 'invalid url' });
}

```
// If URL already exists, return existing short_url
if (reverseLookup.has(normalizedUrl)) {
  const existingId = reverseLookup.get(normalizedUrl);
  return res.json({ original_url: normalizedUrl, short_url: existingId });
}

// Save new mapping
const id = nextId++;
urlDatabase.set(id, normalizedUrl);
reverseLookup.set(normalizedUrl, id);

return res.json({ original_url: normalizedUrl, short_url: id });
```

});
});

// API: GET /api/shorturl/:id
app.get('/api/shorturl/:id', (req, res) => {
const id = Number(req.params.id);
if (!Number.isInteger(id) || !urlDatabase.has(id)) {
return res.status(404).json({ error: 'No short URL found for the given input' });
}
const destination = urlDatabase.get(id);
res.redirect(destination);
});

// Example /api/hello for compatibility with starter
app.get('/api/hello', (req, res) => {
res.json({ greeting: 'hello API' });
});

app.listen(port, () => {
console.log(`Listening on port ${port}`);
});
