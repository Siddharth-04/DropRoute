package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PolicyEnforcementService {

    private final PolicyRepository policyRepository;
    private final PasswordEncoder passwordEncoder;

    public PolicyEnforcementService(
            PolicyRepository policyRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.policyRepository = policyRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void validateAccess(
            Route route,
            String password,
            String email
    ) {
        List<Policy> policies =
                policyRepository.findAllByRouteId(route.getId());

        Optional<Policy> passwordPolicy = policies.stream()
                .filter(p -> p.getPolicyType() == PolicyType.PASSWORD)
                .findFirst();

        if (passwordPolicy.isPresent()) {
            if (password == null || password.isBlank() ||
                    !passwordEncoder.matches(
                            password,
                            passwordPolicy.get().getPolicyValue()
                    )) {
                throw new IllegalArgumentException(
                        "Invalid or missing download password"
                );
            }
        }

        Optional<Policy> emailPolicy = policies.stream()
                .filter(p -> p.getPolicyType() ==
                        PolicyType.EMAIL_RESTRICTION)
                .findFirst();

        if (emailPolicy.isPresent()) {
            if (email == null || email.isBlank() ||
                    !emailPolicy.get().getPolicyValue()
                            .equalsIgnoreCase(email.trim())) {
                throw new IllegalArgumentException(
                        "Email address is not authorized"
                );
            }
        }
    }
}
