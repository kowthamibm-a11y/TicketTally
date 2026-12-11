package com.example.demo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${app.cors.allowed-origins}")
    private String[] allowedOrigins;

    @Override
    @SuppressWarnings("deprecation")
    public void configurePathMatch(@NonNull PathMatchConfigurer configurer) {

        configurer.setUseTrailingSlashMatch(true);
    }

    @Override
    public void addCorsMappings(@NonNull CorsRegistry registry) {

        registry
                .addMapping("/**")

                .allowedOrigins(allowedOrigins)

                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")

                .allowedHeaders("*");
    }
}
