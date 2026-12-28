-- Cloudflare D1 schema for Ruqayyah Shar'iyyah Web Push scheduled notifications.
-- Stores ONLY device push endpoints, encryption keys, schedules, and verified Firebase UIDs.
-- Zero secrets or private keys are stored in this table.

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  device_id TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  enabled INTEGER NOT NULL DEFAULT 1,
  morning_time TEXT NOT NULL DEFAULT '06:30',
  evening_time TEXT NOT NULL DEFAULT '17:30',
  last_morning_sent_date TEXT,
  last_evening_sent_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_push_subs_uid ON push_subscriptions(uid);
CREATE INDEX IF NOT EXISTS idx_push_subs_enabled ON push_subscriptions(enabled);
CREATE INDEX IF NOT EXISTS idx_push_subs_uid_device ON push_subscriptions(uid, device_id);
