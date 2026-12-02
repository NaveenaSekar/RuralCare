# Smart Healthcare Backend API

Complete backend system with MongoDB Atlas integration for the Smart Healthcare Application.

## 🚀 Features

- ✅ User Authentication (JWT-based)
- ✅ Health Records Management
- ✅ Donation System
- ✅ Emergency Services (Hospital Finder)
- ✅ Secure Password Hashing
- ✅ Input Validation
- ✅ CORS Protection
- ✅ Security Headers (Helmet)
- ✅ MongoDB Atlas Database

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB Atlas account
- Google Maps API key (optional, for hospital search)

## 🛠️ Installation Steps

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Create `.env` File

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### 3. Configure Environment Variables

Edit `.env` file with your values:

```env
# MongoDB Atlas Connection (YOU NEED TO CONFIGURE THIS)
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority

# Server Config
PORT=5000
NODE_ENV=development

# JWT Secret (CHANGE THIS!)
JWT_SECRET=<generate-a-long-random-secret>

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Google Maps API Key (OPTIONAL)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Chatbot URL
CHATBOT_URL=https://heathchatbotyunus.streamlit.app
```

## 🎯 MongoDB Atlas Setup (DETAILED STEPS FOR YOU)

### Step 1: Create MongoDB Atlas Account

1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Try Free"
3. Sign up with email or Google
4. Verify your email

### Step 2: Create a Cluster

1. Click "Build a Database"
2. Choose **FREE** tier (M0 Sandbox)
3. Select **AWS** or **Google Cloud**
4. Choose region closest to you (e.g., Mumbai for India)
5. Cluster name: `HealthcareCluster`
6. Click "Create"

### Step 3: Create Database User

1. Go to "Database Access" (left sidebar)
2. Click "Add New Database User"
3. Authentication Method: **Password**
4. Username: `healthcare_admin` (or any name)
5. Password: Click "Autogenerate Secure Password" (SAVE THIS!)
6. Database User Privileges: **Atlas admin**
7. Click "Add User"

### Step 4: Whitelist Your IP

1. Go to "Network Access" (left sidebar)
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (0.0.0.0/0)
4. (Or add your specific IP for security)
5. Click "Confirm"

### Step 5: Get Connection String

1. Go to "Database" (left sidebar)
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Driver: **Node.js**
5. Version: **4.1 or later**
6. Copy the connection string

It looks like:
```
mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority<password>@healthcarecluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

7. **Replace `<password>` with your actual password**
8. **Add database name:** Change to:
```
mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
```

9. Paste this into your `.env` file as `MONGODB_URI`

## 🏃 Running the Server

### Development Mode

```bash
npm run dev
```

Server will run on `http://localhost:5000`

### Production Mode

```bash
npm start
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires token)

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile

### Donations
- `POST /api/donations` - Create donation
- `GET /api/donations` - Get donations
- `GET /api/donations/stats` - Get donation stats (admin)

### Emergency
- `POST /api/emergency/hospitals` - Find nearby hospitals
- `POST /api/emergency/ambulance` - Request ambulance

### Health Records
- `POST /api/health-records` - Create record
- `GET /api/health-records` - Get all records
- `GET /api/health-records/:id` - Get single record
- `PUT /api/health-records/:id` - Update record

## 🔒 Authentication

All protected routes require a JWT token in the header:

```
Authorization: Bearer YOUR_JWT_TOKEN
```

## 🧪 Testing the API

### Test Registration

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "phone": "1234567890",
    "password": "password123"
  }'
```

### Test Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## 📦 Database Models

### User
- name, email, phone, password
- role (user/admin/doctor)
- healthProfile (blood group, allergies, etc.)
- location

### Donation
- donor, amount, paymentMethod
- purpose, transactionId
- paymentStatus

### HealthRecord
- user, symptoms, diagnosis
- severity, remedies
- vitalSigns, followUpDate

## 🚀 Deployment

### Deploy to Render/Railway

1. Push code to GitHub
2. Connect your repo to Render/Railway
3. Set environment variables
4. Deploy!

## 📝 Next Steps

1. ✅ Set up MongoDB Atlas (follow steps above)
2. ✅ Configure `.env` file
3. ✅ Run `npm install`
4. ✅ Run `npm run dev`
5. Test API with Postman or curl
6. Integrate with frontend

## 🐛 Common Issues

**Issue: "MongooseServerSelectionError"**
- Check MongoDB URI is correct
- Verify IP is whitelisted
- Ensure password doesn't have special characters (or URL encode them)

**Issue: "JWT_SECRET not defined"**
- Make sure `.env` file exists
- Check JWT_SECRET is set in `.env`

**Issue: "Port already in use"**
- Change PORT in `.env` to another number (e.g., 5001)

## 📞 Support

Created for Smart Healthcare Application
