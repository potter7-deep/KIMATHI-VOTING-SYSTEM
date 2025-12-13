# KIMATHI-VOTING-SYSTEM

This project now includes a minimal PHP backend used for demo authentication.

Backend details
- Endpoints:
  - `POST /api/signup.php` — expects { regno, fullname, email, course, password }
  - `POST /api/login.php` — expects { regno, password }

The backend hashes passwords using PHP's `password_hash` and stores user records in `data/users.php` (a PHP file returning an array). This is intended for local demo use only.

To run locally (PHP built-in server):

```bash
cd KIMATHI-VOTING-SYSTEM
php -S localhost:8000
```

Open `http://localhost:8000/login.html` in your browser.

Portal & voting notes
- After sign in, users are taken to `dashboard.html` which contains both Admin and Voter views inside the same page.
- Voting is recorded into the front-end state in `localStorage` and is tracked by registration number to prevent double voting (one vote per election per registration number).