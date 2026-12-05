package com.pm.service;

import com.pm.model.User;
import com.pm.model.Workspace;
import com.pm.model.StoredImage;
import com.pm.repo.StoredImageRepository;
import com.pm.repo.UserRepository;
import com.pm.repo.WorkspaceRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/** Workspace pictures and profile photos are stored in MongoDB, at most 2 MB each. */
@Service
public class ImageService {
    private final StoredImageRepository images;
    private final WorkspaceRepository workspaces;
    private final AccessService access;
    private final UserRepository users;
    private static final String URL_PREFIX = "/api/images/";

    public ImageService(StoredImageRepository images, WorkspaceRepository workspaces, AccessService access,
                        UserRepository users) {
        this.users = users;
        this.images = images;
        this.workspaces = workspaces;
        this.access = access;
    }

    public void upload(String workspaceId, User me, MultipartFile file) {
        Workspace workspace = access.adminWorkspace(workspaceId, me);
        replace(workspace, store(file));
    }

    /** People can only change their own photo: the user comes from the login token. */
    public User uploadAvatar(User me, MultipartFile file) {
        return setAvatar(me, URL_PREFIX + store(file));
    }

    public User removeAvatar(User me) {
        return setAvatar(me, "");
    }

    private User setAvatar(User me, String url) {
        String old = me.image;
        me.image = url;
        users.save(me);
        if (old != null && old.startsWith(URL_PREFIX)) {
            images.deleteById(old.substring(URL_PREFIX.length()));
        }
        return me;
    }

    private String store(MultipartFile file) {
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read the file");
        }
        StoredImage image = new StoredImage();
        image.id = UUID.randomUUID().toString();
        image.contentType = detectType(data);
        image.data = data;
        images.save(image);
        return image.id;
    }

    public void remove(String workspaceId, User me) {
        replace(access.adminWorkspace(workspaceId, me), null);
    }

    public StoredImage get(String id) {
        return images.findById(id).orElseThrow(() -> ApiException.notFound("Image"));
    }

    private void replace(Workspace workspace, String imageId) {
        String old = workspace.imageId;
        workspace.imageId = imageId;
        workspace.updatedAt = Instant.now();
        workspaces.save(workspace);
        if (old != null) {
            images.deleteById(old);
        }
    }

    /** Looks at the file's first bytes. The name and type sent by the browser cannot be trusted. */
    static String detectType(byte[] d) {
        if (startsWith(d, 0, 0x89, 'P', 'N', 'G')) return "image/png";
        if (startsWith(d, 0, 0xFF, 0xD8, 0xFF)) return "image/jpeg";
        if (startsWith(d, 0, 'G', 'I', 'F', '8')) return "image/gif";
        if (d.length >= 12 && startsWith(d, 0, 'R', 'I', 'F', 'F')
                && Arrays.equals(Arrays.copyOfRange(d, 8, 12), "WEBP".getBytes(StandardCharsets.US_ASCII))) {
            return "image/webp";
        }
        throw ApiException.badRequest("Only PNG, JPG, GIF or WEBP images are allowed");
    }

    private static boolean startsWith(byte[] data, int from, int... expected) {
        if (data.length < from + expected.length) return false;
        for (int i = 0; i < expected.length; i++) {
            if ((data[from + i] & 0xFF) != expected[i]) return false;
        }
        return true;
    }
}
