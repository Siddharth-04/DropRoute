package com.droproute.backend.route;

import java.time.LocalDateTime;
import java.util.UUID;

public class DeliveryPreviewResponse {

    private UUID fileId;
    private String fileName;
    private Long fileSize;
    private String contentType;
    private LocalDateTime expiresAt;

    private boolean passwordRequired;
    private boolean emailRequired;
    private int downloadCount;
    private Integer downloadLimit;

    public DeliveryPreviewResponse(
            UUID fileId,
            String fileName,
            Long fileSize,
            String contentType,
            LocalDateTime expiresAt,
            boolean passwordRequired,
            boolean emailRequired,
            int downloadCount,
            Integer downloadLimit
    ) {
        this.fileId = fileId;
        this.fileName = fileName;
        this.fileSize = fileSize;
        this.contentType = contentType;
        this.expiresAt = expiresAt;
        this.passwordRequired = passwordRequired;
        this.emailRequired = emailRequired;
        this.downloadCount = downloadCount;
        this.downloadLimit = downloadLimit;
    }

    public int getDownloadCount() {
        return downloadCount;
    }

    public Integer getDownloadLimit() {
        return downloadLimit;
    }

    public UUID getFileId() {
        return fileId;
    }

    public String getFileName() {
        return fileName;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public String getContentType() {
        return contentType;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public boolean isPasswordRequired() {
        return passwordRequired;
    }

    public boolean isEmailRequired() {
        return emailRequired;
    }
}