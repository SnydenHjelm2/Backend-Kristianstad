import express from "express";
import { toId, product, supplier } from "./methods.js";

const router = express.Router();

router.get("/products", async (req, resp) => {
    resp.json(await product.list());
})

router.get("/products/:id", async (req, resp) => {
    let id = toId(req.params.id);
    if (id === undefined) return resp.status(400).json({error: "id must be a whole number"});
    let p = await product.byId(id);
    if (!p) return resp.status(404).json({error: `Product ${id} not found`});

    resp.json(p);
})

router.get("/products/:id/supplier", async (req, resp) => {
    let id = toId(req.params.id);
    if (id === undefined) return resp.status(400).json({error: "id must be a whole number"});
    let p = await product.byId(id);
    if (!p) return resp.status(404).json({error: `Product ${id} not found`});

    resp.json(await product.supplier(p.supplier_id));
})

router.get("/suppliers", async (req, resp) => {
    resp.json(await supplier.list());
})

export default router;