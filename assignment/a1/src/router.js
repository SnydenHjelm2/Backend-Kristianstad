import express from 'express'
import { toWholeNumber, product, supplier } from './methods.js'

const router = express.Router()

router.get('/products', async (req, resp) => {
  let supplier_id = req.query.supplier_id
  let max_quantity = req.query.max_quantity
  if (supplier_id !== undefined || max_quantity !== undefined) {
    if (supplier_id !== undefined) supplier_id = toWholeNumber(supplier_id)
    if (max_quantity !== undefined) max_quantity = toWholeNumber(max_quantity)
    if (supplier_id === null || max_quantity === null) {
      return resp.status(400).json({ error: 'Filter query values must be whole numbers' })
    }

    return resp.json(await product.filter(supplier_id, max_quantity))
  }

  resp.json(await product.list())
})

router.get('/products/:id', async (req, resp) => {
  let id = toWholeNumber(req.params.id)
  if (id === null) return resp.status(400).json({ error: 'id must be a whole number' })
  let p = await product.byId(id)
  if (!p) return resp.status(404).json({ error: `Product ${id} not found` })

  resp.json(p)
})

router.get('/products/:id/supplier', async (req, resp) => {
  let id = toWholeNumber(req.params.id)
  if (id === null) return resp.status(400).json({ error: 'id must be a whole number' })
  let p = await product.byId(id)
  if (!p) return resp.status(404).json({ error: `Product ${id} not found` })

  resp.json(await product.supplier(p.supplier_id))
})

router.get('/suppliers', async (req, resp) => {
  resp.json(await supplier.list())
})

export default router
