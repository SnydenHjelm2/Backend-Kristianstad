import express from "express";
import api from "./api.js";

const app = express();
const port = process.nextTick.PORT ?? 8000;

app.use("/api", api);

app.use((req, resp) => {
    resp.status(404).json({error: "Not found"});
});

app.use((error, req, resp, _next) => {
    console.log(error);
    resp.status(500).json({error: "Something went wrong on the server"});
}); 

app.listen(port, (error) => {
    if (error) throw error;
    console.log(`Films listening on http://localhost:${port}`);
});