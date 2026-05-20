# WarePro — EC2 Deployment Guide

## Prerequisites
- AWS account
- SSH key pair (create in AWS Console → EC2 → Key Pairs)

---

## Step 1: Launch EC2 Instance

1. Go to **AWS Console → EC2 → Launch Instance**
2. Configure:
   - **Name:** `WarePro-Server`
   - **AMI:** Ubuntu 22.04 LTS (Free Tier eligible)
   - **Instance type:** `t2.micro` (Free Tier) or `t3.small` (recommended)
   - **Key pair:** Select your SSH key
   - **Network:** Allow SSH (22), HTTP (80), HTTPS (443)
     - Edit Security Group → Add rules:
       ```
       SSH    | TCP | 22  | My IP
       HTTP   | TCP | 80  | 0.0.0.0/0
       HTTPS  | TCP | 443 | 0.0.0.0/0
       ```
   - **Storage:** 20 GB gp3

3. Click **Launch Instance**

---

## Step 2: Connect to EC2

```bash
# Replace with your key file and EC2 public IP
ssh -i "your-key.pem" ubuntu@<EC2-PUBLIC-IP>
```

---

## Step 3: Deploy (One Command)

```bash
# Clone the repo and run the setup script
sudo apt-get install -y git
git clone https://github.com/AmarSJagtap/WareMaster.git /tmp/warepro
sudo bash /tmp/warepro/deploy/setup.sh
```

This single script will:
- Install .NET 8, PostgreSQL, Nginx
- Create the database and user
- Clone the repo to `/opt/warepro`
- Build and publish the backend
- Configure Nginx reverse proxy
- Set up systemd auto-start service

---

## Step 4: Access Your App

Open in browser: `http://<EC2-PUBLIC-IP>/`

Default login:
- **Username:** `admin`
- **Password:** `admin123`

---

## Useful Commands

```bash
# Check API status
sudo systemctl status warepro

# View live logs
sudo journalctl -u warepro -f

# Restart API after changes
sudo systemctl restart warepro

# Restart Nginx
sudo systemctl restart nginx

# Update from GitHub
cd /opt/warepro && sudo git pull origin main
cd backend/WarePro.API && sudo dotnet publish -c Release -o bin/Release/net8.0/publish
sudo systemctl restart warepro
```

---

## Architecture

```
Browser → :80 Nginx
              ├── /        → Static frontend (/opt/warepro/frontend/)
              └── /api/*   → Reverse proxy → localhost:5000 (ASP.NET Core)
                                                └── PostgreSQL :5432
```

## Updating CORS for Your IP

The setup script auto-detects the EC2 public IP. If you need to update it manually:

```bash
sudo nano /opt/warepro/backend/WarePro.API/appsettings.Production.json
# Edit Cors.AllowedOrigins to include your domain/IP
sudo systemctl restart warepro
```
