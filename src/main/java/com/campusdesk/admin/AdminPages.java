package com.campusdesk.admin;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** The start address of the admin panel, and the addresses of the admin pages in version 1.0.0. */
@Configuration
class AdminPages implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/admin").setViewName("forward:/admin/index.html");
        registry.addRedirectViewController("/admin/", "/admin");
        registry.addRedirectViewController("/admin.html", "/admin");
        registry.addRedirectViewController("/usage.html", "/admin/usage.html");
    }
}
