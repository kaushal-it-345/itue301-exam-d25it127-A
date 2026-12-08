const NodeCache = require('node-cache');

// Shared in-memory cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60 });
const HUBS_CACHE_KEY = 'hubs:all';

module.exports = { cache, HUBS_CACHE_KEY };
