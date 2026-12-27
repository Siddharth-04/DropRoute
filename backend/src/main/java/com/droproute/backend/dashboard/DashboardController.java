package com.droproute.backend.dashboard;

import com.droproute.backend.event.EventType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryResponse> getSummary(
            Authentication authentication
    ) {
        UUID userId = (UUID) authentication.getPrincipal();

        return ResponseEntity.ok(
                dashboardService.getSummary(userId)
        );
    }

    @GetMapping("/activity")
    public ResponseEntity<DashboardActivityPageResponse> getActivity(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) EventType eventType
    ) {
        if (page < 0) {
            throw new IllegalArgumentException("Page index cannot be negative");
        }

        if (size < 1 || size > 50) {
            throw new IllegalArgumentException("Page size must be between 1 and 50");
        }

        UUID userId = (UUID) authentication.getPrincipal();

        return ResponseEntity.ok(
                dashboardService.getActivity(userId, page, size, eventType)
        );
    }
}
