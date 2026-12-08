package com.droproute.backend.policy;

import java.time.LocalDateTime;
import java.util.UUID;

public class PolicyResponse {

    private UUID id;
    private UUID routeId;
    private PolicyType policyType;
    private String policyValue;
    private LocalDateTime createdAt;

    public PolicyResponse(
            UUID id,
            UUID routeId,
            PolicyType policyType,
            String policyValue,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.routeId = routeId;
        this.policyType = policyType;
        this.policyValue = policyValue;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getRouteId() {
        return routeId;
    }

    public PolicyType getPolicyType() {
        return policyType;
    }

    public String getPolicyValue() {
        return policyValue;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}