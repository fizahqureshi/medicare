const jwt = require("jsonwebtoken");

/*
  This middleware checks:
  - user logged in or not
  - token valid or not
*/

const protect = (req, res, next) => {
  try {
    // Token frontend se header main aata hai
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "No token. Access denied." });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // User id request main attach kar dete hain
    req.userId = decoded.id;
    req.user = { id: decoded.id };

    next(); // allow request to go to controller
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = protect;
