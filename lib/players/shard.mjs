/** Which public/careers file holds a player. */
export const SHARDS = 100
export const shardOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % SHARDS }
