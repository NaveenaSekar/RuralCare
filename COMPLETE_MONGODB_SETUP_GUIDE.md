# 🎯 COMPLETE SETUP GUIDE: Smart Healthcare App with MongoDB Atlas

## YOUR ACTION ITEMS (Step-by-Step)

---

## PART 1: MongoDB Atlas Setup (10-15 minutes)

### ✅ Step 1.1: Create MongoDB Atlas Account

1. Open https://www.mongodb.com/cloud/atlas
2. Click **"Try Free"** (top right)
3. Sign up with:
   - Email + Password, OR
   - Continue with Google (easier!)
4. Verify your email if needed

### ✅ Step 1.2: Create Free Cluster

1. After login, click **"Build a Database"**
2. Choose **M0 FREE** tier (forever free!)
3. Select:
   - Cloud Provider: **AWS** (recommended)
   - Region: **Mumbai (ap-south-1)** (closest to India)
4. Cluster Name: Type `HealthcareCluster`
5. Click **"Create"** (wait 3-5 minutes for setup)

### ✅ Step 1.3: Create Database User

1. You'll see a "Security Quickstart" screen
2. **Username**: Type `healthcare_admin`
3. **Password**: Click "Autogenerate Secure Password"
4. **IMPORTANT**: Click "Copy" and save password somewhere safe!
   ```
   Example: xK9mP2qR8vL4nW7e
   ```
5. Click **"Create User"**

### ✅ Step 1.4: Setup Network Access

1. Still on setup screen, under "Where would you like to connect from?"
2. Click **"My Local Environment"**
3. Click **"Add My Current IP Address"**
4. Also click **"Add a Different IP Address"**
   - IP Address: `0.0.0.0/0`
   - Description: `Allow all (for development)`
5. Click **"Finish and Close"**

### ✅ Step 1.5: Get Connection String

1. Click **"Go to Databases"**
2. Find your `HealthcareCluster`
3. Click **"Connect"** button
4. Choose **"Connect your application"**
5. Driver: **Node.js**, Version: **4.1 or later**
6. **Copy the connection string**

It will look like:
```
mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority<password>@healthcarecluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

7. **IMPORTANT EDIT**:
   - Replace `<password>` with your actual password (from Step 1.3)
   - Add `/healthcare` before the `?`

Final string should look like:
```
mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
```

8. **SAVE THIS STRING** - you'll need it in next step!

---

## PART 2: Backend Setup (5 minutes)

### ✅ Step 2.1: Navigate to Backend Folder

```powershell
cd D:\HC\HCS\backend
```

### ✅ Step 2.2: Create .env File

```powershell
# Copy the example file
copy .env.example .env
```

### ✅ Step 2.3: Edit .env File

Open `D:\HC\HCS\backend\.env` in VS Code and update:

```env
# Paste YOUR MongoDB connection string here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority

PORT=5000
NODE_ENV=development

# Generate random string for JWT (just type random letters/numbers)
JWT_SECRET=<generate-a-long-random-secret>

FRONTEND_URL=http://localhost:3000

# Leave this empty for now (optional)
GOOGLE_MAPS_API_KEY=

