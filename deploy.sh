#!/bin/bash
set -euo pipefail

# ── Dreissigacker MCP Server – Azure Deployment ──
#
# Prerequisites:
#   - Azure CLI installed and logged in (az login)
#   - Docker installed
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh

RESOURCE_GROUP="dreissigacker-mcp-rg"
LOCATION="westeurope"
ACR_NAME="dreissigackeracr"
IMAGE_NAME="dreissigacker-mcp-server"
CONTAINER_APP_NAME="dreissigacker-mcp"
CONTAINER_APP_ENV="dreissigacker-mcp-env"

echo "🍷 Deploying Dreissigacker MCP Server to Azure..."

# 1. Create Resource Group
echo "── Creating Resource Group..."
az group create \
  --name "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --output none

# 2. Create Azure Container Registry
echo "── Creating Container Registry..."
az acr create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ACR_NAME" \
  --sku Basic \
  --admin-enabled true \
  --output none

# 3. Build and push Docker image
echo "── Building and pushing Docker image..."
az acr build \
  --registry "$ACR_NAME" \
  --image "$IMAGE_NAME:latest" \
  --image "$IMAGE_NAME:$(date +%Y%m%d-%H%M%S)" \
  .

# 4. Get ACR credentials
ACR_LOGIN_SERVER=$(az acr show --name "$ACR_NAME" --query loginServer -o tsv)
ACR_USERNAME=$(az acr credential show --name "$ACR_NAME" --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name "$ACR_NAME" --query "passwords[0].value" -o tsv)

# 5. Create Container Apps Environment
echo "── Creating Container Apps Environment..."
az containerapp env create \
  --name "$CONTAINER_APP_ENV" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --output none 2>/dev/null || true

# 6. Create / Update Container App
echo "── Deploying Container App..."
az containerapp create \
  --name "$CONTAINER_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$CONTAINER_APP_ENV" \
  --image "$ACR_LOGIN_SERVER/$IMAGE_NAME:latest" \
  --registry-server "$ACR_LOGIN_SERVER" \
  --registry-username "$ACR_USERNAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 3000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 3 \
  --cpu 0.25 \
  --memory 0.5Gi \
  --env-vars "PORT=3000" \
  --output none 2>/dev/null || \
az containerapp update \
  --name "$CONTAINER_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --image "$ACR_LOGIN_SERVER/$IMAGE_NAME:latest" \
  --output none

# 7. Get the app URL
APP_URL=$(az containerapp show \
  --name "$CONTAINER_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "properties.configuration.ingress.fqdn" \
  -o tsv)

echo ""
echo "═══════════════════════════════════════════════"
echo "🍷 Dreissigacker MCP Server deployed!"
echo "═══════════════════════════════════════════════"
echo ""
echo "  App URL:     https://$APP_URL"
echo "  MCP endpoint: https://$APP_URL/mcp"
echo "  Health:       https://$APP_URL/health"
echo "  Discovery:    https://$APP_URL/.well-known/mcp.json"
echo ""
echo "── Custom Domain Setup ──"
echo "  To configure mcp.dreissigacker-wein.de:"
echo "  1. Add CNAME record: mcp.dreissigacker-wein.de → $APP_URL"
echo "  2. Run:"
echo "     az containerapp hostname add \\"
echo "       --name $CONTAINER_APP_NAME \\"
echo "       --resource-group $RESOURCE_GROUP \\"
echo "       --hostname mcp.dreissigacker-wein.de"
echo "     az containerapp hostname bind \\"
echo "       --name $CONTAINER_APP_NAME \\"
echo "       --resource-group $RESOURCE_GROUP \\"
echo "       --hostname mcp.dreissigacker-wein.de \\"
echo "       --environment $CONTAINER_APP_ENV \\"
echo "       --validation-method CNAME"
echo ""
