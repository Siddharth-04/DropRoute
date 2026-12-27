package com.droproute.backend.dashboard;

import com.droproute.backend.event.EventType;
import com.droproute.backend.event.RouteEvent;
import com.droproute.backend.event.RouteEventRepository;
import com.droproute.backend.file.File;
import com.droproute.backend.file.FileRepository;
import com.droproute.backend.file.FileResponse;
import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteRepository;
import com.droproute.backend.route.RouteResponse;
import com.droproute.backend.route.RouteStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DashboardService {

    private final FileRepository fileRepository;
    private final RouteRepository routeRepository;
    private final RouteEventRepository routeEventRepository;

    @Value("${app.base-url}")
    private String appBaseUrl;

    public DashboardService(
            FileRepository fileRepository,
            RouteRepository routeRepository,
            RouteEventRepository routeEventRepository
    ) {
        this.fileRepository = fileRepository;
        this.routeRepository = routeRepository;
        this.routeEventRepository = routeEventRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(UUID ownerId) {

        long totalFiles = fileRepository.countByOwnerId(ownerId);
        long totalRoutes = routeRepository.countByFileOwnerId(ownerId);
        long activeRoutes = routeRepository
                .countByFileOwnerIdAndStatus(ownerId, RouteStatus.ACTIVE);
        long totalDownloads =
                routeEventRepository.countSuccessfulDownloadsByOwnerId(ownerId);

        List<FileResponse> recentFiles = fileRepository
                .findTop5ByOwnerIdOrderByCreatedAtDesc(ownerId)
                .stream()
                .map(this::toFileResponse)
                .toList();

        List<RouteResponse> activeRoutesList = routeRepository
                .findTop5ByFileOwnerIdAndStatusOrderByCreatedAtDesc(
                        ownerId,
                        RouteStatus.ACTIVE
                )
                .stream()
                .map(this::toRouteResponse)
                .toList();

        List<DashboardActivityResponse> recentActivity = routeEventRepository
                .findRecentByOwnerId(ownerId, PageRequest.of(0, 10))
                .stream()
                .map(this::toActivityResponse)
                .toList();

        return new DashboardSummaryResponse(
                totalFiles,
                totalRoutes,
                activeRoutes,
                totalDownloads,
                recentFiles,
                activeRoutesList,
                recentActivity
        );
    }

    @Transactional(readOnly = true)
    public DashboardActivityPageResponse getActivity(
            UUID ownerId,
            int page,
            int size,
            EventType eventType
    ) {
        Page<DashboardActivityResponse> activityPage =
                routeEventRepository.findActivityByOwnerId(
                        ownerId,
                        eventType,
                        PageRequest.of(page, size)
                );

        return new DashboardActivityPageResponse(activityPage);
    }

    private FileResponse toFileResponse(File file) {
        return new FileResponse(
                file.getId(),
                file.getOriginalName(),
                file.getSize(),
                file.getContentType(),
                file.getChecksum(),
                file.getCreatedAt()
        );
    }

    private RouteResponse toRouteResponse(Route route) {
        String secureLink = appBaseUrl.replaceAll("/+$", "")
                + "/d/" + route.getSecureToken();

        return new RouteResponse(
                route.getId(),
                route.getFile().getId(),
                route.getSecureToken(),
                secureLink,
                route.getStatus(),
                route.getCreatedAt(),
                route.getExpiresAt(),
                route.getRevokedAt(),
                route.getDownloadCount()
        );
    }

    private DashboardActivityResponse toActivityResponse(RouteEvent event) {
        return new DashboardActivityResponse(
                event.getId(),
                event.getEventType(),
                event.getRoute().getFile().getOriginalName(),
                event.getTimestamp()
        );
    }
}
