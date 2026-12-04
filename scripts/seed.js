// Fill the database with realistic sample data:  npm run seed
// WARNING: this deletes every existing application first.
const { seedDemoData } = require('../src/db/seed');
const { closeDb } = require('../src/db/database');

const count = seedDemoData();
console.log(`Seeded ${count} sample applications.`);
closeDb();
