package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteRepository;
import com.droproute.backend.route.RouteService;
import com.droproute.backend.route.RouteStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PolicyServiceTest {

    @Mock
    private PolicyRepository policyRepository;

    @Mock
    private RouteService routeService;

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private PolicyService policyService;

    private UUID routeId;
    private UUID ownerId;
    private Route route;

    @BeforeEach
    void setUp() {
        routeId = UUID.randomUUID();
        ownerId = UUID.randomUUID();

        route = new Route();
        route.setId(routeId);
        route.setStatus(RouteStatus.ACTIVE);

        when(routeService.getRouteById(routeId, ownerId))
                .thenReturn(route);
    }

    @Test
    void createPolicy_shouldCreateDownloadLimit() {
        Policy policy = createPolicy(PolicyType.DOWNLOAD_LIMIT, "5");

        when(policyRepository.save(any(Policy.class)))
                .thenReturn(policy);

        Policy result = policyService.createPolicy(
                routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "5");

        assertEquals(PolicyType.DOWNLOAD_LIMIT, result.getPolicyType());
        assertEquals("5", result.getPolicyValue());
        verify(policyRepository).save(any(Policy.class));
    }

    @Test
    void createPolicy_shouldThrow_whenRouteIsInactive() {
        route.setStatus(RouteStatus.REVOKED);

        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "5"));

        verify(policyRepository, never()).save(any());
    }

    @Test
    void createPolicy_shouldThrow_whenPolicyAlreadyExists() {
        when(policyRepository.existsByRouteIdAndPolicyType(
                routeId, PolicyType.DOWNLOAD_LIMIT))
                .thenReturn(true);

        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "5"));

        verify(policyRepository, never()).save(any());
    }

    @Test
    void createPolicy_shouldThrow_whenValueIsNull() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, null));
    }

    @Test
    void createPolicy_shouldThrow_whenValueIsBlank() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "   "));
    }

    @Test
    void createPolicy_shouldNormalizeDownloadLimit() {
        when(policyRepository.save(any(Policy.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Policy result = policyService.createPolicy(
                routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "05");

        assertEquals("5", result.getPolicyValue());
    }

    @Test
    void createPolicy_shouldThrow_whenDownloadLimitIsZero() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "0"));
    }

    @Test
    void createPolicy_shouldThrow_whenDownloadLimitIsNegative() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "-5"));
    }

    @Test
    void createPolicy_shouldThrow_whenDownloadLimitIsNotInteger() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.DOWNLOAD_LIMIT, "abc"));
    }

    @Test
    void createPolicy_shouldCreatePasswordPolicyWithHashedValue() {
        when(passwordEncoder.encode("DropRoute@123"))
                .thenReturn("hashed-password");
        when(policyRepository.save(any(Policy.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Policy result = policyService.createPolicy(
                routeId, ownerId, PolicyType.PASSWORD, "DropRoute@123");

        assertEquals("hashed-password", result.getPolicyValue());
        verify(passwordEncoder).encode("DropRoute@123");
    }

    @Test
    void createPolicy_shouldThrow_whenPasswordIsTooShort() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.PASSWORD, "short"));
    }

    @Test
    void createPolicy_shouldNormalizeEmail() {
        when(policyRepository.save(any(Policy.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Policy result = policyService.createPolicy(
                routeId, ownerId, PolicyType.EMAIL_RESTRICTION,
                "  USER@Example.COM  ");

        assertEquals("user@example.com", result.getPolicyValue());
    }

    @Test
    void createPolicy_shouldThrow_whenEmailIsInvalid() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId,
                        PolicyType.EMAIL_RESTRICTION, "invalid-email"));
    }

    @Test
    void createPolicy_shouldCreateExpiryDateAndUpdateRoute() {
        String expiry = LocalDateTime.now()
                .plusDays(5).withNano(0).toString();

        when(policyRepository.save(any(Policy.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Policy result = policyService.createPolicy(
                routeId, ownerId, PolicyType.EXPIRY_DATE, expiry);

        assertEquals(PolicyType.EXPIRY_DATE, result.getPolicyType());
        assertEquals(LocalDateTime.parse(expiry), route.getExpiresAt());
        verify(routeRepository).save(route);
    }

    @Test
    void createPolicy_shouldThrow_whenExpiryFormatIsInvalid() {
        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.EXPIRY_DATE, "invalid-date"));
    }

    @Test
    void createPolicy_shouldThrow_whenExpiryIsInPast() {
        String expiry = LocalDateTime.now().minusDays(1).toString();

        assertThrows(IllegalArgumentException.class, () ->
                policyService.createPolicy(
                        routeId, ownerId, PolicyType.EXPIRY_DATE, expiry));

        verify(routeRepository, never()).save(any());
    }

    @Test
    void getPolicies_shouldReturnPoliciesForAuthorizedRoute() {
        List<Policy> policies = List.of(
                createPolicy(PolicyType.DOWNLOAD_LIMIT, "5"));

        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(policies);

        List<Policy> result = policyService.getPolicies(routeId, ownerId);

        assertEquals(1, result.size());
        assertEquals(policies, result);
    }

    private Policy createPolicy(PolicyType type, String value) {
        Policy policy = new Policy();
        policy.setRoute(route);
        policy.setPolicyType(type);
        policy.setPolicyValue(value);
        return policy;
    }
}
