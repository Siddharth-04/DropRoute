package com.droproute.backend.dashboard;

import org.springframework.data.domain.Page;

import java.util.List;

public class DashboardActivityPageResponse {

    private List<DashboardActivityResponse> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean first;
    private boolean last;

    public DashboardActivityPageResponse(Page<DashboardActivityResponse> result) {
        this.content = result.getContent();
        this.page = result.getNumber();
        this.size = result.getSize();
        this.totalElements = result.getTotalElements();
        this.totalPages = result.getTotalPages();
        this.first = result.isFirst();
        this.last = result.isLast();
    }

    public List<DashboardActivityResponse> getContent() {
        return content;
    }

    public int getPage() {
        return page;
    }

    public int getSize() {
        return size;
    }

    public long getTotalElements() {
        return totalElements;
    }

    public int getTotalPages() {
        return totalPages;
    }

    public boolean isFirst() {
        return first;
    }

    public boolean isLast() {
        return last;
    }
}
