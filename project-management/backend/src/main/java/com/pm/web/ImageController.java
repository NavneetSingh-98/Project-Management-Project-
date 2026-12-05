package com.pm.web;

import com.pm.model.User;
import com.pm.model.StoredImage;
import com.pm.service.ImageService;
import com.pm.service.ViewService;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ImageController {
    private final ImageService service;

    public ImageController(ImageService service) {
        this.service = service;
    }

    @PostMapping("/workspaces/{id}/image")
    public void upload(@AuthenticationPrincipal User me, @PathVariable String id,
                       @RequestParam("file") MultipartFile file) {
        service.upload(id, me, file);
    }

    @DeleteMapping("/workspaces/{id}/image")
    public void remove(@AuthenticationPrincipal User me, @PathVariable String id) {
        service.remove(id, me);
    }

    @PostMapping("/auth/me/image")
    public Map<String, Object> uploadAvatar(@AuthenticationPrincipal User me,
                                            @RequestParam("file") MultipartFile file) {
        return ViewService.user(service.uploadAvatar(me, file));
    }

    @DeleteMapping("/auth/me/image")
    public Map<String, Object> removeAvatar(@AuthenticationPrincipal User me) {
        return ViewService.user(service.removeAvatar(me));
    }

    @GetMapping("/images/{imageId}")
    public ResponseEntity<byte[]> image(@PathVariable String imageId) {
        StoredImage image = service.get(imageId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)))
                .body(image.data);
    }
}
