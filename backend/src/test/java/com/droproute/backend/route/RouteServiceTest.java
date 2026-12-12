
package com.droproute.backend.route;

import com.droproute.backend.auth.User;
import com.droproute.backend.file.File;
import com.droproute.backend.file.FileService;
import com.droproute.backend.event.EventType;
import com.droproute.backend.event.RouteEventService;
import com.droproute.backend.policy.Policy;
import com.droproute.backend.policy.PolicyRepository;
import com.droproute.backend.policy.PolicyType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RouteServiceTest {

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private FileService fileService;

    @Mock
    private RouteEventService routeEventService;

    @Mock
    private PolicyRepository policyRepository;

    @InjectMocks
    private RouteService routeService;

    private UUID routeId;
    private UUID fileId;
    private UUID ownerId;
    private User owner;
    private File file;
    private Route route;

    @BeforeEach
    void setUp() {
        routeId = UUID.randomUUID();
        fileId = UUID.randomUUID();
        ownerId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);

        file = new File();

        route = new Route();
        route.setFile(file);
        route.setStatus(RouteStatus.ACTIVE);
        route.setSecureToken("test-token");
        route.setCreatedAt(LocalDateTime.now());
    }

    @Test
    void createRoute_shouldCreateAndSaveRoute() {
        when(fileService.getFileById(fileId, owner)).thenReturn(file);
        when(routeRepository.save(any(Route.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        LocalDateTime expiry = LocalDateTime.now().plusDays(2);

        Route result = routeService.createRoute(fileId, expiry, owner);

        assertNotNull(result);
        assertEquals(file, result.getFile());
        assertEquals(RouteStatus.ACTIVE, result.getStatus());
        assertEquals(expiry, result.getExpiresAt());
        assertNotNull(result.getSecureToken());
        assertEquals(43, result.getSecureToken().length());

        verify(fileService).getFileById(fileId, owner);
        verify(routeRepository).existsBySecureToken(anyString());
        verify(routeRepository).save(any(Route.class));
    }

    @Test
    void createRoute_shouldRegenerateTokenWhenTokenAlreadyExists() {
        when(fileService.getFileById(fileId, owner)).thenReturn(file);
        when(routeRepository.existsBySecureToken(anyString()))
                .thenReturn(true, false);
        when(routeRepository.save(any(Route.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Route result = routeService.createRoute(fileId, null, owner);

        assertNotNull(result.getSecureToken());
        verify(routeRepository, times(2)).existsBySecureToken(anyString());
        verify(routeRepository).save(any(Route.class));
    }

    @Test
    void getActiveRouteByToken_shouldReturnActiveRoute() {
        when(routeRepository.findBySecureToken("test-token"))
                .thenReturn(Optional.of(route));

        Route result = routeService.getActiveRouteByToken("test-token");

        assertSame(route, result);
        verify(routeRepository, never()).save(any());
        verifyNoInteractions(routeEventService);
    }

    @Test
    void getActiveRouteByToken_shouldThrowWhenRouteNotFound() {
        when(routeRepository.findBySecureToken("missing"))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> routeService.getActiveRouteByToken("missing"));
    }

    @Test
    void getActiveRouteByToken_shouldThrowWhenRouteIsInactive() {
        route.setStatus(RouteStatus.REVOKED);

        when(routeRepository.findBySecureToken("test-token"))
                .thenReturn(Optional.of(route));

        assertThrows(IllegalArgumentException.class,
                () -> routeService.getActiveRouteByToken("test-token"));

        verify(routeRepository, never()).save(any());
        verifyNoInteractions(routeEventService);
    }

    @Test
    void getActiveRouteByToken_shouldExpireRouteAndLogEvent() {
        route.setExpiresAt(LocalDateTime.now().minusMinutes(1));

        when(routeRepository.findBySecureToken("test-token"))
                .thenReturn(Optional.of(route));

        assertThrows(IllegalArgumentException.class,
                () -> routeService.getActiveRouteByToken("test-token"));

        assertEquals(RouteStatus.EXPIRED, route.getStatus());

        verify(routeRepository).save(route);
        verify(routeEventService).logEvent(
                route, EventType.ROUTE_EXPIRED, null, null
        );
    }

    @Test
    void getRoutesByOwnerId_shouldReturnRoutes() {
        List<Route> routes = List.of(route);

        when(routeRepository.findAllByFileOwnerId(ownerId))
                .thenReturn(routes);

        assertEquals(routes, routeService.getRoutesByOwnerId(ownerId));
    }

    @Test
    void getRouteById_shouldReturnRoute() {
        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));

        assertSame(route, routeService.getRouteById(routeId, ownerId));
    }

    @Test
    void getRouteById_shouldThrowWhenRouteNotFound() {
        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> routeService.getRouteById(routeId, ownerId));
    }

    @Test
    void updateRoute_shouldCreateExpiryPolicyWhenMissing() {
        LocalDateTime expiry = LocalDateTime.now().plusDays(3);

        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of());
        when(routeRepository.save(route)).thenReturn(route);

        Route result = routeService.updateRoute(routeId, ownerId, expiry);

        assertSame(route, result);
        assertEquals(expiry, route.getExpiresAt());

        verify(policyRepository).save(argThat(policy ->
                policy.getPolicyType() == PolicyType.EXPIRY_DATE
                        && policy.getPolicyValue().equals(expiry.toString())
        ));
        verify(routeRepository).save(route);
    }

    @Test
    void updateRoute_shouldUpdateExistingExpiryPolicy() {
        LocalDateTime expiry = LocalDateTime.now().plusDays(4);

        Policy policy = new Policy();
        policy.setPolicyType(PolicyType.EXPIRY_DATE);

        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of(policy));
        when(routeRepository.save(route)).thenReturn(route);

        routeService.updateRoute(routeId, ownerId, expiry);

        assertEquals(expiry.toString(), policy.getPolicyValue());
        verify(policyRepository).save(policy);
    }

    @Test
    void updateRoute_shouldRemoveExpiryPolicyWhenExpiryIsCleared() {
        Policy policy = new Policy();
        policy.setPolicyType(PolicyType.EXPIRY_DATE);

        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of(policy));
        when(routeRepository.save(route)).thenReturn(route);

        routeService.updateRoute(routeId, ownerId, null);

        assertNull(route.getExpiresAt());
        verify(policyRepository).delete(policy);
        verify(policyRepository, never()).save(any());
        verify(routeRepository).save(route);
    }

    @Test
    void updateRoute_shouldRejectInactiveRoute() {
        route.setStatus(RouteStatus.REVOKED);

        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));

        assertThrows(IllegalArgumentException.class,
                () -> routeService.updateRoute(
                        routeId, ownerId, LocalDateTime.now().plusDays(1)
                ));

        verifyNoInteractions(policyRepository);
        verify(routeRepository, never()).save(any());
    }

    @Test
    void updateRoute_shouldRejectPastExpiryDate() {
        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));

        assertThrows(IllegalArgumentException.class,
                () -> routeService.updateRoute(
                        routeId, ownerId, LocalDateTime.now().minusDays(1)
                ));

        verifyNoInteractions(policyRepository);
        verify(routeRepository, never()).save(any());
    }

    @Test
    void revokeRoute_shouldRevokeActiveRoute() {
        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));
        when(routeRepository.save(route)).thenReturn(route);

        routeService.revokeRoute(routeId, ownerId);

        assertEquals(RouteStatus.REVOKED, route.getStatus());
        assertNotNull(route.getRevokedAt());

        verify(routeRepository).save(route);
    }

    @Test
    void revokeRoute_shouldRejectInactiveRoute() {
        route.setStatus(RouteStatus.EXPIRED);

        when(routeRepository.findByIdAndFileOwnerId(routeId, ownerId))
                .thenReturn(Optional.of(route));

        assertThrows(IllegalArgumentException.class,
                () -> routeService.revokeRoute(routeId, ownerId));

        verify(routeRepository, never()).save(any());
    }
}
