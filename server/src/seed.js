'use strict';
const { openDatabase } = require('./db');
const { seedDemo, PASSWORD } = require('./fixtures');
const db = openDatabase();
// Explicitly reset the demo DB. Never use this script with real-person data.
db.exec('DELETE FROM documents; DELETE FROM observations; DELETE FROM tasks; DELETE FROM events; DELETE FROM specialist_links; DELETE FROM children; DELETE FROM users;');
seedDemo(db);
// Clear prior fictional uploaded files on demo reset (never point UPLOAD_DIR at real data).
const fs = require('node:fs');
const path = require('node:path');
const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './data/uploads');
fs.rmSync(uploadDir, { recursive: true, force: true });
fs.mkdirSync(uploadDir, { recursive: true });
db.close();
console.log('Seeded fictional demo accounts (all passwords: ' + PASSWORD + ')');
console.log('parent@demo.test / child@demo.test / teacher@demo.test / doctor@demo.test');
console.log('otherparent@demo.test / otherchild@demo.test');
