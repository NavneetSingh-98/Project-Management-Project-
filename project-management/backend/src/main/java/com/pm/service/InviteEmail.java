package com.pm.service;

import com.pm.model.Role;
import org.springframework.web.util.HtmlUtils;

/** The workspace invitation email: an HTML design plus a plain-text copy. */
public record InviteEmail(String inviter, String workspace, Role role, String recipient, String link) {

    public String subject() {
        return inviter + " invited you to join " + workspace;
    }

    public String text() {
        return """
                Hello,

                %s invited you to join the workspace "%s" as %s.

                Accept the invitation:
                %s

                Sign in or register with %s. This link is valid for 7 days.
                If you were not expecting this, you can ignore this email.
                """.formatted(inviter, workspace, roleName(), link, recipient);
    }

    public String html() {
        // names are typed by users, so they are escaped before going into HTML
        return """
                <!DOCTYPE html>
                <html lang="en">
                <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px;">
                    <tr><td align="center">
                      <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;">
                        <tr><td style="background:#2563eb;border-radius:12px 12px 0 0;padding:20px 32px;color:#ffffff;font-size:18px;font-weight:bold;">Project Management</td></tr>
                        <tr><td style="padding:32px;">
                          <h1 style="margin:0 0 16px;font-size:22px;">You're invited!</h1>
                          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;"><strong>%s</strong> invited you to join a workspace.</p>
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;border-radius:8px;margin-bottom:24px;">
                            <tr><td style="padding:16px;font-size:14px;line-height:1.8;word-break:break-word;">
                              Workspace: <strong>%s</strong><br>
                              Your role: <strong>%s</strong>
                            </td></tr>
                          </table>
                          <a href="%s" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:12px 28px;border-radius:8px;">Accept invitation</a>
                          <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#52525b;">Sign in or register with <strong>%s</strong>. This link is valid for 7 days.</p>
                          <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#71717a;word-break:break-all;">Button not working? Copy this link into your browser:<br>%s</p>
                        </td></tr>
                        <tr><td style="border-top:1px solid #e4e4e7;padding:16px 32px;font-size:12px;color:#71717a;">If you were not expecting this invitation, you can ignore this email.</td></tr>
                      </table>
                    </td></tr>
                  </table>
                </body>
                </html>
                """.formatted(escape(inviter), escape(workspace), roleName(), escape(link), escape(recipient), escape(link));
    }

    private String roleName() {
        return role == Role.ADMIN ? "Admin" : "Member";
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }
}
