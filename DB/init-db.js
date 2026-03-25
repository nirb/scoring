// init-db.js
// Connects to MongoDB and ensures a 10-day TTL index on the "matches" collection.

const { MongoClient } = require('mongodb');

async function main() {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/scoring';
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    const coll = db.collection('matches');
    // createdAt field should be set when inserting documents.
    await coll.createIndex({ createdAt: 1 }, { expireAfterSeconds: 864000 }); // 10 days
    console.log('TTL index ensured (10 days) on matches.createdAt');
    await client.close();
}

main().catch(err => { console.error(err); process.exit(1); });
