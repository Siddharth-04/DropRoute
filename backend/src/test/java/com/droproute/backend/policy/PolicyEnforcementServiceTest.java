package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PolicyEnforcementServiceTest {

    @Mock
    private PolicyRepository policyRepository;

    @Mock
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @InjectMocks
    private PolicyEnforcementService policyEnforcementService;

    private Route route;

    @BeforeEach
    void setUp() {
        route = new Route();
        route.setId(UUID.randomUUID());
    }

    @Test
    void validateAccess_shouldAllow_whenNoPoliciesExist() {
        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of());

        assertDoesNotThrow(() ->
                policyEnforcementService.validateAccess(route, null, null));

        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void validateAccess_shouldAllow_whenPasswordIsCorrect() {
        Policy policy = createPolicy(PolicyType.PASSWORD, "hashed-password");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));
        when(passwordEncoder.matches("correct-password", "hashed-password"))
                .thenReturn(true);

        assertDoesNotThrow(() ->
                policyEnforcementService.validateAccess(
                        route, "correct-password", null));

        verify(passwordEncoder).matches("correct-password", "hashed-password");
    }

    @Test
    void validateAccess_shouldThrow_whenPasswordIsIncorrect() {
        Policy policy = createPolicy(PolicyType.PASSWORD, "hashed-password");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));
        when(passwordEncoder.matches("wrong-password", "hashed-password"))
                .thenReturn(false);

        assertThrows(IllegalArgumentException.class, () ->
                policyEnforcementService.validateAccess(
                        route, "wrong-password", null));
    }

    @Test
    void validateAccess_shouldThrow_whenPasswordIsMissing() {
        Policy policy = createPolicy(PolicyType.PASSWORD, "hashed-password");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> policyEnforcementService.validateAccess(route, null, null)
        );

        assertEquals(
                "Invalid or missing download password",
                exception.getMessage()
        );

        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void validateAccess_shouldThrow_whenPasswordIsBlank() {
        Policy policy = createPolicy(PolicyType.PASSWORD, "hashed-password");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        assertThrows(IllegalArgumentException.class, () ->
                policyEnforcementService.validateAccess(route, "   ", null));

        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void validateAccess_shouldAllow_whenEmailMatchesIgnoringCase() {
        Policy policy = createPolicy(
                PolicyType.EMAIL_RESTRICTION, "user@example.com");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        assertDoesNotThrow(() ->
                policyEnforcementService.validateAccess(
                        route, null, " USER@EXAMPLE.COM "));
    }

    @Test
    void validateAccess_shouldThrow_whenEmailIsUnauthorized() {
        Policy policy = createPolicy(
                PolicyType.EMAIL_RESTRICTION, "user@example.com");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> policyEnforcementService.validateAccess(
                        route, null, "other@example.com")
        );

        assertEquals("Email address is not authorized", exception.getMessage());
    }

    @Test
    void validateAccess_shouldThrow_whenEmailIsMissing() {
        Policy policy = createPolicy(
                PolicyType.EMAIL_RESTRICTION, "user@example.com");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        assertThrows(IllegalArgumentException.class, () ->
                policyEnforcementService.validateAccess(route, null, null));
    }

    @Test
    void validateAccess_shouldThrow_whenEmailIsBlank() {
        Policy policy = createPolicy(
                PolicyType.EMAIL_RESTRICTION, "user@example.com");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(policy));

        assertThrows(IllegalArgumentException.class, () ->
                policyEnforcementService.validateAccess(route, null, "   "));
    }

    @Test
    void validateAccess_shouldAllow_whenBothPoliciesAreSatisfied() {
        Policy passwordPolicy = createPolicy(
                PolicyType.PASSWORD, "hashed-password");
        Policy emailPolicy = createPolicy(
                PolicyType.EMAIL_RESTRICTION, "user@example.com");

        when(policyRepository.findAllByRouteId(route.getId()))
                .thenReturn(List.of(passwordPolicy, emailPolicy));
        when(passwordEncoder.matches("correct-password", "hashed-password"))
                .thenReturn(true);

        assertDoesNotThrow(() ->
                policyEnforcementService.validateAccess(
                        route, "correct-password", "user@example.com"));
    }

    private Policy createPolicy(PolicyType type, String value) {
        Policy policy = new Policy();
        policy.setRoute(route);
        policy.setPolicyType(type);
        policy.setPolicyValue(value);
        return policy;
    }
}
