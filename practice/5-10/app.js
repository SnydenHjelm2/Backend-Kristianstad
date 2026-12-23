import express from 'express'

const app = express()
const port = process.env.PORT ?? 3000

app.use(express.json())

app.use((req, resp, next) => {
  console.log(req.method, req.url, req.body ?? '')
  next()
})

app.all('/echo', (req, resp) => {
  resp.json({ method: req.method, query: req.query, body: req.body })
})

app.listen(port, (e) => {
  if (e) {
    throw e
  }

  console.log(`Server running on: http://localhost:${port}`)
})
