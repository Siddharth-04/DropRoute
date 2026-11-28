package com.droproute.backend.route;

import java.time.LocalDateTime;

public class UpdateRouteRequest {

    private LocalDateTime expiresAt;

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }
}