FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /build
ENV MAVEN_OPTS="-Xmx384m"
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests -Dmaven.resolver.transport=wagon -Dmaven.wagon.http.pool=false -Dmaven.wagon.http.retryHandler.count=5 -Daether.connector.basic.threads=2 package || (sleep 3 && mvn -B -U -DskipTests -Dmaven.resolver.transport=wagon -Dmaven.wagon.http.pool=false -Dmaven.wagon.http.retryHandler.count=5 -Daether.connector.basic.threads=2 package)

FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build /build/target/*.jar app.jar

EXPOSE 8083

ENTRYPOINT ["java", "-Xms96m", "-Xmx300m", "-XX:+UseSerialGC", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
