import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import nurseRoutes from './Nurse/Nurse.js'

const app = new Hono()

app.route('/api/nurses', nurseRoutes)

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
