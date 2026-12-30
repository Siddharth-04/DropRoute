package com.droproute.backend.route;

import com.droproute.backend.auth.User;
import com.droproute.backend.file.File;
import com.droproute.backend.file.FileService;
import com.droproute.backend.event.EventType;
import com.droproute.backend.event.RouteEventService;
import com.droproute.backend.policy.Policy;
import com.droproute.backend.policy.PolicyRepository;
import com.droproute.backend.policy.PolicyService;
import com.droproute.backend.policy.PolicyType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class RouteService {

    private final RouteRepository routeRepository;
    private final FileService fileService;
    private final RouteEventService routeEventService;
    private final SecureRandom secureRandom = new SecureRandom();
    private final PolicyRepository policyRepository;
    private final PolicyService policyService;

    public RouteService(
            RouteRepository routeRepository,
            FileService fileService,
            RouteEventService routeEventService,
            PolicyRepository policyRepository,
            PolicyService policyService
    ) {
        this.routeRepository = routeRepository;
        this.fileService = fileService;
        this.routeEventService = routeEventService;
        this.policyRepository = policyRepository;
        this.policyService = policyService;
    }

    @Transactional
    public Route createRoute(
            UUID fileId,
            LocalDateTime expiresAt,
            String password,
            String email,
            Integer downloadLimit,
            User owner
    ) {

        File file = fileService.getFileById(fileId, owner);

        if (expiresAt != null &&
                !expiresAt.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Expiration date must be in the future"
            );
        }

        String secureToken = generateSecureToken();

        Route route = new Route();

        route.setFile(file);
        route.setSecureToken(secureToken);
        route.setStatus(RouteStatus.ACTIVE);
        route.setCreatedAt(LocalDateTime.now());
        route.setExpiresAt(expiresAt);

        Route savedRoute = routeRepository.save(route);

        if (expiresAt != null) {
            policyService.createPolicy(
                    savedRoute.getId(),
                    owner.getId(),
                    PolicyType.EXPIRY_DATE,
                    expiresAt.toString()
            );
        }

        if (password != null) {
            policyService.createPolicy(
                    savedRoute.getId(),
                    owner.getId(),
                    PolicyType.PASSWORD,
                    password
            );
        }

        if (email != null) {
            policyService.createPolicy(
                    savedRoute.getId(),
                    owner.getId(),
                    PolicyType.EMAIL_RESTRICTION,
                    email
            );
        }

        if (downloadLimit != null) {
            policyService.createPolicy(
                    savedRoute.getId(),
                    owner.getId(),
                    PolicyType.DOWNLOAD_LIMIT,
                    String.valueOf(downloadLimit)
            );
        }

        routeEventService.logEvent(
                savedRoute,
                EventType.ROUTE_CREATED,
                null,
                null
        );

        return savedRoute;
    }

    private String generateSecureToken() {

        byte[] randomBytes = new byte[32];

        secureRandom.nextBytes(randomBytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        while (routeRepository.existsBySecureToken(token)) {
            secureRandom.nextBytes(randomBytes);

            token = Base64.getUrlEncoder()
                    .withoutPadding()
                    .encodeToString(randomBytes);
        }

        return token;
    }

    public Route getActiveRouteByToken(String token) {

        Route route = routeRepository.findBySecureToken(token)
                .orElseThrow(() ->
                        new IllegalArgumentException("Route not found"));

        if (route.getStatus() != RouteStatus.ACTIVE) {
            throw new IllegalArgumentException("Route is not active");
        }

        if (route.getExpiresAt() != null &&
                route.getExpiresAt().isBefore(LocalDateTime.now())) {

            route.setStatus(RouteStatus.EXPIRED);
            routeRepository.save(route);

            routeEventService.logEvent(
                    route,
                    EventType.ROUTE_EXPIRED,
                    null,
                    null
            );

            throw new IllegalArgumentException("Route has expired");
        }

        return route;
    }

    public List<Route> getRoutesByOwnerId(UUID ownerId) {
        return routeRepository.findAllByFileOwnerId(ownerId);
    }

    public Route getRouteById(UUID routeId, UUID ownerId) {
        return routeRepository.findByIdAndFileOwnerId(routeId, ownerId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Route not found"));
    }

    @Transactional
    public Route updateRoute(
            UUID routeId,
            UUID ownerId,
            LocalDateTime expiresAt
    ) {

        Route route = getRouteById(routeId, ownerId);

        if (route.getStatus() != RouteStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "Only active routes can be updated"
            );
        }

        if (expiresAt != null &&
                !expiresAt.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Expiration date must be in the future"
            );
        }

        route.setExpiresAt(expiresAt);

        Policy expiryPolicy = policyRepository
                .findAllByRouteId(routeId)
                .stream()
                .filter(policy ->
                        policy.getPolicyType() == PolicyType.EXPIRY_DATE)
                .findFirst()
                .orElse(null);

        if (expiresAt == null) {

            if (expiryPolicy != null) {
                policyRepository.delete(expiryPolicy);
            }

        } else {

            if (expiryPolicy == null) {
                expiryPolicy = new Policy();
                expiryPolicy.setRoute(route);
                expiryPolicy.setPolicyType(PolicyType.EXPIRY_DATE);
                expiryPolicy.setCreatedAt(LocalDateTime.now());
            }

            expiryPolicy.setPolicyValue(expiresAt.toString());
            policyRepository.save(expiryPolicy);
        }

        return routeRepository.save(route);
    }

    @Transactional
    public void revokeRoute(UUID routeId, UUID ownerId) {

        Route route = getRouteById(routeId, ownerId);

        if (route.getStatus() != RouteStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "Only active routes can be revoked"
            );
        }

        route.setStatus(RouteStatus.REVOKED);
        route.setRevokedAt(LocalDateTime.now());

        Route savedRoute = routeRepository.save(route);

        routeEventService.logEvent(
                savedRoute,
                EventType.ROUTE_REVOKED,
                null,
                null
        );
    }
}