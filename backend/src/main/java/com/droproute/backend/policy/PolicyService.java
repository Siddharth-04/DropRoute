package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteService;
import com.droproute.backend.route.RouteRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import com.droproute.backend.route.RouteStatus;

@Service
public class PolicyService {

    private final PolicyRepository policyRepository;
    private final RouteService routeService;
    private final RouteRepository routeRepository;
    private final PasswordEncoder passwordEncoder;

    public PolicyService(
            PolicyRepository policyRepository,
            RouteService routeService,
            RouteRepository routeRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.policyRepository = policyRepository;
        this.routeService = routeService;
        this.routeRepository = routeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Policy createPolicy(
            UUID routeId,
            UUID ownerId,
            PolicyType policyType,
            String policyValue
    ) {
        Route route = routeService.getRouteById(routeId, ownerId);

        if (route.getStatus() !=
                com.droproute.backend.route.RouteStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "Policies can only be added to active routes"
            );
        }

        if (policyRepository.existsByRouteIdAndPolicyType(
                routeId, policyType)) {
            throw new IllegalArgumentException(
                    "This policy already exists for the route"
            );
        }

        String validatedValue = validateAndNormalize(
                policyType, policyValue
        );

        Policy policy = new Policy();
        policy.setRoute(route);
        policy.setPolicyType(policyType);
        policy.setPolicyValue(validatedValue);
        policy.setCreatedAt(LocalDateTime.now());

        if (policyType == PolicyType.EXPIRY_DATE) {
            route.setExpiresAt(
                    LocalDateTime.parse(validatedValue)
            );
            routeRepository.save(route);
        }

        return policyRepository.save(policy);
    }

    public List<Policy> getPolicies(
            UUID routeId,
            UUID ownerId
    ) {
        routeService.getRouteById(routeId, ownerId);
        return policyRepository.findAllByRouteId(routeId);
    }

    private String validateAndNormalize(
            PolicyType policyType,
            String policyValue
    ) {
        if (policyValue == null || policyValue.isBlank()) {
            throw new IllegalArgumentException(
                    "Policy value cannot be empty"
            );
        }

        switch (policyType) {

            case EXPIRY_DATE:
                LocalDateTime expiry;
                try {
                    expiry = LocalDateTime.parse(policyValue);
                } catch (Exception exception) {
                    throw new IllegalArgumentException(
                            "Invalid expiration date format. Use yyyy-MM-ddTHH:mm:ss"
                    );
                }

                if (!expiry.isAfter(LocalDateTime.now())) {
                    throw new IllegalArgumentException(
                            "Expiration date must be in the future"
                    );
                }

                return expiry.toString();

            case DOWNLOAD_LIMIT:
                try {
                    int limit = Integer.parseInt(policyValue);
                    if (limit <= 0) {
                        throw new IllegalArgumentException(
                                "Download limit must be positive"
                        );
                    }
                    return String.valueOf(limit);
                } catch (NumberFormatException exception) {
                    throw new IllegalArgumentException(
                            "Download limit must be a valid integer"
                    );
                }

            case PASSWORD:
                if (policyValue.length() < 8) {
                    throw new IllegalArgumentException(
                            "Password must contain at least 8 characters"
                    );
                }
                return passwordEncoder.encode(policyValue);

            case EMAIL_RESTRICTION:
                String email = policyValue.trim();
                if (!Pattern.matches(
                        "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$",
                        email)) {
                    throw new IllegalArgumentException(
                            "Invalid email address"
                    );
                }
                return email.toLowerCase();

            default:
                throw new IllegalArgumentException(
                        "Unsupported policy type"
                );
        }
    }

    @Transactional
    public Policy updatePolicy(
            UUID routeId,
            UUID policyId,
            UUID ownerId,
            String policyValue
    ) {
        Route route = routeService.getRouteById(routeId, ownerId);

        if (route.getStatus() != RouteStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "Only active routes can have policies updated"
            );
        }

        Policy policy = policyRepository
                .findByIdAndRouteId(policyId, routeId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Policy not found")
                );

        String validatedValue = validateAndNormalize(
                policy.getPolicyType(),
                policyValue
        );

        policy.setPolicyValue(validatedValue);

        return policyRepository.save(policy);
    }
}
