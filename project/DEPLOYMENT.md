# Vercel Deployment Guide

## Prerequisites
1. A GitHub account
2. A Vercel account (sign up at https://vercel.com)
3. Node.js installed locally (for testing)

## Step 1: Prepare Your Project

### Environment Variables
Create a `.env` file in the project root with:
```
VITE_CHATBOT_URL=http://localhost:8501
```

For production, you'll set this in Vercel dashboard to your deployed Streamlit chatbot URL.

## Step 2: Push to GitHub

1. Initialize git (if not already done):
```bash
cd "HCS\project"
git init
git add .
git commit -m "Initial commit"
```

2. Create a new repository on GitHub

3. Push your code:
```bash
git remote add origin https://github.com/yourusername/your-repo-name.git
git branch -M main
git push -u origin main
```

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. Go to https://vercel.com and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Vercel will auto-detect Vite configuration
5. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (or leave default)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

6. Add Environment Variables:
   - Go to Project Settings → Environment Variables
   - Add: `VITE_CHATBOT_URL` = `https://your-streamlit-app-url.com`
   - Select all environments (Production, Preview, Development)

7. Click "Deploy"

### Option B: Deploy via Vercel CLI

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Login:
```bash
vercel login
```

3. Deploy:
```bash
cd "HCS\project"
vercel
```

4. Follow the prompts and add environment variables when asked

## Step 4: Update Environment Variables

After deployment, update the environment variables in Vercel:
1. Go to your project on Vercel
2. Settings → Environment Variables
3. Update `VITE_CHATBOT_URL` to your production Streamlit URL
4. Redeploy if needed

## Step 5: Deploy Smart Health Application

Repeat the same process for the Smart Health Application:

1. Push to GitHub
2. Deploy to Vercel
3. Set environment variable: `REACT_APP_PROJECT_URL` = `https://your-project.vercel.app`

## Step 6: Deploy Streamlit Chatbot

For the Streamlit chatbot, you can use:
- **Streamlit Cloud** (free): https://streamlit.io/cloud
- **Render**: https://render.com
- **Heroku**: https://heroku.com

After deploying, update the `VITE_CHATBOT_URL` in your Vercel project.

## Troubleshooting

### Build Fails
- Check Node.js version (should be 18+)
- Ensure all dependencies are in package.json
- Check build logs in Vercel dashboard

### Environment Variables Not Working
- Make sure variable names start with `VITE_` for Vite projects
- Redeploy after adding variables
- Check variable names match exactly

### Routing Issues
- The `vercel.json` includes rewrites for SPA routing
- All routes should redirect to `index.html`

## Custom Domain (Optional)

1. Go to Project Settings → Domains
2. Add your custom domain
3. Follow DNS configuration instructions

## Continuous Deployment

Vercel automatically deploys on every push to main branch. For other branches, it creates preview deployments.

