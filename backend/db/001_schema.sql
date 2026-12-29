CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  version INT NOT NULL DEFAULT 0,
  rol VARCHAR(10) NOT NULL DEFAULT 'usuario' CHECK (rol IN ('admin','usuario')),
  activo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE incidencias (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL CHECK (length(trim(titulo)) > 0),
  descripcion TEXT NOT NULL DEFAULT '',
  prioridad VARCHAR(10) NOT NULL CHECK (prioridad IN ('baja','media','alta','critica')),
  estado VARCHAR(12) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','en_proceso','resuelta','cerrada')),
  creador_id INT NOT NULL REFERENCES usuarios(id),
  responsable_id INT REFERENCES usuarios(id),
  fecha_registro TIMESTAMPTZ NOT NULL DEFAULT now(),
  fecha_resolucion TIMESTAMPTZ CHECK (fecha_resolucion >= fecha_registro)
);
CREATE TABLE historial (
  id SERIAL PRIMARY KEY,
  incidencia_id INT NOT NULL REFERENCES incidencias(id) ON DELETE CASCADE,
  usuario_id INT NOT NULL REFERENCES usuarios(id),
  detalle TEXT NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT now()
);
