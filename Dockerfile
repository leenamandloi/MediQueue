# syntax=docker/dockerfile:1

# -------- Stage 1: Build with Eclipse Temurin Java 25 JDK --------
FROM eclipse-temurin:25-jdk AS builder
WORKDIR /app

# Copy Maven wrapper and pom.xml first to leverage layer caching
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

# Copy backend source only (local secrets, frontend, and IDE files excluded via .dockerignore)
COPY src src
RUN ./mvnw -B -DskipTests clean package \
    && JAR_FILE=$(ls target/*.jar | grep -v '\.original$' | head -n 1) \
    && cp "$JAR_FILE" /app/app.jar

# -------- Stage 2: Minimal runtime with Eclipse Temurin Java 25 JRE --------
FROM eclipse-temurin:25-jre AS runtime
WORKDIR /app

# Create a non-root user for running the application
RUN groupadd --system --gid 10001 mediqueue \
    && useradd --system --uid 10001 --gid mediqueue --no-create-home mediqueue

COPY --from=builder --chown=mediqueue:mediqueue /app/app.jar /app/app.jar

USER mediqueue

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"
EXPOSE 8080

# Use exec so SIGTERM reaches the Java process cleanly for graceful shutdown (SSE/DB pools)
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
