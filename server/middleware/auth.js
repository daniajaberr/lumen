// Reads the JWT from the httpOnly cookie, verifies it, and attaches
// { id, email, name } to req.user. Routes that need a signed-in user
// should use this as middleware.
const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: "Not signed in" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Not signed in" });
  }
}

module.exports = requireAuth;
