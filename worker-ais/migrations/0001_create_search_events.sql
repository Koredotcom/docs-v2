CREATE TABLE IF NOT EXISTS search_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp_utc TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN ('search', 'click')),
  search_id TEXT NOT NULL,
  product TEXT NOT NULL,
  query TEXT NOT NULL DEFAULT '',
  result_count INTEGER,
  result_paths_or_clicked_path TEXT NOT NULL DEFAULT '',
  site_origin TEXT NOT NULL CHECK (site_origin IN (
    'https://docs.kore.ai',
    'https://koreai-ai-for-service-dev.mintlify.app'
  ))
);

CREATE INDEX IF NOT EXISTS idx_search_events_time ON search_events(timestamp_utc);
CREATE INDEX IF NOT EXISTS idx_search_events_query ON search_events(query);
CREATE INDEX IF NOT EXISTS idx_search_events_origin ON search_events(site_origin);
