package com.droproute.backend.policy;

import com.droproute.backend.route.Route;
import com.droproute.backend.route.RouteRepository;
import com.droproute.backend.route.RouteStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class DownloadLimitService {

    private final RouteRepository routeRepository;
    private final PolicyRepository policyRepository;

    public DownloadLimitService(
            RouteRepository routeRepository,
            PolicyRepository policyRepository
    ) {
        this.routeRepository = routeRepository;
        this.policyRepository = policyRepository;
    }


    @Transactional
    public void reserveDownload(UUID routeId) {

        Route route = routeRepository.findByIdForUpdate(routeId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Route not found"));

        if (route.getStatus() != RouteStatus.ACTIVE) {
            throw new IllegalArgumentException("Route is not active");
        }

        Policy downloadLimitPolicy = policyRepository
                .findAllByRouteId(routeId)
                .stream()
                .filter(policy ->
                        policy.getPolicyType() == PolicyType.DOWNLOAD_LIMIT)
                .findFirst()
                .orElse(null);

        // Enforce the limit only when configured.
        if (downloadLimitPolicy != null) {

            int limit = Integer.parseInt(
                    downloadLimitPolicy.getPolicyValue()
            );

            if (route.getDownloadCount() >= limit) {
                throw new IllegalArgumentException(
                        "Download limit has been reached"
                );
            }
        }

        // Count every authorized download, even without a limit policy.
        route.setDownloadCount(route.getDownloadCount() + 1);

        routeRepository.save(route);
    }

}
