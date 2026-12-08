import NodeCache from "node-cache";

// Create one shared cache instance
const cache = new NodeCache({
    stdTTL: 60,
    checkperiod: 120,
});

export default cache;
