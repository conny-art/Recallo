package com.csit321.g3.defenders.recallo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.springframework.http.HttpStatus.BAD_GATEWAY;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.PAYLOAD_TOO_LARGE;
import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

@Service
public class SupabaseStorageService {
    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".doc", ".docx", ".txt");
    private static final int SIGNED_URL_SECONDS = 3600;

    private final RestClient restClient;
    private final String supabaseUrl;
    private final String bucket;
    private final String serviceRoleKey;
    private volatile boolean bucketEnsured;

    @Autowired
    public SupabaseStorageService(
            @Value("${supabase.url:}") String supabaseUrl,
            @Value("${supabase.storage.bucket:syllabi}") String bucket,
            @Value("${supabase.service-role-key:}") String serviceRoleKey) {
        this(supabaseUrl, bucket, serviceRoleKey, RestClient.builder());
    }

    SupabaseStorageService(
            String supabaseUrl,
            String bucket,
            String serviceRoleKey,
            RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.build();
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.replaceAll("/+$", "");
        this.bucket = bucket;
        this.serviceRoleKey = serviceRoleKey;
    }

    public StoredFile uploadSyllabus(Long studentId, Long subjectId, MultipartFile file) {
        return uploadFile(studentId + "/" + subjectId, file);
    }

    public StoredFile uploadMaterial(Long studentId, Long topicId, MultipartFile file) {
        return uploadFile(studentId + "/materials/" + topicId, file);
    }

    private StoredFile uploadFile(String objectDirectory, MultipartFile file) {
        ensureConfigured();
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Choose a non-empty file");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(PAYLOAD_TOO_LARGE, "Files must be 20 MB or smaller");
        }

        String fileName = getSafeFileName(file.getOriginalFilename());
        int extensionIndex = fileName.lastIndexOf('.');
        String extension = extensionIndex < 0 ? "" : fileName.substring(extensionIndex).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(BAD_REQUEST, "Upload a PDF, DOC, DOCX, or TXT file");
        }

        String objectPath = objectDirectory + "/" + UUID.randomUUID() + extension;
        ensureBucket();
        try {
            restClient.post()
                    .uri(storageUrl() + "/object/" + bucket + "/" + objectPath)
                    .headers(this::addStorageHeaders)
                    .contentType(contentTypeFor(extension))
                    .header("x-upsert", "false")
                    .body(file.getBytes())
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw storageFailure("upload", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(BAD_GATEWAY, "Could not reach Supabase Storage", exception);
        } catch (IOException exception) {
            throw new ResponseStatusException(BAD_REQUEST, "Could not read the uploaded file", exception);
        }
        return new StoredFile(objectPath, fileName);
    }

    public String createSignedUrl(String objectPath) {
        ensureConfigured();
        try {
            Map<String, Object> response = restClient.post()
                    .uri(storageUrl() + "/object/sign/" + bucket + "/" + objectPath)
                    .headers(this::addStorageHeaders)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("expiresIn", SIGNED_URL_SECONDS))
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() { });
            Object path = response == null ? null : response.get("signedURL");
            if (!(path instanceof String signedPath) || signedPath.isBlank()) {
                throw new ResponseStatusException(BAD_GATEWAY, "Supabase Storage returned an invalid signed URL");
            }
            if (signedPath.startsWith("http")) {
                return signedPath;
            }
            if (signedPath.startsWith("/storage/v1/")) {
                return supabaseUrl + signedPath;
            }
            return storageUrl() + "/" + signedPath.replaceAll("^/+", "");
        } catch (RestClientResponseException exception) {
            throw storageFailure("signed URL generation", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(BAD_GATEWAY, "Could not reach Supabase Storage", exception);
        }
    }

    public byte[] downloadFile(String objectPath) {
        ensureConfigured();
        try {
            byte[] content = restClient.get()
                    .uri(storageUrl() + "/object/" + bucket + "/" + objectPath)
                    .headers(this::addStorageHeaders)
                    .retrieve()
                    .body(byte[].class);
            if (content == null || content.length == 0) {
                throw new ResponseStatusException(BAD_GATEWAY, "Supabase Storage returned an empty file");
            }
            return content;
        } catch (RestClientResponseException exception) {
            throw storageFailure("download", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(BAD_GATEWAY, "Could not reach Supabase Storage", exception);
        }
    }

    public void deleteFile(String objectPath) {
        ensureConfigured();
        try {
            restClient.method(HttpMethod.DELETE)
                    .uri(storageUrl() + "/object/" + bucket)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("prefixes", List.of(objectPath)))
                    .headers(this::addStorageHeaders)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw storageFailure("deletion", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(BAD_GATEWAY, "Could not reach Supabase Storage", exception);
        }
    }

    private void ensureBucket() {
        if (bucketEnsured) {
            return;
        }
        synchronized (this) {
            if (bucketEnsured) {
                return;
            }
            try {
                restClient.post()
                        .uri(storageUrl() + "/bucket")
                        .headers(this::addStorageHeaders)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("id", bucket, "name", bucket, "public", false))
                        .retrieve()
                        .toBodilessEntity();
                bucketEnsured = true;
            } catch (RestClientResponseException exception) {
                if (isAlreadyExists(exception)) {
                    bucketEnsured = true;
                } else {
                    throw storageFailure("bucket setup", exception);
                }
            } catch (ResourceAccessException exception) {
                throw new ResponseStatusException(BAD_GATEWAY, "Could not reach Supabase Storage", exception);
            }
        }
    }

    // Supabase Storage can report "already exists" as HTTP 400 with statusCode 409
    // in the JSON body, not only as a real HTTP 409.
    private static boolean isAlreadyExists(RestClientResponseException exception) {
        if (exception.getStatusCode().value() == 409) {
            return true;
        }
        String body = exception.getResponseBodyAsString();
        if (body == null) {
            return false;
        }
        String lower = body.toLowerCase(Locale.ROOT);
        return lower.contains("\"statuscode\":\"409\"")
                || lower.contains("duplicate")
                || lower.contains("already exists");
    }

    private void ensureConfigured() {
        if (!StringUtils.hasText(supabaseUrl) || !StringUtils.hasText(serviceRoleKey)
                || !bucket.matches("[a-z0-9][a-z0-9_-]{0,62}")) {
            throw new ResponseStatusException(
                    SERVICE_UNAVAILABLE,
                    "File storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and use a valid bucket name.");
        }
    }

    private String storageUrl() {
        return supabaseUrl + "/storage/v1";
    }

    private void addStorageHeaders(HttpHeaders headers) {
        headers.setBearerAuth(serviceRoleKey);
        headers.set("apikey", serviceRoleKey);
    }

    private static String getSafeFileName(String originalName) {
        if (!StringUtils.hasText(originalName)) {
            throw new ResponseStatusException(BAD_REQUEST, "The uploaded file must have a name");
        }
        String normalized = originalName.replace('\\', '/');
        String fileName = normalized.substring(normalized.lastIndexOf('/') + 1).trim();
        if (fileName.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "The uploaded file must have a name");
        }
        return fileName;
    }

    private static MediaType contentTypeFor(String extension) {
        return switch (extension) {
            case ".pdf" -> MediaType.APPLICATION_PDF;
            case ".doc" -> MediaType.parseMediaType("application/msword");
            case ".docx" -> MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
            case ".txt" -> MediaType.TEXT_PLAIN;
            default -> MediaType.APPLICATION_OCTET_STREAM;
        };
    }

    private static ResponseStatusException storageFailure(
            String operation,
            RestClientResponseException exception) {
        // Log Supabase's own reply so the real reason shows up in the backend console.
        log.warn("Supabase Storage {} failed: HTTP {} - {}",
                operation, exception.getStatusCode().value(), exception.getResponseBodyAsString());
        return new ResponseStatusException(
                BAD_GATEWAY,
                "Supabase Storage " + operation + " failed with HTTP " + exception.getStatusCode().value(),
                exception);
    }

    public record StoredFile(String objectPath, String fileName) {
    }
}