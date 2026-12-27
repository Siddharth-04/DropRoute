package com.droproute.backend.dashboard;

import com.droproute.backend.event.EventType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DashboardControllerTest {

    private DashboardService dashboardService;
    private DashboardController dashboardController;
    private Authentication authentication;
    private UUID ownerId;

    @BeforeEach
    void setUp() {
        dashboardService = mock(DashboardService.class);
        dashboardController = new DashboardController(dashboardService);
        authentication = mock(Authentication.class);
        ownerId = UUID.randomUUID();
        when(authentication.getPrincipal()).thenReturn(ownerId);
    }

    @Test
    void getSummaryReturnsSummaryForAuthenticatedOwner() {
        DashboardSummaryResponse summary = mock(DashboardSummaryResponse.class);
        when(dashboardService.getSummary(ownerId)).thenReturn(summary);

        ResponseEntity<DashboardSummaryResponse> response =
                dashboardController.getSummary(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(summary, response.getBody());
        verify(dashboardService).getSummary(ownerId);
    }

    @Test
    void getActivityReturnsRequestedPageAndFilter() {
        DashboardActivityPageResponse page = mock(DashboardActivityPageResponse.class);
        when(dashboardService.getActivity(ownerId, 2, 20, EventType.DOWNLOAD_SUCCESS))
                .thenReturn(page);

        ResponseEntity<DashboardActivityPageResponse> response =
                dashboardController.getActivity(
                        authentication, 2, 20, EventType.DOWNLOAD_SUCCESS
                );

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(page, response.getBody());
        verify(dashboardService).getActivity(
                ownerId, 2, 20, EventType.DOWNLOAD_SUCCESS
        );
    }

    @Test
    void getActivityRejectsNegativePage() {
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> dashboardController.getActivity(authentication, -1, 10, null)
        );

        assertEquals("Page index cannot be negative", exception.getMessage());
        verifyNoInteractions(dashboardService);
    }

    @Test
    void getActivityRejectsPageSizeBelowOne() {
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> dashboardController.getActivity(authentication, 0, 0, null)
        );

        assertEquals("Page size must be between 1 and 50", exception.getMessage());
        verifyNoInteractions(dashboardService);
    }

    @Test
    void getActivityRejectsPageSizeAboveFifty() {
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> dashboardController.getActivity(authentication, 0, 51, null)
        );

        assertEquals("Page size must be between 1 and 50", exception.getMessage());
        verifyNoInteractions(dashboardService);
    }
}
