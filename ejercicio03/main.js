const http = require("http");
const repo = require("./repository/studentsRepository");

const PORT = 4000;

function getBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
      try { 
        resolve(JSON.parse(body)); 
      } catch { 
        resolve({}); 
      }
    });
  });
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function validateStudent(data) {
  const required = ["nombre", "correo", "carrera", "celular"];
  const missing = required.filter(f => !data[f] || String(data[f]).trim() === "");
  return missing;
}

const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  if (method === "GET" && url === "/students") {
    return sendJSON(res, 200, repo.getAll());
  }

  const matchId = url.match(/^\/students\/(\d+)$/);
  if (method === "GET" && matchId) {
    const student = repo.getById(Number(matchId[1]));
    if (!student) return sendJSON(res, 404, { error: "Estudiante no encontrado" });
    return sendJSON(res, 200, student);
  }

  if (method === "POST" && url === "/students") {
    const body = await getBody(req);
    const missing = validateStudent(body);

    if (missing.length > 0) {
      return sendJSON(res, 400, { 
        error: `Campos requeridos: ${missing.join(", ")}` 
      });
    }

    const created = repo.create(body);
    return sendJSON(res, 201, created);
  }

  if (method === "PUT" && matchId) {
    const body = await getBody(req);
    const updated = repo.update(Number(matchId[1]), body);

    if (!updated) {
      return sendJSON(res, 404, { error: "Estudiante no encontrado" });
    }

    return sendJSON(res, 200, updated);
  }

  if (method === "DELETE" && matchId) {
    const deleted = repo.remove(Number(matchId[1]));

    if (!deleted) {
      return sendJSON(res, 404, { error: "Estudiante no encontrado" });
    }

    return sendJSON(res, 200, { message: "Estudiante eliminado correctamente" });
  }

  if (method === "POST" && url === "/ListByStatus") {
    const body = await getBody(req);

    if (!body.estado) {
      return sendJSON(res, 400, { error: "Campo 'estado' requerido" });
    }

    return sendJSON(res, 200, repo.getByStatus(body.estado));
  }

  if (method === "POST" && url === "/ListByGrade") {
    const body = await getBody(req);

    if (body.promedio === undefined) {
      return sendJSON(res, 400, { error: "Campo 'promedio' requerido" });
    }

    return sendJSON(res, 200, repo.getByGrade(Number(body.promedio)));
  }

  sendJSON(res, 404, { error: "Ruta no encontrada" });
});

server.listen(PORT, () => {
  console.log(`API REST corriendo en http://localhost:${PORT}`);
});