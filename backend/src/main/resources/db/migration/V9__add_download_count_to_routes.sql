ALTER TABLE routes
    ADD COLUMN download_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE routes
    ADD CONSTRAINT chk_routes_download_count
        CHECK (download_count >= 0);