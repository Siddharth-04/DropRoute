package com.droproute.backend.policy;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/routes/{routeId}/policies")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @PostMapping
    public ResponseEntity<PolicyResponse> createPolicy(
            @PathVariable UUID routeId,
            @Valid @RequestBody CreatePolicyRequest request,
            Authentication authentication
    ) {

        UUID userId = (UUID) authentication.getPrincipal();

        Policy policy = policyService.createPolicy(
                routeId,
                userId,
                request.getPolicyType(),
                request.getPolicyValue()
        );

        PolicyResponse response = toResponse(policy);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<PolicyResponse>> getPolicies(
            @PathVariable UUID routeId,
            Authentication authentication
    ) {
        UUID userId = (UUID) authentication.getPrincipal();

        List<PolicyResponse> response = policyService
                .getPolicies(routeId, userId)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    private PolicyResponse toResponse(Policy policy) {

        String value = policy.getPolicyType() == PolicyType.PASSWORD ? null : policy.getPolicyValue();

        return new PolicyResponse(
                policy.getId(),
                policy.getRoute().getId(),
                policy.getPolicyType(),
                value,
                policy.getCreatedAt()
        );
    }

    @PutMapping("/{policyId}")
    public ResponseEntity<PolicyResponse> updatePolicy(
            @PathVariable UUID routeId,
            @PathVariable UUID policyId,
            @Valid @RequestBody CreatePolicyRequest request,
            Authentication authentication
    ) {
        UUID userId = (UUID) authentication.getPrincipal();

        Policy policy = policyService.updatePolicy(
                routeId,
                policyId,
                userId,
                request.getPolicyValue()
        );

        return ResponseEntity.ok(toResponse(policy));
    }
}
