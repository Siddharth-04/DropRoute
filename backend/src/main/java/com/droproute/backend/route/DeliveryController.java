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
import com.droproute.backend.policy.Policy;
import com.droproute.backend.policy.PolicyRepository;
import com.droproute.backend.policy.PolicyType;
import java.util.List;
import java.io.IOException;
import java.io.InputStream;
import org.springframework.http.ContentDisposition;

@RestController
public class DeliveryController {

    private final RouteService routeService;
    private final FileStorageService fileStorageService;
    private final PolicyEnforcementService policyEnforcementService;
    private final DownloadLimitService downloadLimitService;
    private final RouteEventService routeEventService;
    private final PolicyRepository policyRepository;

    public DeliveryController(
            RouteService routeService,
            FileStorageService fileStorageService,
            PolicyEnforcementService policyEnforcementService,
            DownloadLimitService downloadLimitService,
            RouteEventService routeEventService, PolicyRepository policyRepository
    ) {
        this.routeService = routeService;
        this.fileStorageService = fileStorageService;
        this.policyEnforcementService = policyEnforcementService;
        this.downloadLimitService = downloadLimitService;
        this.routeEventService = routeEventService;
        this.policyRepository = policyRepository;
    }

    @GetMapping("/d/{token}")
    public ResponseEntity<DeliveryPreviewResponse> previewFile(@PathVariable String token){
        Route route = routeService.getActiveRouteByToken(token);

        List<Policy> policies =
                policyRepository.findAllByRouteId(route.getId());

        boolean passwordRequired = policies.stream()
                .anyMatch(policy ->
                        policy.getPolicyType() == PolicyType.PASSWORD);

        boolean emailRequired = policies.stream()
                .anyMatch(policy ->
                        policy.getPolicyType() == PolicyType.EMAIL_RESTRICTION);
        Integer downloadLimit = policies.stream()
                .filter(policy ->
                        policy.getPolicyType() == PolicyType.DOWNLOAD_LIMIT)
                .map(policy -> Integer.valueOf(policy.getPolicyValue()))
                .findFirst()
                .orElse(null);

        DeliveryPreviewResponse response = new DeliveryPreviewResponse(
                route.getFile().getId(),
                route.getFile().getOriginalName(),
                route.getFile().getSize(),
                route.getFile().getContentType(),
                route.getExpiresAt(),
                passwordRequired,
                emailRequired,
                route.getDownloadCount(),
                downloadLimit
        );

        return ResponseEntity.ok(response);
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

            Resource resource = fileStorageService.load(
                    route.getFile().getStoragePath()
            );

            downloadLimitService.reserveDownload(route.getId());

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
                            ContentDisposition.attachment()
                                    .filename(route.getFile().getOriginalName())
                                    .build()
                                    .toString()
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
