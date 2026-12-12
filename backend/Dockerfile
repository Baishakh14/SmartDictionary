
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy project file and restore dependencies
COPY ["smartdictionary.csproj", "./"]
RUN dotnet restore "smartdictionary.csproj"

# Copy source code and CA certificate
COPY . .

# Build and publish the backend
RUN dotnet publish "smartdictionary.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Copy published backend files
COPY --from=build /app/publish .

# Copy TiDB Cloud CA certificate
COPY --from=build /src/isrgrootx1.pem .

# Configure backend port
ENV ASPNETCORE_URLS=http://+:10000
EXPOSE 10000

# Run backend
ENTRYPOINT ["dotnet", "smartdictionary.dll"]
