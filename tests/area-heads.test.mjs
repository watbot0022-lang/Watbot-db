// หัวหน้ากลุ่มสาระการเรียนรู้: ตั้งรายกลุ่มสาระในค่าตั้งของปี แสดงบน ปพ.5 และยกไปปีใหม่
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { makeEnv } from "../dev/server.mjs";
import { PASSWORD } from "../dev/seed.mjs";

const ORIGIN = "http://school.test";

test("หัวหน้ากลุ่มสาระ: บันทึกเฉพาะกลุ่มสาระในระบบ ส่งไปกับข้อมูลรายวิชา และยกไปปีการศึกษาใหม่", async () => {
  const env = await makeEnv();
  const r = await worker.fetch(new Request(ORIGIN + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify({ email: "admin@test.local", password: PASSWORD }) }), env);
  const cookie = r.headers.get("Set-Cookie").split(";")[0];
  const call = async (method, path, body, expect = 200) => {
    const res = await worker.fetch(new Request(ORIGIN + path, { method, headers: { "Content-Type": "application/json", Origin: ORIGIN, Cookie: cookie }, body: body ? JSON.stringify(body) : undefined }), env);
    const data = await res.json().catch(() => null);
    assert.equal(res.status, expect, `${method} ${path} → ${res.status} ${JSON.stringify(data)}`);
    return data;
  };
  const { settings: s0 } = await call("GET", "/api/admin/settings");
  assert.deepEqual(s0.area_head_names, {});
  await call("PUT", "/api/admin/settings", { ...s0, area_head_names: { "ภาษาไทย": "  นางสมศรี ใจดี ", "คณิตศาสตร์": "", "วิชาปลอม": "x" } });
  const { settings: s1 } = await call("GET", "/api/admin/settings");
  assert.deepEqual(s1.area_head_names, { "ภาษาไทย": "นางสมศรี ใจดี" });
  await call("POST", "/api/admin/import/homerooms", { rows: [{ room: "ป.4/1", teachers: "ครูสมใจ ใจดี" }] });
  await call("POST", "/api/admin/subjects/template", { grades: ["ป.4"] });
  await call("POST", "/api/admin/courses/generate", {});
  const { courses } = await call("GET", "/api/admin/courses");
  const c = courses.find((x) => x.code === "ท14101");
  const d = await call("GET", `/api/courses/${c.id}`);
  assert.equal(d.course.learning_area, "ภาษาไทย");
  assert.equal(d.settings.area_head_names["ภาษาไทย"], "นางสมศรี ใจดี");
  // ปีใหม่ยกชื่อหัวหน้ากลุ่มสาระไปด้วย
  await call("POST", "/api/setup/years", { year_be: 2575, terms: [{ term_number: 1, start_date: "2032-05-16", end_date: "2032-10-10" }] });
  const y = (await call("GET", "/api/setup/years")).years.find((x) => x.year_be === 2575);
  const { settings: s2 } = await call("GET", `/api/admin/settings?year=${y.id}`);
  assert.deepEqual(s2.area_head_names, { "ภาษาไทย": "นางสมศรี ใจดี" });
});
