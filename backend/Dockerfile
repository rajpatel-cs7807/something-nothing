# syntax=docker/dockerfile:1
#
# The API: Spring Boot on a JRE, running as a non-root user.
#   docker build -t something-nothing-backend backend
#
# The frontend is a separate image (frontend/Dockerfile) whose nginx proxies /api here,
# so this image ships no static files. Tests aren't run here: run ./mvnw test first.

# --- Build ---------------------------------------------------------------------
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /src
# Dependencies first, so code changes don't re-download them.
COPY pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package && cp target/backend-*.jar /app.jar

# --- Runtime -------------------------------------------------------------------
FROM eclipse-temurin:25-jre
RUN groupadd --system app && useradd --system --gid app --uid 10001 app \
    && mkdir -p /data/voice-notes && chown app:app /data/voice-notes
WORKDIR /app
COPY --from=build /app.jar app.jar
USER app
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
