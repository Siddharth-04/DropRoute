package com.droproute.backend.route;

import com.droproute.backend.auth.User;
import com.droproute.backend.auth.UserRepository;
import com.droproute.backend.file.File;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RouteControllerTest {

    @Mock
    private RouteService routeService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private Authentication authentication;

    @InjectMocks
    private RouteController routeController;

    private UUID userId;
    private UUID routeId;
    private UUID fileId;
    private User user;
    private File file;
    private Route route;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        routeId = UUID.randomUUID();
        fileId = UUID.randomUUID();

        ReflectionTestUtils.setField(
                routeController,
                "appBaseUrl",
                "http://localhost:8080"
        );

        user = new User();
        user.setId(userId);
        user.setFullName("Test User");
        user.setEmail("test@example.com");

        file = new File();
        file.setId(fileId);

        route = new Route();
        route.setId(routeId);
        route.setFile(file);
        route.setSecureToken("test-secure-token");
        route.setStatus(RouteStatus.ACTIVE);
        route.setCreatedAt(LocalDateTime.now());
        route.setExpiresAt(LocalDateTime.now().plusDays(2));

        when(authentication.getPrincipal()).thenReturn(userId);
    }

    @Test
    void createRoute_shouldReturnCreatedResponse() {

        CreateRouteRequest request = new CreateRouteRequest();
        request.setFileId(fileId);
        request.setExpiresAt(route.getExpiresAt());
        request.setPassword("SecurePass123");
        request.setEmail("user@gmail.com");
        request.setDownloadLimit(5);

        when(userRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(routeService.createRoute(
                fileId,
                request.getExpiresAt(),
                request.getPassword(),
                request.getEmail(),
                request.getDownloadLimit(),
                user
        )).thenReturn(route);

        ResponseEntity<RouteResponse> response =
                routeController.createRoute(request, authentication);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(routeId, response.getBody().getId());
        assertEquals(fileId, response.getBody().getFileId());
        assertEquals(
                "test-secure-token",
                response.getBody().getSecureToken()
        );
        assertEquals(
                "http://localhost:8080/d/test-secure-token",
                response.getBody().getSecureLink()
        );
        assertEquals(RouteStatus.ACTIVE, response.getBody().getStatus());

        verify(routeService).createRoute(
                fileId,
                request.getExpiresAt(),
                "SecurePass123",
                "user@gmail.com",
                5,
                user
        );
    }

    @Test
    void createRoute_shouldThrowWhenUserNotFound() {

        CreateRouteRequest request = new CreateRouteRequest();
        request.setFileId(fileId);

        when(userRepository.findById(userId))
                .thenReturn(Optional.empty());

        assertThrows(
                IllegalArgumentException.class,
                () -> routeController.createRoute(request, authentication)
        );

        verifyNoInteractions(routeService);
    }

    @Test
    void getMyRoutes_shouldReturnRouteResponses() {

        when(routeService.getRoutesByOwnerId(userId))
                .thenReturn(List.of(route));

        ResponseEntity<List<RouteResponse>> response =
                routeController.getMyRoutes(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertEquals(routeId, response.getBody().get(0).getId());
        assertEquals(fileId, response.getBody().get(0).getFileId());
        assertEquals(
                "http://localhost:8080/d/test-secure-token",
                response.getBody().get(0).getSecureLink()
        );
    }

    @Test
    void getMyRoutes_shouldReturnEmptyListWhenNoRoutesExist() {

        when(routeService.getRoutesByOwnerId(userId))
                .thenReturn(List.of());

        ResponseEntity<List<RouteResponse>> response =
                routeController.getMyRoutes(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isEmpty());
    }

    @Test
    void getRouteById_shouldReturnRouteResponse() {

        when(routeService.getRouteById(routeId, userId))
                .thenReturn(route);

        ResponseEntity<RouteResponse> response =
                routeController.getRouteById(routeId, authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(routeId, response.getBody().getId());
        assertEquals(fileId, response.getBody().getFileId());
        assertEquals(
                route.getSecureToken(),
                response.getBody().getSecureToken()
        );
        assertEquals(
                "http://localhost:8080/d/test-secure-token",
                response.getBody().getSecureLink()
        );
    }

    @Test
    void updateRoute_shouldReturnUpdatedRouteResponse() {

        UpdateRouteRequest request = new UpdateRouteRequest();
        LocalDateTime newExpiry = LocalDateTime.now().plusDays(5);
        request.setExpiresAt(newExpiry);

        when(routeService.updateRoute(routeId, userId, newExpiry))
                .thenReturn(route);

        ResponseEntity<RouteResponse> response =
                routeController.updateRoute(
                        routeId,
                        request,
                        authentication
                );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(routeId, response.getBody().getId());
        assertEquals(
                "http://localhost:8080/d/test-secure-token",
                response.getBody().getSecureLink()
        );

        verify(routeService).updateRoute(routeId, userId, newExpiry);
    }

    @Test
    void revokeRoute_shouldReturnNoContent() {

        ResponseEntity<Void> response =
                routeController.revokeRoute(routeId, authentication);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());

        verify(routeService).revokeRoute(routeId, userId);
    }
}
