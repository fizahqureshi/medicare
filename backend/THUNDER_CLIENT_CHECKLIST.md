# Thunder Client Checklist (Medical Appointment & Records)

Use this checklist in exact order for a clean hackathon demo.

## 0) Before Testing

- Start backend server from backend folder:
  - npm run dev
  - or node server.js
- Confirm server message: Server running on port 5000
- Base URL in Thunder Client:
  - http://localhost:5000/api
- Content-Type for JSON requests:
  - application/json

---

## 1) Auth Module

### 1.1 Register User
- Method: POST
- URL: /auth/register
- Alternative URL (doc style): /signup
- Body (JSON):

{
  "name": "Areeba",
  "email": "areeba@test.com",
  "password": "123456",
  "phone": "03001234567"
}

Expected:
- Status: 201
- Response contains: message, user

Negative Tests:
- Missing name/email/password -> 400
- Existing email -> 400

### 1.2 Login User
- Method: POST
- URL: /auth/login
- Alternative URL (doc style): /login
- Body (JSON):

{
  "email": "areeba@test.com",
  "password": "123456"
}

Expected:
- Status: 200
- Response contains: token, user
- Save token as THUNDER_TOKEN

Negative Tests:
- Wrong password -> 400
- Unknown email -> 404

---

## 2) Profile & Dashboard Module (Protected)

For all protected routes add header:
- Authorization: Bearer THUNDER_TOKEN

### 2.1 Get Profile
- Method: GET
- URL: /user/profile

Expected:
- Status: 200
- Response contains: id, name, email, phone

### 2.2 Dashboard Summary
- Method: GET
- URL: /user/dashboard

Expected:
- Status: 200
- Response contains: user + stats(upcomingAppointments, appointmentHistory, medicalRecords)

### 2.3 Update Profile
- Method: PUT
- URL: /user/update
- Body (JSON):

{
  "name": "Areeba Khan",
  "phone": "03009998888"
}

Expected:
- Status: 200
- Response contains: message, user

Negative Test:
- No token -> 401

---

## 3) Appointment Module (Protected)

### 3.1 Book Appointment
- Method: POST
- URL: /appointments/book
- Body (JSON):

{
  "doctorName": "Dr Ahmed",
  "date": "2026-02-25",
  "time": "11:00 AM"
}

Expected:
- Status: 201
- Response contains: message, appointment

Negative Tests:
- Missing doctorName/date/time -> 400
- Same doctor + same date + same time again -> 400 (slot clash)
- Invalid date format -> 400
- Past date -> 400

### 3.2 Check Doctor Availability
- Method: GET
- URL: /appointments/availability?doctorName=Dr%20Ahmed&date=2026-02-25

Expected:
- Status: 200
- Response contains: bookedSlots, availableSlots

### 3.3 Get Upcoming Appointments
- Method: GET
- URL: /appointments/upcoming

Expected:
- Status: 200
- Returns array sorted by date/time ascending

### 3.4 Get Appointment History
- Method: GET
- URL: /appointments/history

Expected:
- Status: 200
- Returns array sorted latest first

### 3.5 Cancel Appointment
- Method: PUT
- URL: /appointments/{APPOINTMENT_ID}/cancel

Expected:
- Status: 200
- Response message: Appointment cancelled successfully

---

## 4) Medical Records Module (Protected)

### 4.1 Upload Record (with or without file)
- Method: POST
- URL: /records/upload
- Body Type: Form
- Fields:
  - title (Text, required)
  - description (Text, optional)
  - recordDate (Text, optional, format: 2026-02-21)
  - file (File, optional)

Expected:
- Status: 201
- Response contains: message, record
- If file attached, fileUrl should be returned

Negative Test:
- Missing title -> 400

### 4.2 Get Records
- Method: GET
- URL: /records

Expected:
- Status: 200
- Returns records array (latest first)

---

## 5) Full Demo Flow (Fast Run)

1. Register
2. Login (copy token)
3. Get Profile
4. Get Dashboard
5. Update Profile
6. Book Appointment
7. Check availability for same doctor/date
8. Book same slot again (show clash error)
9. Get Upcoming
10. Upload Record
11. Get Records
12. Cancel appointment
13. Get History

---

## 6) Evaluation Pass Checklist (Hackathon)

Mark PASS only when all are true:
- [ ] Signup and Login working
- [ ] JWT protected routes reject no-token requests
- [ ] Profile get/update working
- [ ] Dashboard summary working
- [ ] Appointment booking works
- [ ] Appointment clash prevention works
- [ ] Doctor availability API working
- [ ] Upcoming and History endpoints return correct lists
- [ ] Cancel appointment works
- [ ] Record upload and record listing works
- [ ] No runtime crash during end-to-end flow

---

## 7) Suggested Thunder Collection Structure

Create collection: Medical Hackathon API

Folders:
- Auth
  - Register
  - Login
- User
  - Get Profile
  - Dashboard
  - Update Profile
- Appointments
  - Book
  - Availability
  - Upcoming
  - History
  - Cancel
- Records
  - Upload
  - List
