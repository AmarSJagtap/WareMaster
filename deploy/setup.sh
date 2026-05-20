#!/bin/bash
# WarePro EC2 Deployment Script for Ubuntu 22.04/24.04
# Run as: sudo bash deploy/setup.sh
set -euo pipefail

echo "============================================="
echo "  WarePro 3PL — EC2 Deployment Setup"
echo "============================================="

# --- 1. System updates ---
echo "[1/8] Updating system packages..."
apt-get update -y && apt-get upgrade -y

# --- 2. Install .NET 8 SDK ---
echo "[2/8] Installing .NET 8..."
apt-get install -y dotnet-sdk-8.0 || {
    # Fallback: Microsoft repo
    wget https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/packages-microsoft-prod.deb -O /tmp/packages-microsoft-prod.deb
    dpkg -i /tmp/packages-microsoft-prod.deb
    apt-get update -y
    apt-get install -y dotnet-sdk-8.0
}

# --- 3. Install PostgreSQL ---
echo "[3/8] Installing PostgreSQL..."
apt-get install -y postgresql postgresql-contrib
systemctl enable postgresql
systemctl start postgresql

# --- 4. Create PostgreSQL database & user ---
echo "[4/8] Setting up database..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='warepro'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE USER warepro WITH PASSWORD 'MyStrongPass123';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='wareprodb'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE DATABASE wareprodb OWNER warepro;"

# --- 5. Install Nginx ---
echo "[5/8] Installing Nginx..."
apt-get install -y nginx
systemctl enable nginx

# --- 6. Create warepro system user ---
echo "[6/8] Creating service user..."
id -u warepro &>/dev/null || useradd -r -s /bin/false warepro

# --- 7. Deploy application ---
APP_DIR="/opt/warepro"
echo "[7/8] Deploying application to ${APP_DIR}..."

# Clone or update from GitHub
if [ -d "${APP_DIR}/.git" ]; then
    cd "${APP_DIR}"
    git pull origin main
else
    rm -rf "${APP_DIR}"
    git clone https://github.com/AmarSJagtap/WareMaster.git "${APP_DIR}"
fi

# Build backend
cd "${APP_DIR}/backend/WarePro.API"
dotnet publish -c Release -o bin/Release/net8.0/publish

# Set ownership
chown -R warepro:warepro "${APP_DIR}"

# --- 8. Configure services ---
echo "[8/8] Configuring Nginx and systemd..."

# Nginx config
cp "${APP_DIR}/deploy/nginx-warepro.conf" /etc/nginx/sites-available/warepro
ln -sf /etc/nginx/sites-available/warepro /etc/nginx/sites-enabled/warepro
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx

# Systemd service
cp "${APP_DIR}/deploy/warepro.service" /etc/systemd/system/warepro.service
systemctl daemon-reload
systemctl enable warepro
systemctl restart warepro

# --- Update CORS for public IP ---
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "YOUR_EC2_IP")
APPSETTINGS="${APP_DIR}/backend/WarePro.API/appsettings.json"

# Add public IP to CORS origins
if ! grep -q "${PUBLIC_IP}" "${APPSETTINGS}" 2>/dev/null; then
    sed -i "s|\"Cors\": {|\"Cors\": {\n    \"AllowedOrigins\": [\"http://${PUBLIC_IP}\", \"http://localhost:3000\"],|" "${APPSETTINGS}" 2>/dev/null || true
fi

# Update API base URL in frontend
FRONTEND_API="${APP_DIR}/frontend/js/api.js"
echo "Frontend API will auto-detect server hostname — no change needed."

# Restart after config update
systemctl restart warepro

echo ""
echo "============================================="
echo "  Deployment Complete!"
echo "============================================="
echo ""
echo "  Frontend: http://${PUBLIC_IP}/"
echo "  API:      http://${PUBLIC_IP}/api/"
echo "  Swagger:  http://${PUBLIC_IP}/api/swagger (dev only)"
echo ""
echo "  Useful commands:"
echo "    sudo systemctl status warepro    # Check API status"
echo "    sudo journalctl -u warepro -f    # View API logs"
echo "    sudo systemctl restart warepro   # Restart API"
echo "    sudo systemctl restart nginx     # Restart Nginx"
echo ""
