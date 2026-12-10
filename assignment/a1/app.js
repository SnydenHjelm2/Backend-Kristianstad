import express from "express";
import router from "./src/router.js";

const port = process.nextTick.PORT ?? 3000;

const app = express();

app.use("/api", router);

app.listen(port, (e) => {
    if (e) throw e;
    console.log("Server running on port: " + port);
})