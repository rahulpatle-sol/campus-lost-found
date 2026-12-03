# Campus Lost & Found – Smart College Help Desk

## Run
1. `cd backend && npm install`
2. Edit `backend/.env` (MONGO_URI, JWT_SECRET, ADMIN_EMAIL/PASSWORD, optional Cloudinary keys)
3. `npm start` -> open http://localhost:5000  (frontend is served by Express, same origin = cookies work)

For separate deployments, set `FRONTEND_URL` on the backend to the exact frontend origin (for example, `https://your-app.vercel.app`, without a trailing slash). The backend uses it for CORS and cross-site login cookies.

Admin account is auto-created from ADMIN_EMAIL / ADMIN_PASSWORD on first start.
Students must be verified by admin (Admin Dashboard -> Students) before they can submit claims.
If Cloudinary keys are empty, images are saved in backend/uploads.
Email is not used: notifications + claim chat are in-app.
