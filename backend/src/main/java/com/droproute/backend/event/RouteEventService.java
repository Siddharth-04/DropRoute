
package com.droproute.backend.event;

import com.droproute.backend.route.Route;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class RouteEventService {

    private final RouteEventRepository routeEventRepository;

    public RouteEventService(RouteEventRepository routeEventRepository) {
        this.routeEventRepository = routeEventRepository;
    }

    public void logEvent(
            Route route,
            EventType eventType,
            String ipAddress,
            String userAgent
    ) {
        RouteEvent event = new RouteEvent();
        event.setRoute(route);
        event.setEventType(eventType);
        event.setIpAddress(ipAddress);
        event.setUserAgent(userAgent);
        event.setTimestamp(LocalDateTime.now());

        routeEventRepository.save(event);
    }

    public List<RouteEvent> getEvents(UUID routeId) {
        return routeEventRepository.findAllByRouteIdOrderByTimestampDesc(routeId);
    }
}
