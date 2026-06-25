FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app

# Copy Maven wrapper and pom.xml
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Download dependencies (offline)
RUN ./mvnw dependency:go-offline -B

# Copy source code and build JAR
COPY src src
RUN ./mvnw clean package -DskipTests

# Runtime image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Copy the built JAR from builder stage
COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080

# Environment variable for JWT secret (fallback can be provided at runtime)
ENV JWT_SECRET=changeme

ENTRYPOINT ["java", "-jar", "app.jar"]
