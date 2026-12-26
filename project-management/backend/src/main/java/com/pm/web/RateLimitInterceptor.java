package com.pm.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final int LIMIT = 10;
    private static final long WINDOW_MS = 60_000;

    private record Window(long start, int count) {}

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if ("OPTIONS".equals(request.getMethod())) return true;

        long now = System.currentTimeMillis();
        Window window = windows.compute(userKey(request), (key, old) ->
                old == null || now - old.start() >= WINDOW_MS
                        ? new Window(now, 1)
                        : new Window(old.start(), old.count() + 1));

        if (window.count() > LIMIT) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Too many AI requests. Please wait a minute.\"}");
            return false;
        }
        return true;
    }

    private String userKey(HttpServletRequest request) {
        if (request.getUserPrincipal() != null) return request.getUserPrincipal().getName();
        String token = request.getHeader("Authorization");
        return token != null ? token : request.getRemoteAddr();
    }
}