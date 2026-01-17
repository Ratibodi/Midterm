import { Hono } from "hono"
import * as z from "zod"
import { zValidator } from "@hono/zod-validator"
import db from "../db/db.js"

const nurseRoutes = new Hono()

type Nurse = {
  id: number
  name: string
  phone: string
  email: string
  shift: string
  hireDate: string
}


nurseRoutes.get("/", (c) => {
  const stmt = db.prepare<[], Nurse>("SELECT * FROM Nurse")
  const nurses = stmt.all()

  return c.json({
    message: "List of Nurses",
    data: nurses,
  })
})


nurseRoutes.get("/:id", (c) => {
  const id = Number(c.req.param("id"))

  const stmt = db.prepare<[number], Nurse>(
    "SELECT * FROM Nurse WHERE id = ?"
  )
  const nurse = stmt.get(id)

  if (!nurse) {
    return c.json({ message: "Nurse not found" }, 404)
  }

  return c.json({
    message: `Nurse details for ID: ${id}`,
    data: nurse,
  })
})


const createNurseSchema = z.object({
  name: z.string()
    .min(1, "กรุณากรอกชื่อพยาบาล")
    .min(5, "ชื่อพยาบาลต้องมีความยาวอย่างน้อย 5 ตัวอักษร"),

  phone: z.string()
    .min(1, "กรุณากรอกเบอร์โทร")
    .min(10, "เบอร์โทรต้องมีอย่างน้อย 10 ตัวอักษร"),

  email: z.string()
    .min(1, "กรุณากรอกอีเมล")
    .email("รูปแบบอีเมลไม่ถูกต้อง"),

  shift: z.string().min(1, "กรุณากรอกเวร"),

  hireDate: z.string().min(1, "กรุณากรอกวันจ้างงาน"),
})

nurseRoutes.post(
  "/",
  zValidator("json", createNurseSchema),
  async (c) => {
    const body = await c.req.json<Omit<Nurse, "id">>()

    const stmt = db.prepare<Omit<Nurse, "id">>(`
      INSERT INTO Nurse (name, phone, email, shift, hireDate)
      VALUES (@name, @phone, @email, @shift, @hireDate)
    `)

    const result = stmt.run(body)

    const newNurse = db
      .prepare<[number], Nurse>("SELECT * FROM Nurse WHERE id = ?")
      .get(Number(result.lastInsertRowid))

    return c.json(
      { message: "Nurse created", data: newNurse },
      201
    )
  }
)


const updateNurseSchema = z.object({
  name: z.string().min(5).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  shift: z.string().optional(),
  hireDate: z.string().optional(),
})

nurseRoutes.put(
  "/:id",
  zValidator("json", updateNurseSchema),
  async (c) => {
    const id = Number(c.req.param("id"))
    const body = await c.req.json()

    const exists = db
      .prepare("SELECT 1 FROM Nurse WHERE id = ?")
      .get(id)

    if (!exists) {
      return c.json({ message: "Nurse not found" }, 404)
    }

    const stmt = db.prepare(`
      UPDATE Nurse SET
        name = COALESCE(@name, name),
        phone = COALESCE(@phone, phone),
        email = COALESCE(@email, email),
        shift = COALESCE(@shift, shift),
        hireDate = COALESCE(@hireDate, hireDate)
      WHERE id = @id
    `)

    stmt.run({ ...body, id })

    const updated = db
      .prepare<[number], Nurse>("SELECT * FROM Nurse WHERE id = ?")
      .get(id)

    return c.json({
      message: "Nurse updated",
      data: updated,
    })
  }
)


nurseRoutes.delete("/:id", (c) => {
  const id = Number(c.req.param("id"))

  const result = db
    .prepare("DELETE FROM Nurse WHERE id = ?")
    .run(id)

  if (result.changes === 0) {
    return c.json({ message: "Nurse not found" }, 404)
  }

  return c.json({
    message: "Nurse deleted",
    id,
  })
})

export default nurseRoutes
