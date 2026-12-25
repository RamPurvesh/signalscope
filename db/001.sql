CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY, rev INTEGER NOT NULL, metadata TEXT NOT NULL CHECK(json_valid(metadata)));
CREATE TABLE IF NOT EXISTS records(workspace TEXT REFERENCES workspaces(id) ON DELETE CASCADE, identity TEXT, department TEXT NOT NULL, kind TEXT NOT NULL, report_date TEXT, data TEXT NOT NULL CHECK(json_valid(data)), PRIMARY KEY(workspace, identity));
CREATE INDEX IF NOT EXISTS by_period ON records(workspace, department, report_date);
CREATE TABLE IF NOT EXISTS definitions(name TEXT PRIMARY KEY, unit TEXT, direction TEXT, description TEXT);
CREATE TABLE IF NOT EXISTS departments(name TEXT PRIMARY KEY, owner TEXT NOT NULL);
PRAGMA user_version=1;
