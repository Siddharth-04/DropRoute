package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteRepository;
import com.droproute.backend.route.RouteStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DownloadLimitServiceTest {

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private PolicyRepository policyRepository;

    @InjectMocks
    private DownloadLimitService downloadLimitService;

    private UUID routeId;
    private Route route;

    @BeforeEach
    void setUp() {
        routeId = UUID.randomUUID();

        route = new Route();
        route.setId(routeId);
        route.setStatus(RouteStatus.ACTIVE);
        route.setDownloadCount(0);
    }

    @Test
    void reserveDownload_shouldThrow_whenRouteNotFound() {
        when(routeRepository.findByIdForUpdate(routeId))
                .thenReturn(Optional.empty());

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> downloadLimitService.reserveDownload(routeId)
        );

        assertEquals("Route not found", exception.getMessage());
        verify(routeRepository, never()).save(any());
    }

    @Test
    void reserveDownload_shouldThrow_whenRouteIsNotActive() {
        route.setStatus(RouteStatus.REVOKED);

        when(routeRepository.findByIdForUpdate(routeId))
                .thenReturn(Optional.of(route));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> downloadLimitService.reserveDownload(routeId)
        );

        assertEquals("Route is not active", exception.getMessage());
        verify(policyRepository, never()).findAllByRouteId(any());
        verify(routeRepository, never()).save(any());
    }

    @Test
    void reserveDownload_shouldIncrementCount_whenNoLimitPolicyExists() {
        when(routeRepository.findByIdForUpdate(routeId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of());

        downloadLimitService.reserveDownload(routeId);

        assertEquals(1, route.getDownloadCount());
        verify(routeRepository).save(route);
    }

    @Test
    void reserveDownload_shouldIncrementCount_whenLimitNotReached() {
        route.setDownloadCount(1);

        Policy policy = createDownloadLimitPolicy("2");

        when(routeRepository.findByIdForUpdate(routeId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of(policy));

        downloadLimitService.reserveDownload(routeId);

        assertEquals(2, route.getDownloadCount());
        verify(routeRepository).save(route);
    }

    @Test
    void reserveDownload_shouldThrow_whenLimitReached() {
        route.setDownloadCount(2);

        Policy policy = createDownloadLimitPolicy("2");

        when(routeRepository.findByIdForUpdate(routeId))
                .thenReturn(Optional.of(route));
        when(policyRepository.findAllByRouteId(routeId))
                .thenReturn(List.of(policy));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> downloadLimitService.reserveDownload(routeId)
        );

        assertEquals(
                "Download limit has been reached",
                exception.getMessage()
        );
        assertEquals(2, route.getDownloadCount());
        verify(routeRepository, never()).save(any());
    }

    private Policy createDownloadLimitPolicy(String value) {
        Policy policy = new Policy();
        policy.setRoute(route);
        policy.setPolicyType(PolicyType.DOWNLOAD_LIMIT);
        policy.setPolicyValue(value);
        return policy;
    }
}
