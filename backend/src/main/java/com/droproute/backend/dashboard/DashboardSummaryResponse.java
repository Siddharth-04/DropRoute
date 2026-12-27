package com.droproute.backend.dashboard;

import com.droproute.backend.file.FileResponse;
import com.droproute.backend.route.RouteResponse;

import java.util.List;

public class DashboardSummaryResponse {

    private long totalFiles;
    private long totalRoutes;
    private long activeRoutes;
    private long totalDownloads;

    private List<FileResponse> recentFiles;
    private List<RouteResponse> activeRoutesList;
    private List<DashboardActivityResponse> recentActivity;

    public DashboardSummaryResponse(
            long totalFiles,
            long totalRoutes,
            long activeRoutes,
            long totalDownloads,
            List<FileResponse> recentFiles,
            List<RouteResponse> activeRoutesList,
            List<DashboardActivityResponse> recentActivity
    ) {
        this.totalFiles = totalFiles;
        this.totalRoutes = totalRoutes;
        this.activeRoutes = activeRoutes;
        this.totalDownloads = totalDownloads;
        this.recentFiles = recentFiles;
        this.activeRoutesList = activeRoutesList;
        this.recentActivity = recentActivity;
    }

    public long getTotalFiles() {
        return totalFiles;
    }

    public long getTotalRoutes() {
        return totalRoutes;
    }

    public long getActiveRoutes() {
        return activeRoutes;
    }

    public long getTotalDownloads() {
        return totalDownloads;
    }

    public List<FileResponse> getRecentFiles() {
        return recentFiles;
    }

    public List<RouteResponse> getActiveRoutesList() {
        return activeRoutesList;
    }

    public List<DashboardActivityResponse> getRecentActivity() {
        return recentActivity;
    }
}