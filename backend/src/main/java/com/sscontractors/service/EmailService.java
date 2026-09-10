package com.sscontractors.service;

import com.sscontractors.model.ContactEnquiry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${notification.email.to}")
    private String notificationTo;

    @Value("${notification.email.from}")
    private String notificationFrom;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async
    public void sendEnquiryNotification(ContactEnquiry enquiry) {
        try {
            if (notificationTo == null || notificationTo.isBlank()) {
                log.warn("Notification email recipient not configured. Skipping email.");
                return;
            }

            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(notificationFrom);
            message.setTo(notificationTo);
            message.setSubject("New Enquiry — SS Contractors");
            message.setText(buildEmailBody(enquiry));

            mailSender.send(message);
            log.info("Enquiry notification email sent for: {}", enquiry.getName());
        } catch (Exception e) {
            log.error("Failed to send enquiry notification email", e);
        }
    }

    private String buildEmailBody(ContactEnquiry enquiry) {
        StringBuilder sb = new StringBuilder();
        sb.append("New Enquiry — SS Contractors\n");
        sb.append("================================\n\n");
        sb.append("Name: ").append(enquiry.getName()).append("\n");
        sb.append("Company: ").append(defaultIfNull(enquiry.getCompany())).append("\n");
        sb.append("Phone: ").append(defaultIfNull(enquiry.getPhone())).append("\n");
        sb.append("Email: ").append(enquiry.getEmail()).append("\n");
        sb.append("Project Type: ").append(defaultIfNull(enquiry.getProjectType())).append("\n");
        sb.append("Location: ").append(defaultIfNull(enquiry.getLocation())).append("\n");
        sb.append("Area: ").append(defaultIfNull(enquiry.getArea())).append("\n");
        sb.append("\nMessage:\n").append(defaultIfNull(enquiry.getMessage())).append("\n");
        sb.append("\n================================\n");
        sb.append("This is an automated notification from the SS Contractors website.");
        return sb.toString();
    }

    private String defaultIfNull(String value) {
        return value != null ? value : "—";
    }
}
