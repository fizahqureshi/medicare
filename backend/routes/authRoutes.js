// const express = require("express");
// const router = express.Router();
// const passport = require("passport");

// const {
//   registerUser,
//   loginUser
// } = require("../controllers/authController");

// const protect = require("../middlewares/authMiddleware");

// /* Public routes */
// router.post("/register", registerUser);
// router.post("/login", loginUser);

// /* Protected route example */
// router.get("/profile", protect, (req, res) => {
//   res.json({
//     message: "Protected route working ✅",
//     userId: req.userId
//   });
// });

// module.exports = router;

const express = require("express");
const router = express.Router();
const passport = require("passport");

const {
  registerUser,
  loginUser
} = require("../controllers/authController");

const protect = require("../middlewares/authMiddleware");

/* Public routes */
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/signup", registerUser);

/* Protected route example */
router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Protected route working",
    userId: req.userId
  });
});


// Google Login Start
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Google Callback
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false }),
  (req, res) => {
    const token = req.user.token;

    // Redirect to frontend with token
    res.redirect(`http://localhost:3000/google-success?token=${token}`);
  }
);

module.exports = router;
