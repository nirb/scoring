// init-db.js
// Connects to MongoDB and ensures indexes on the "matches" and "users" collections.

const { MongoClient } = require('mongodb');

async function main() {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/scoring';
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    // Matches collection: 10-day TTL
    const matches = db.collection('matches');
    await matches.createIndex({ createdAt: 1 }, { expireAfterSeconds: 864000 }); // 10 days
    await matches.createIndex({ userId: 1, createdAt: -1 });
    console.log('TTL index ensured (10 days) on matches.createdAt');
    console.log('Index ensured on matches.userId + createdAt');

    // Users collection
    const users = db.collection('users');
    await users.createIndex({ uid: 1 }, { unique: true });
    console.log('Unique index ensured on users.uid');

    await client.close();
}

main().catch(err => { console.error(err); process.exit(1); });
