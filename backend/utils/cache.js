const NodeCache = require('node-cache');

// One shared in-memory cache for the whole app. Entries expire after 60 seconds (TTL).
const cache = new NodeCache({ stdTTL: 60 });

const HUBS_CACHE_KEY = 'hubs:all';

module.exports = { cache, HUBS_CACHE_KEY };
