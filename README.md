# ERP — Enterprise Resource Planning

Full-stack web app for **attendance**, **marks**, and **staff remarks**, with **Admin**, **Staff**, and **Student** roles. Built with **React (Vite)**, **Tailwind CSS**, **Node.js / Express**, **MongoDB / Mongoose**, and **JWT + bcrypt** authentication.

## Project structure (MVC-style backend)

```
erp/
├── backend/           # Express API
│   ├── config/        # DB connection
│   ├── controllers/   # Request handlers
│   ├── middleware/    # JWT auth, roles, errors
│   ├── models/        # Mongoose schemas
│   ├── routes/        # Route definitions
│   ├── scripts/       # seed.js
│   ├── utils/         # JWT, pagination, dates
│   └── server.js
├── frontend/          # React SPA (Vite)
│   └── src/
│       ├── components/
│       ├── context/   # Auth (JWT in localStorage)
│       ├── pages/
│       └── services/  # api.js
└── README.md
```

## Prerequisites

- **Node.js** 18+ recommended  
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection string  

## Backend setup

1. Open a terminal in `backend`:

```bash
cd backend
npm install
```

2. Create `backend/.env` (copy from `.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/erp_management
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

3. **Optional:** block public registration as **admin** (by default, admin signup is allowed):

```env
DISABLE_ADMIN_REGISTER=true
```

4. Load **sample data** (creates admin, staff, students, attendance, marks, remarks):

```bash
npm run seed
```

5. Start the API:

```bash
npm run dev
```

Health check: `http://localhost:5000/api/health`

### Seed logins

| Role    | Email               | Password    |
|---------|---------------------|------------|
| Admin   | `admin@erp.local`   | `admin123` |
| Staff   | `staff@erp.local`   | `staff123` |
| Student | `student@erp.local` | `student123` |

## Frontend setup

1. In another terminal:

```bash
cd frontend
npm install
npm run dev
```

2. Open `http://localhost:5173`. The Vite dev server **proxies** `/api` to `http://localhost:5000`.

For a **production build** served separately from the API, set in `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Then `npm run build` and serve the `dist` folder with any static host; ensure CORS `FRONTEND_URL` matches your UI origin.

## API overview

| Prefix | Access | Purpose |
|--------|--------|---------|
| `POST /api/auth/register` | Public | Register as admin, staff, or student (student needs `rollNumber`, `department`) |
| `POST /api/auth/login` | Public | JWT login |
| `GET /api/auth/me` | JWT | Current user + student profile |
| `/api/admin/*` | Admin JWT | Users, assign staff, analytics, all records |
| `/api/staff/*` | Staff JWT | Assigned students, attendance, marks, remarks |
| `/api/student/*` | Student JWT | Own profile, attendance, marks, remarks |

All protected routes expect: `Authorization: Bearer <token>`.

## Features implemented

- Role-based dashboards with **sidebar** navigation  
- **Search / filter** and **pagination** on key lists  
- **Form validation** (client + `express-validator` on auth/admin create)  
- **Loading** spinners and **toast** notifications (react-hot-toast)  
- **bcrypt** password hashing and **JWT** sessions  

## Security notes (production)

- Use a strong `JWT_SECRET` and HTTPS.  
- Set `DISABLE_ADMIN_REGISTER=true` if you do not want open admin self-registration.  
- Rate-limit login and add refresh-token rotation as a next step.  

## License

MIT — use freely for learning and projects.
