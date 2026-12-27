package com.droproute.backend.event;

import com.droproute.backend.dashboard.DashboardActivityResponse;
import com.droproute.backend.route.Route;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface RouteEventRepository extends JpaRepository<RouteEvent, UUID> {

    List<RouteEvent> findAllByRouteOrderByTimestampDesc(Route route);

    List<RouteEvent> findAllByRouteIdOrderByTimestampDesc(UUID routeId);

    @Query("""
            SELECT COUNT(e)
            FROM RouteEvent e
            WHERE e.route.file.owner.id = :ownerId
              AND e.eventType = com.droproute.backend.event.EventType.DOWNLOAD_SUCCESS
            """)
    long countSuccessfulDownloadsByOwnerId(@Param("ownerId") UUID ownerId);

    @Query("""
            SELECT e
            FROM RouteEvent e
            JOIN FETCH e.route r
            JOIN FETCH r.file f
            WHERE f.owner.id = :ownerId
            ORDER BY e.timestamp DESC
            """)
    List<RouteEvent> findRecentByOwnerId(
            @Param("ownerId") UUID ownerId,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT new com.droproute.backend.dashboard.DashboardActivityResponse(
                        e.id,
                        e.eventType,
                        f.originalName,
                        e.timestamp
                    )
                    FROM RouteEvent e
                    JOIN e.route r
                    JOIN r.file f
                    WHERE f.owner.id = :ownerId
                      AND (:eventType IS NULL OR e.eventType = :eventType)
                    ORDER BY e.timestamp DESC
                    """,
            countQuery = """
                    SELECT COUNT(e)
                    FROM RouteEvent e
                    JOIN e.route r
                    JOIN r.file f
                    WHERE f.owner.id = :ownerId
                      AND (:eventType IS NULL OR e.eventType = :eventType)
                    """
    )
    Page<DashboardActivityResponse> findActivityByOwnerId(
            @Param("ownerId") UUID ownerId,
            @Param("eventType") EventType eventType,
            Pageable pageable
    );
}
