package com.droproute.backend.route;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RouteRepository extends JpaRepository<Route, UUID> {
    @EntityGraph(attributePaths = "file")
    Optional<Route> findBySecureToken(String secureToken);

    boolean existsBySecureToken(String secureToken);
    List<Route> findAllByFileOwnerId(UUID ownerId);
    Optional<Route> findByIdAndFileOwnerId(UUID routeId, UUID ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Route r WHERE r.id = :routeId")
    Optional<Route> findByIdForUpdate(
            @Param("routeId") UUID routeId
    );

    long countByFileOwnerId(UUID ownerId);

    long countByFileOwnerIdAndStatus(UUID ownerId, RouteStatus status);

    List<Route> findTop5ByFileOwnerIdAndStatusOrderByCreatedAtDesc(
            UUID ownerId,
            RouteStatus status
    );
}
