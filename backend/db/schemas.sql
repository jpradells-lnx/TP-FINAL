CREATE TABLE pacientes (
id SERIAL PRIMARY KEY,
dni INT NOT NULL UNIQUE,
contra VARCHAR(60) NOT NULL,
nombre VARCHAR(50) NOT NULL,
apellido VARCHAR(50) NOT NULL,
fecha_nacimiento DATE NOT NULL,
historia_clinica VARCHAR(1000),
rol VARCHAR(20) NOT NULL DEFAULT 'paciente'
    CHECK (rol IN ('paciente', 'admin'))
);

CREATE TABLE especialidades (
id SERIAL PRIMARY KEY,
nombre VARCHAR(50) NOT NULL,
descripcion VARCHAR(1000),
monto_consulta INT NOT NULL,
duracion INT NOT NULL DEFAULT 30,
medicos_disponibles BOOLEAN DEFAULT TRUE
);

CREATE TABLE medicos (
id SERIAL PRIMARY KEY,
especialidad INT NOT NULL REFERENCES especialidades(id) ON DELETE CASCADE,
nombre VARCHAR(50) NOT NULL,
apellido VARCHAR(50) NOT NULL,
fecha_nacimiento DATE NOT NULL,
mail VARCHAR(50)
);


CREATE TABLE turnos (
id SERIAL PRIMARY KEY,
hora TIME NOT NULL,
fecha DATE NOT NULL,
estado VARCHAR(20) NOT NULL,
paciente_asociado INT REFERENCES pacientes(id),
medico_asociado INT NOT NULL REFERENCES medicos(id) ON DELETE CASCADE
);
