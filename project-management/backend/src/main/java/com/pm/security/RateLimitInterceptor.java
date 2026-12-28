package com.pm.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Allows 10 requests per minute for each IP address and endpoint group. */
@Component
public class RateLimitInterceptor implements HandlerInterceptor {
    private static final Logger log = LoggerFactory.getLogger(RateLimitInterceptor.class);
    private static final int LIMIT = 10;
    private static final int WINDOW_SECONDS = 60;

    // Counting and setting the expiry happen together in one step
    private static final DefaultRedisScript<Long> COUNT = new DefaultRedisScript<>("""
            local count = redis.call('INCR', KEYS[1])
            if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
            return count
            """, Long.class);

    private final StringRedisTemplate redis;

    public RateLimitInterceptor(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if ("OPTIONS".equals(request.getMethod())) return true;

        String group = request.getRequestURI().startsWith("/api/auth/") ? "auth" : "ai";
        String key = "rate:" + group + ":" + clientIp(request);

        try {
            Long count = redis.execute(COUNT, List.of(key), String.valueOf(WINDOW_SECONDS));
            if (count != null && count > LIMIT) {
                response.setStatus(429);
                response.setHeader("Retry-After", String.valueOf(WINDOW_SECONDS));
                response.setContentType("application/json");
                response.getWriter().write(
                        "{\"message\":\"Too many requests. Try again in a minute.\","
                                + "\"error\":\"Too many requests. Try again in a minute.\"}");
                return false;
            }
        } catch (RuntimeException e) {
            // If Redis is down, let the request through instead of breaking the app
            log.warn("Rate limit check failed: {}", e.getMessage());
        }
        return true;
    }

    // Render puts the visitor's address first in this header
    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        return forwarded == null ? request.getRemoteAddr() : forwarded.split(",")[0].trim();
    }
}