package com.droproute.backend.dashboard;

import com.droproute.backend.event.EventType;
import com.droproute.backend.event.RouteEvent;
import com.droproute.backend.event.RouteEventRepository;
import com.droproute.backend.file.File;
import com.droproute.backend.file.FileRepository;
import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteRepository;
import com.droproute.backend.route.RouteStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private FileRepository fileRepository;

    @Mock
    private RouteRepository routeRepository;

    @Mock
    private RouteEventRepository routeEventRepository;

    @InjectMocks
    private DashboardService dashboardService;

    private UUID ownerId;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        ReflectionTestUtils.setField(
                dashboardService,
                "appBaseUrl",
                "http://localhost:8080///"
        );
    }

    @Test
    void getSummaryReturnsCountsAndMapsRecentItems() {
        UUID fileId = UUID.randomUUID();
        UUID routeId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        LocalDateTime now = LocalDateTime.now();

        File file = mock(File.class);
        when(file.getId()).thenReturn(fileId);
        when(file.getOriginalName()).thenReturn("report.pdf");
        when(file.getSize()).thenReturn(2048L);
        when(file.getContentType()).thenReturn("application/pdf");
        when(file.getChecksum()).thenReturn("checksum");
        when(file.getCreatedAt()).thenReturn(now);

        Route route = mock(Route.class);
        when(route.getId()).thenReturn(routeId);
        when(route.getFile()).thenReturn(file);
        when(route.getSecureToken()).thenReturn("secure-token");
        when(route.getStatus()).thenReturn(RouteStatus.ACTIVE);
        when(route.getCreatedAt()).thenReturn(now);
        when(route.getExpiresAt()).thenReturn(null);
        when(route.getRevokedAt()).thenReturn(null);
        when(route.getDownloadCount()).thenReturn(3);

        RouteEvent event = mock(RouteEvent.class);
        when(event.getId()).thenReturn(eventId);
        when(event.getEventType()).thenReturn(EventType.DOWNLOAD_SUCCESS);
        when(event.getRoute()).thenReturn(route);
        when(event.getTimestamp()).thenReturn(now);

        when(fileRepository.countByOwnerId(ownerId)).thenReturn(4L);
        when(routeRepository.countByFileOwnerId(ownerId)).thenReturn(6L);
        when(routeRepository.countByFileOwnerIdAndStatus(ownerId, RouteStatus.ACTIVE))
                .thenReturn(5L);
        when(routeEventRepository.countSuccessfulDownloadsByOwnerId(ownerId))
                .thenReturn(9L);
        when(fileRepository.findTop5ByOwnerIdOrderByCreatedAtDesc(ownerId))
                .thenReturn(List.of(file));
        when(routeRepository.findTop5ByFileOwnerIdAndStatusOrderByCreatedAtDesc(
                ownerId, RouteStatus.ACTIVE
        )).thenReturn(List.of(route));
        when(routeEventRepository.findRecentByOwnerId(ownerId, PageRequest.of(0, 10)))
                .thenReturn(List.of(event));

        DashboardSummaryResponse result = dashboardService.getSummary(ownerId);

        assertEquals(4L, result.getTotalFiles());
        assertEquals(6L, result.getTotalRoutes());
        assertEquals(5L, result.getActiveRoutes());
        assertEquals(9L, result.getTotalDownloads());

        assertEquals(1, result.getRecentFiles().size());
        assertEquals(fileId, result.getRecentFiles().get(0).getId());
        assertEquals("report.pdf", result.getRecentFiles().get(0).getOriginalName());
        assertEquals(2048L, result.getRecentFiles().get(0).getSize());
        assertEquals("application/pdf", result.getRecentFiles().get(0).getContentType());
        assertEquals("checksum", result.getRecentFiles().get(0).getChecksum());
        assertEquals(now, result.getRecentFiles().get(0).getCreatedAt());

        assertEquals(1, result.getActiveRoutesList().size());
        assertEquals(routeId, result.getActiveRoutesList().get(0).getId());
        assertEquals(fileId, result.getActiveRoutesList().get(0).getFileId());
        assertEquals("secure-token", result.getActiveRoutesList().get(0).getSecureToken());
        assertEquals("http://localhost:8080/d/secure-token",
                result.getActiveRoutesList().get(0).getSecureLink());
        assertEquals(RouteStatus.ACTIVE, result.getActiveRoutesList().get(0).getStatus());
        assertEquals(now, result.getActiveRoutesList().get(0).getCreatedAt());
        assertNull(result.getActiveRoutesList().get(0).getExpiresAt());
        assertNull(result.getActiveRoutesList().get(0).getRevokedAt());
        assertEquals(3, result.getActiveRoutesList().get(0).getDownloadCount());

        assertEquals(1, result.getRecentActivity().size());
        assertEquals(eventId, result.getRecentActivity().get(0).getId());
        assertEquals(EventType.DOWNLOAD_SUCCESS,
                result.getRecentActivity().get(0).getEventType());
        assertEquals("report.pdf", result.getRecentActivity().get(0).getFileName());
        assertEquals(now, result.getRecentActivity().get(0).getTimestamp());

        verify(fileRepository).countByOwnerId(ownerId);
        verify(routeRepository).countByFileOwnerId(ownerId);
        verify(routeEventRepository).countSuccessfulDownloadsByOwnerId(ownerId);
    }

    @Test
    void getActivityReturnsPaginatedActivityMetadata() {
        UUID eventId = UUID.randomUUID();
        DashboardActivityResponse activity = new DashboardActivityResponse(
                eventId,
                EventType.DOWNLOAD_FAILED,
                "video.mp4",
                LocalDateTime.now()
        );
        PageRequest pageable = PageRequest.of(1, 10);
        PageImpl<DashboardActivityResponse> page = new PageImpl<>(
                List.of(activity), pageable, 11
        );

        when(routeEventRepository.findActivityByOwnerId(
                ownerId,
                EventType.DOWNLOAD_FAILED,
                pageable
        )).thenReturn(page);

        DashboardActivityPageResponse result = dashboardService.getActivity(
                ownerId, 1, 10, EventType.DOWNLOAD_FAILED
        );

        assertEquals(1, result.getPage());
        assertEquals(10, result.getSize());
        assertEquals(11L, result.getTotalElements());
        assertEquals(2, result.getTotalPages());
        assertFalse(result.isFirst());
        assertTrue(result.isLast());
        assertEquals(1, result.getContent().size());
        assertEquals(eventId, result.getContent().get(0).getId());
        assertEquals(EventType.DOWNLOAD_FAILED, result.getContent().get(0).getEventType());
        assertEquals("video.mp4", result.getContent().get(0).getFileName());
        assertNotNull(result.getContent().get(0).getTimestamp());

        verify(routeEventRepository).findActivityByOwnerId(
                ownerId, EventType.DOWNLOAD_FAILED, pageable
        );
    }

    @Test
    void getActivitySupportsUnfilteredFirstPage() {
        PageRequest pageable = PageRequest.of(0, 10);
        when(routeEventRepository.findActivityByOwnerId(ownerId, null, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        DashboardActivityPageResponse result = dashboardService.getActivity(
                ownerId, 0, 10, null
        );

        assertTrue(result.getContent().isEmpty());
        assertEquals(0, result.getPage());
        assertEquals(10, result.getSize());
        assertEquals(0L, result.getTotalElements());
        assertEquals(0, result.getTotalPages());
        assertTrue(result.isFirst());
        assertTrue(result.isLast());
    }
}
