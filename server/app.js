const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const entriesRoutes = require("./routes/entries");
const shareViewRoutes = require("./routes/shareView");
const requireAuth = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
  helmet({
    // Photos are served from this API (port 4000) but displayed in <img>
    // tags on the frontend (port 5173) — a different origin. Helmet's
    // default Cross-Origin-Resource-Policy of "same-origin" would block
    // the browser from loading them, so relax it to "cross-origin". CORS
    // below still restricts which origins can call the JSON API.
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/entries", requireAuth, entriesRoutes);
app.use("/api/share", shareViewRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

module.exports = app;
