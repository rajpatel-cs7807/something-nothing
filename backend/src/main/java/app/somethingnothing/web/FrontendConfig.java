package app.somethingnothing.web;

import java.io.IOException;
import java.time.Duration;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the built single-page app in production.
 *
 * <p>The Docker build copies the frontend into {@code classpath:/static/}. In development,
 * Vite serves the frontend and none of this is used.
 *
 * <ul>
 *   <li>{@code /assets/**}: file names carry content hashes, so they're cached for a year
 *       and marked immutable.</li>
 *   <li>Other real files ({@code favicon.svg}, {@code robots.txt}) are served as they are.</li>
 *   <li>Any other path without a file extension ({@code /space}, {@code /finale},
 *       {@code /admin}…) gets {@code index.html}, and the frontend router takes over. The
 *       shell is always revalidated, so a new deploy is picked up on the next visit.</li>
 *   <li>API and actuator paths never fall back to HTML: unknown ones stay 404.</li>
 * </ul>
 */
@Configuration
public class FrontendConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());

        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new SinglePageAppResolver());
    }

    /** Real files first; otherwise index.html for app routes. */
    static class SinglePageAppResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(String path, Resource location) throws IOException {
            Resource file = location.createRelative(path);
            if (file.exists() && file.isReadable()) {
                return file;
            }
            String lastSegment = path.substring(path.lastIndexOf('/') + 1);
            if (path.startsWith("api/") || path.equals("api") || path.startsWith("actuator") || lastSegment.contains(".")) {
                return null;
            }
            Resource shell = location.createRelative("index.html");
            return shell.exists() ? shell : null;
        }
    }
}
