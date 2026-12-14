
package com.droproute.backend.route;

import com.droproute.backend.event.EventType;
import com.droproute.backend.event.RouteEventService;
import com.droproute.backend.file.FileStorageService;
import com.droproute.backend.policy.DownloadLimitService;
import com.droproute.backend.policy.PolicyEnforcementService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.io.InputStream;

@RestController
public class DeliveryController {

    private final RouteService routeService;
    private final FileStorageService fileStorageService;
    private final PolicyEnforcementService policyEnforcementService;
    private final DownloadLimitService downloadLimitService;
    private final RouteEventService routeEventService;

    public DeliveryController(
            RouteService routeService,
            FileStorageService fileStorageService,
            PolicyEnforcementService policyEnforcementService,
            DownloadLimitService downloadLimitService,
            RouteEventService routeEventService
    ) {
        this.routeService = routeService;
        this.fileStorageService = fileStorageService;
        this.policyEnforcementService = policyEnforcementService;
        this.downloadLimitService = downloadLimitService;
        this.routeEventService = routeEventService;
    }

    @GetMapping("/d/{token}")
    public ResponseEntity<StreamingResponseBody> downloadFile(
            @PathVariable String token,
            HttpServletRequest request
    ) {
        Route route = routeService.getActiveRouteByToken(token);

        return processDownload(route, null, null, request);
    }

    @PostMapping("/d/{token}/download")
    public ResponseEntity<StreamingResponseBody> downloadProtectedFile(
            @PathVariable String token,
            @RequestBody DownloadAccessRequest accessRequest,
            HttpServletRequest request
    ) {
        Route route = routeService.getActiveRouteByToken(token);

        return processDownload(
                route,
                accessRequest.getPassword(),
                accessRequest.getEmail(),
                request
        );
    }

    private ResponseEntity<StreamingResponseBody> processDownload(
            Route route,
            String password,
            String email,
            HttpServletRequest request
    ) {
        String ipAddress = request.getRemoteAddr();
        String userAgent = request.getHeader("User-Agent");

        routeEventService.logEvent(
                route,
                EventType.DOWNLOAD_STARTED,
                ipAddress,
                userAgent
        );

        try {
            policyEnforcementService.validateAccess(
                    route, password, email
            );

            downloadLimitService.reserveDownload(route.getId());

            Resource resource = fileStorageService.load(
                    route.getFile().getStoragePath()
            );

            StreamingResponseBody responseBody = outputStream -> {
                try (InputStream inputStream = resource.getInputStream()) {

                    inputStream.transferTo(outputStream);
                    outputStream.flush();

                    routeEventService.logEvent(
                            route,
                            EventType.DOWNLOAD_SUCCESS,
                            ipAddress,
                            userAgent
                    );

                } catch (IOException | RuntimeException exception) {

                    routeEventService.logEvent(
                            route,
                            EventType.DOWNLOAD_FAILED,
                            ipAddress,
                            userAgent
                    );

                    throw exception;
                }
            };

            return ResponseEntity.ok()
                    .contentType(
                            MediaType.parseMediaType(
                                    route.getFile().getContentType()
                            )
                    )
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" +
                                    route.getFile().getOriginalName() +
                                    "\""
                    )
                    .body(responseBody);

        } catch (RuntimeException exception) {

            routeEventService.logEvent(
                    route,
                    EventType.DOWNLOAD_FAILED,
                    ipAddress,
                    userAgent
            );

            throw exception;
        }
    }
}
