# Campus Lost & Found – Smart College Help Desk

## Run
1. `cd backend && npm install`
2. Edit `backend/.env` (MONGO_URI, JWT_SECRET, ADMIN_EMAIL/PASSWORD, and Cloudinary keys for Render deployments)
3. `npm start` -> open http://localhost:5000  (frontend is served by Express, same origin = cookies work)

For separate deployments, set `FRONTEND_URL` on the backend to the exact frontend origin (for example, `https://your-app.vercel.app`, without a trailing slash). The backend uses it for CORS and cross-site login cookies.

Admin account is auto-created from ADMIN_EMAIL / ADMIN_PASSWORD on first start.
Students must be verified by admin (Admin Dashboard -> Students) before they can submit claims.
Images are resized and compressed to WebP before storage. For Render, add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend service's Environment settings; Render's local filesystem is not persistent. Local development can still save images in `backend/uploads` when Cloudinary is not configured.
Email is not used: notifications + claim chat are in-app.
