# Quick Vercel Deployment Guide

## 🚀 Fast Track Deployment (5 Minutes)

### Step 1: Push to GitHub
```bash
cd "HCS\project"
git init
git add .
git commit -m "Ready for deployment"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### Step 2: Deploy on Vercel

1. **Go to**: https://vercel.com/new
2. **Import** your GitHub repository
3. **Configure**:
   - Framework: Vite (auto-detected)
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Add Environment Variable**:
   - Name: `VITE_CHATBOT_URL`
   - Value: Your Streamlit chatbot URL (e.g., `https://your-chatbot.onrender.com`)
5. **Click Deploy** 🎉

### Step 3: Get Your URL
After deployment, Vercel will give you a URL like:
`https://your-project.vercel.app`

### Step 4: Update Smart Health App
In your Smart Health Application, set:
- Environment Variable: `REACT_APP_PROJECT_URL` = `https://your-project.vercel.app`

---

## 📝 Important Notes

- **Environment Variables**: Must start with `VITE_` for Vite projects
- **Chatbot URL**: Update `VITE_CHATBOT_URL` after deploying your Streamlit app
- **Auto-Deploy**: Every push to main branch auto-deploys

## 🔗 Deploy Streamlit Chatbot

You can deploy the Streamlit chatbot on:
- **Streamlit Cloud**: https://share.streamlit.io (Free)
- **Render**: https://render.com (Free tier available)
- **Heroku**: https://heroku.com

After deploying, copy the URL and add it to Vercel environment variables.

