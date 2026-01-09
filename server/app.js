const express = require('express');
const fs = require('fs');
const app = express();

const LOG_PATH = 'log.csv';
const HEADERS = 'Agent,Time,Method,Resource,Version,Status\n';

// Ensure header row exists
if (!fs.existsSync(LOG_PATH)) {
  fs.writeFileSync(LOG_PATH, HEADERS);
}

// --- 1. MIDDLEWARE FIRST ---
// This must come BEFORE your routes so it can "catch" the requests
app.use((req, res, next) => {
  const agent = (req.headers['user-agent'] || '').replace(/,/g, '');
  const time = new Date().toISOString();
  const method = req.method;
  const resource = req.url;
  const version = 'HTTP/' + req.httpVersion;
  const status = res.statusCode || 200;

  const logLine = `${agent},${time},${method},${resource},${version},${status}\n`;

  console.log(logLine);

  fs.appendFile(LOG_PATH, logLine, (err) => {
    if (err) console.error(err);
    next();
  });
});

// --- 2. ROUTES SECOND ---
app.get('/', (req, res) => {
  res.status(200).send('ok');
});

app.get('/logs', (req, res) => {
  fs.readFile(LOG_PATH, 'utf8', (err, data) => {
    if (err) {
      return res.status(500).send('Error reading log file');
    }

    const lines = data.split('\n').filter(Boolean);
    const headers = lines[0].split(',');
    const jsonOutput = [];

    for (let i = 1; i < lines.length; i++) {
      const rowData = lines[i].split(',');
      const entry = {};

      headers.forEach((header, index) => {
        entry[header] = rowData[index];
      });

      jsonOutput.push(entry);
    }

    res.json(jsonOutput);
  });
});

// Export the app (do not listen here — server/index.js starts the server)
module.exports = app;