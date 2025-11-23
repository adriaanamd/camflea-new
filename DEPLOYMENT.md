# CamFlea - Vercel Deployment Guide

## Environment Variables Setup

Before deploying to Vercel, make sure to set the following environment variables in your Vercel project dashboard:

### Required Environment Variables:

1. **SUPABASE_URL**: Your Supabase project URL
   - Example: `https://your-project.supabase.co`

2. **SUPABASE_KEY**: Your Supabase anon/public key
   - Found in Supabase Project Settings > API

3. **SUPABASE_SERVICE_ROLE_KEY**: Your Supabase service role key
   - Found in Supabase Project Settings > API
   - **Warning**: Keep this secret and secure

### Optional Environment Variables:

4. **EMAIL_USER**: Gmail address for sending emails (if using email features)
5. **EMAIL_PASS**: Gmail app password for authentication
6. **VITE_FIREBASE_API_KEY**: Firebase API key (if using Firebase features)

## Deployment Steps:

1. **Connect to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Connect your GitHub repository
   - Import the project

2. **Set Environment Variables**:
   - In Vercel dashboard, go to Project Settings > Environment Variables
   - Add all the required variables listed above

3. **Deploy**:
   - Vercel will automatically deploy your application
   - The build process is configured in `vercel.json`

## Project Structure:

- **API Routes**: `/api/*` → Handled by `api/index.js`
- **Static Files**: `/public/*` → Served directly
- **Admin Pages**: `/admin/*` → Served from `public/admin/html/`
- **User Pages**: `/user/*` → Served from `public/user/`

## Important Notes:

- The application uses Node.js backend with Express.js
- Static files are served from the `public` directory
- Admin authentication is handled server-side
- All database operations use Supabase
- CORS is configured for Vercel domains

## Post-Deployment:

- Test all functionality including admin panel, user authentication, and database operations
- Verify that all static assets load correctly
- Check browser console for any CORS or API errors
- Test mobile responsiveness

## Troubleshooting:

- If API routes fail, check environment variables
- If static files don't load, verify `vercel.json` routing
- For CORS issues, check the allowed origins in `server.js`