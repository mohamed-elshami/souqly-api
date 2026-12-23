// Must stay first: other imports read process.env as soon as they load.
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import initApp from "./src/utils/initApp.js";
import connection from "./DB/connection.js";
import morgan from "morgan";
import cors from "cors";
import { onlineOrder } from "./src/modules/order/controller/order.controller.js";
/*======================
.....Souqly App......
========================*/
let app = express();
// online payment 
app.post("/webhook", express.raw({ type: "application/json" }), onlineOrder);
/*== handel buffer  ==*/
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(cors());

/*== Connect with database ==*/
connection();
/*== APIS  ==*/

// Health check: tells whether the app is up and can reach the database.
// No login, so keep secrets, addresses and error details out of it.
app.get("/health", (req, res) => {
  let state = mongoose.connection.readyState;
  let connected = state === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "error",
    database: mongoose.STATES[state],
    node: process.versions.node.split(".")[0],
    uptime: Math.round(process.uptime()),
  });
});

initApp(app);

/* == server running  ==*/
app.listen(process.env.PORT || 4000, () => {
  console.log(`Server started on port ${process.env.PORT || 4000}`);
});

// Vercel runs the app through this export.
export default app;