CHATBOT_URL=https://heathchatbotyunus.streamlit.app
```

**SAVE the file!**

### ✅ Step 2.4: Install Dependencies

```powershell
npm install
```

(Wait 1-2 minutes)

### ✅ Step 2.5: Start Backend Server

```powershell
npm run dev
```

You should see:
```
✅ MongoDB Atlas Connected
🚀 Server running on port 5000
```

**Leave this terminal running!**

---

## PART 3: Get Google Maps API Key (Optional - 10 minutes)

### ✅ Step 3.1: Go to Google Cloud Console

1. Open https://console.cloud.google.com/
2. Sign in with your Google account
3. Accept terms if prompted

### ✅ Step 3.2: Create New Project

1. Click project dropdown (top left, next to "Google Cloud")
2. Click **"NEW PROJECT"**
3. Project name: `Smart-Healthcare`
4. Click **"CREATE"**

### ✅ Step 3.3: Enable APIs

1. In search bar (top), type `Places API`
2. Click **"Places API"**
3. Click **"ENABLE"**
4. Repeat for **"Maps JavaScript API"**

### ✅ Step 3.4: Create API Key

1. Go to "Credentials" (left sidebar)
2. Click **"+ CREATE CREDENTIALS"**
3. Choose **"API key"**
4. **Copy the API key** (looks like: `AIza...`)
5. Click **"Restrict Key"** (recommended)
   - API restrictions → **"Restrict key"**
   - Select:
     - Places API
     - Maps JavaScript API
   - Click **"SAVE"**

### ✅ Step 3.5: Add to .env

Open `D:\HC\HCS\backend\.env` and update:

```env
GOOGLE_MAPS_API_KEY=YOUR_COPIED_API_KEY
```

**Save and restart backend server** (Ctrl+C, then `npm run dev`)

---

## PART 4: Test Backend (2 minutes)

### ✅ Step 4.1: Test Health Endpoint

Open browser and go to:
```
http://localhost:5000/api/health
```

You should see:
```json
{
  "status": "OK",
  "message": "Smart Healthcare API is running",
  "timestamp": "2025-12-22T..."
}
```

### ✅ Step 4.2: Test Registration (Using PowerShell)

```powershell
# Open NEW PowerShell terminal (keep server running)
$body = @{
    name = "Test User"
    email = "test@example.com"
    phone = "9876543210"
    password = "test123"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" -Method Post -Body $body -ContentType "application/json"
```

You should see user data + token!

---

## PART 5: Push Backend to GitHub

### ✅ Step 5.1: Initialize Git

```powershell
cd D:\HC\HCS\backend
git init
git add .
git commit -m "Initial commit: Healthcare backend API"
git branch -M main
```

### ✅ Step 5.2: Create GitHub Repo

1. Go to https://github.com/new
2. Repository name: `healthcare-backend`
3. Make it **Private** (contains sensitive config)
4. Click **"Create repository"**

### ✅ Step 5.3: Push to GitHub

```powershell
git remote add origin https://github.com/yunus-17/healthcare-backend.git
git push -u origin main
```

---

## PART 6: Deploy Backend (Choose One)

### Option A: Render (Recommended - Easier)

1. Go to https://render.com
2. Sign up with GitHub
3. Click **"New +" → "Web Service"**
4. Connect `healthcare-backend` repo
5. Settings:
   - Name: `healthcare-api`
   - Environment: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add Environment Variables (click "Advanced"):
   - Copy all from your `.env` file
7. Click **"Create Web Service"**
8. Wait 5 minutes for deployment
9. **Copy your API URL**: `https://healthcare-api.onrender.com`

### Option B: Railway

1. Go to https://railway.app
2. Sign up with GitHub
3. "New Project" → "Deploy from GitHub repo"
4. Select `healthcare-backend`
5. Add environment variables from `.env`
6. Deploy!

---

## PART 7: Update Frontend to Use Backend

### ✅ Step 7.1: Create API Service File

```powershell
cd "D:\HC\HCS\smart health application (2)\smart health application"
```

I'll create the frontend integration files next!

---

## 📋 CHECKLIST

- [ ] MongoDB Atlas account created
- [ ] Cluster created and running
- [ ] Database user created with password saved
- [ ] Connection string obtained and tested
- [ ] Backend `.env` file configured
- [ ] Backend server running (`npm run dev`)
- [ ] Google Maps API key obtained (optional)
- [ ] Backend tested with registration API
- [ ] Backend pushed to GitHub
- [ ] Backend deployed to Render/Railway
- [ ] Frontend updated to use backend API

---

## 🎉 WHAT YOU GET

After completing all steps:

✅ **Real authentication** - Users can signup/login
✅ **Data persistence** - All data saved to MongoDB
✅ **Donation tracking** - Real donation records
✅ **Health records** - Store user health data
✅ **Emergency services** - Hospital finder with Google Maps
✅ **Secure API** - JWT authentication
✅ **Scalable** - Cloud-hosted database
✅ **Production-ready** - Deployed backend API

---

## 🆘 HELP NEEDED?

Tell me:
1. Which step you're on
2. What error you're seeing
3. Screenshot if helpful

I'll help you fix it!
