package com.droproute.backend.dashboard;

import com.droproute.backend.event.EventType;

import java.time.LocalDateTime;
import java.util.UUID;

public class DashboardActivityResponse {

    private UUID id;
    private EventType eventType;
    private String fileName;
    private LocalDateTime timestamp;

    public DashboardActivityResponse(
            UUID id,
            EventType eventType,
            String fileName,
            LocalDateTime timestamp
    ) {
        this.id = id;
        this.eventType = eventType;
        this.fileName = fileName;
        this.timestamp = timestamp;
    }

    public UUID getId() {
        return id;
    }

    public EventType getEventType() {
        return eventType;
    }

    public String getFileName() {
        return fileName;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }
}
