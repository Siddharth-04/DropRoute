package com.droproute.backend.route;

import com.droproute.backend.auth.User;
import com.droproute.backend.auth.UserRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/routes")
public class RouteController {

    private final RouteService routeService;
    private final UserRepository userRepository;

    @Value("${app.base-url}")
    private String appBaseUrl;

    public RouteController(
            RouteService routeService,
            UserRepository userRepository
    ) {
        this.routeService = routeService;
        this.userRepository = userRepository;
    }

    private String generateSecureLink(String token) {
        return appBaseUrl.replaceAll("/+$", "") + "/d/" + token;
    }

    @PostMapping
    public ResponseEntity<RouteResponse> createRoute(
            @Valid @RequestBody CreateRouteRequest request,
            Authentication authentication
    ) {

        UUID userId = (UUID) authentication.getPrincipal();

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );

        Route route = routeService.createRoute(
                request.getFileId(),
                request.getExpiresAt(),
                request.getPassword(),
                request.getEmail(),
                request.getDownloadLimit(),
                user
        );

        RouteResponse response = new RouteResponse(
                route.getId(),
                route.getFile().getId(),
                route.getSecureToken(),
                generateSecureLink(route.getSecureToken()),
                route.getStatus(),
                route.getCreatedAt(),
                route.getExpiresAt(),
                route.getRevokedAt(),
                route.getDownloadCount()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<RouteResponse>> getMyRoutes(
            Authentication authentication
    ) {
        UUID userId = (UUID) authentication.getPrincipal();

        List<Route> routes = routeService.getRoutesByOwnerId(userId);

        List<RouteResponse> response = routes.stream()
                .map(route -> new RouteResponse(
                        route.getId(),
                        route.getFile().getId(),
                        route.getSecureToken(),
                        generateSecureLink(route.getSecureToken()),
                        route.getStatus(),
                        route.getCreatedAt(),
                        route.getExpiresAt(),
                        route.getRevokedAt(),
                        route.getDownloadCount()
                ))
                .toList();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RouteResponse> getRouteById(
            @PathVariable UUID id,
            Authentication authentication
    ) {

        UUID userId = (UUID) authentication.getPrincipal();

        Route route = routeService.getRouteById(id, userId);

        RouteResponse response = new RouteResponse(
                route.getId(),
                route.getFile().getId(),
                route.getSecureToken(),
                generateSecureLink(route.getSecureToken()),
                route.getStatus(),
                route.getCreatedAt(),
                route.getExpiresAt(),
                route.getRevokedAt(),
                route.getDownloadCount()
        );

        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<RouteResponse> updateRoute(
            @PathVariable UUID id,
            @RequestBody UpdateRouteRequest request,
            Authentication authentication
    ) {

        UUID userId = (UUID) authentication.getPrincipal();

        Route route = routeService.updateRoute(
                id,
                userId,
                request.getExpiresAt()
        );

        RouteResponse response = new RouteResponse(
                route.getId(),
                route.getFile().getId(),
                route.getSecureToken(),
                generateSecureLink(route.getSecureToken()),
                route.getStatus(),
                route.getCreatedAt(),
                route.getExpiresAt(),
                route.getRevokedAt(),
                route.getDownloadCount()
        );

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> revokeRoute(
            @PathVariable UUID id,
            Authentication authentication
    ) {

        UUID userId = (UUID) authentication.getPrincipal();

        routeService.revokeRoute(id, userId);

        return ResponseEntity.noContent().build();
    }
}