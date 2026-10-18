-- Separate visual short-exam copies from the standard bank without exposing
-- student diagnoses or labels in the student exam.
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS accessible_mode boolean NOT NULL DEFAULT false;

-- Remove the off-topic grade 10 TinyDB references and keep the replacements
-- within the App Inventor topics taught in Unit 4.
UPDATE public.questions
SET prompt = 'En App Inventor, ¿dónde se organizan los componentes visibles de una aplicación?',
    options = '["En el Diseñador","En Bloques","En el sistema operativo","En la galería"]'::jsonb,
    correct_answer = 'En el Diseñador',
    explanation = 'El Diseñador se usa para agregar y organizar la interfaz.'
WHERE grade = 10 AND type = 'multiple'
  AND (prompt ILIKE '%TinyDB%' OR prompt ILIKE '%TinyWebDB%');

UPDATE public.questions
SET prompt = 'La ventana donde se agregan y organizan los componentes de pantalla se llama ______.',
    correct_answer = 'Diseñador',
    explanation = 'En el Diseñador se prepara la interfaz de la aplicación.'
WHERE grade = 10 AND type = 'complete'
  AND (prompt ILIKE '%TinyDB%' OR prompt ILIKE '%TinyWebDB%' OR correct_answer ILIKE '%TinyDB%' OR correct_answer ILIKE '%TinyWebDB%');

UPDATE public.questions
SET type = 'true_false',
    prompt = 'En App Inventor, los eventos de un botón pueden iniciar operaciones programadas en Bloques. ¿Verdadero o falso?',
    options = '["Verdadero","Falso"]'::jsonb,
    correct_answer = 'Verdadero',
    explanation = 'El evento Clic del botón puede iniciar las instrucciones conectadas en Bloques.'
WHERE grade = 10 AND type = 'open'
  AND (prompt ILIKE '%TinyDB%' OR correct_answer ILIKE '%TinyDB%' OR explanation ILIKE '%TinyDB%');

UPDATE public.questions
SET prompt = 'Observa: [Botón.Calcular → multiplicar cantidad × precio → mostrar total]. ¿Qué valor se muestra si cantidad = 3 y precio = 4?',
    options = '["12","7","4","3"]'::jsonb,
    correct_answer = '12',
    explanation = 'El evento del botón calcula 3 × 4 y muestra 12.'
WHERE grade = 10 AND type = 'image'
  AND (prompt ILIKE '%TinyDB%' OR prompt ILIKE '%TinyWebDB%' OR correct_answer ILIKE '%TinyDB%' OR explanation ILIKE '%TinyDB%');

-- Five concise true/false items per grade. A legacy grade 10 TinyDB open
-- question, if still present, is converted above and counts as the first item.
WITH candidates (grade, item_no, prompt, answer, explanation) AS (
  VALUES
    (6,1,'Scratch usa bloques para programar videojuegos. ¿Verdadero o falso?','Verdadero','Scratch permite unir bloques de colores para crear programas.'),
    (6,2,'El escenario es el lugar donde actúan los personajes del juego. ¿Verdadero o falso?','Verdadero','El escenario muestra el espacio donde ocurre el videojuego.'),
    (6,3,'El bloque «mover 10 pasos» cambia el fondo del juego. ¿Verdadero o falso?','Falso','El bloque mueve el personaje; no cambia el fondo.'),
    (6,4,'La variable «vidas» puede guardar las oportunidades del jugador. ¿Verdadero o falso?','Verdadero','Una variable puede guardar el número de vidas.'),
    (6,5,'Un evento puede iniciar una acción cuando se presiona una tecla. ¿Verdadero o falso?','Verdadero','El evento de tecla inicia los bloques asociados.'),
    (7,1,'Una variable puede guardar puntos o vidas. ¿Verdadero o falso?','Verdadero','Las variables guardan datos del juego.'),
    (7,2,'El evento «al presionar tecla» puede iniciar un movimiento. ¿Verdadero o falso?','Verdadero','El evento detecta la tecla y ejecuta el movimiento.'),
    (7,3,'Cambiar la posición x mueve al personaje verticalmente. ¿Verdadero o falso?','Falso','La posición x mueve horizontalmente; y mueve verticalmente.'),
    (7,4,'Un nivel puede aumentar cuando el jugador cumple su objetivo. ¿Verdadero o falso?','Verdadero','La variable nivel puede avanzar al completar una etapa.'),
    (7,5,'Los bloques de movimiento no pueden responder a controles del teclado. ¿Verdadero o falso?','Falso','Los eventos de teclado pueden activar bloques de movimiento.'),
    (8,1,'Un algoritmo puede organizar entrada, proceso y salida. ¿Verdadero o falso?','Verdadero','Es una forma de ordenar los datos y acciones del algoritmo.'),
    (8,2,'En un diagrama de flujo, el rombo representa una decisión. ¿Verdadero o falso?','Verdadero','El rombo muestra una condición con posibles caminos.'),
    (8,3,'El área de un rectángulo se calcula base × altura. ¿Verdadero o falso?','Verdadero','La fórmula usa la base y la altura del rectángulo.'),
    (8,4,'Una estructura secuencial ejecuta los pasos en un orden definido. ¿Verdadero o falso?','Verdadero','Los pasos secuenciales se realizan uno después del otro.'),
    (8,5,'Una condición permite escoger una acción según el resultado. ¿Verdadero o falso?','Verdadero','Una estructura condicional toma decisiones.'),
    (9,1,'El Diseñador de App Inventor permite colocar componentes en la pantalla. ¿Verdadero o falso?','Verdadero','En el Diseñador se organiza la interfaz.'),
    (9,2,'Los bloques pueden programar lo que ocurre al tocar un botón. ¿Verdadero o falso?','Verdadero','El evento Clic activa las instrucciones asociadas.'),
    (9,3,'Una etiqueta (Label) es el componente para escribir datos de entrada. ¿Verdadero o falso?','Falso','El usuario escribe en TextBox; Label muestra texto.'),
    (9,4,'Una disposición vertical organiza componentes de arriba hacia abajo. ¿Verdadero o falso?','Verdadero','VerticalArrangement organiza en una columna.'),
    (9,5,'La propiedad Texto cambia las palabras que muestra una etiqueta. ¿Verdadero o falso?','Verdadero','La propiedad Texto define el contenido visible.'),
    (10,1,'El Diseñador organiza los componentes visibles de una aplicación. ¿Verdadero o falso?','Verdadero','La interfaz se organiza en la ventana Diseñador.'),
    (10,2,'El evento Clic de un botón puede iniciar un cálculo. ¿Verdadero o falso?','Verdadero','El evento activa los bloques de la operación.'),
    (10,3,'Una variable puede guardar un valor que cambia durante la app. ¿Verdadero o falso?','Verdadero','Las variables almacenan datos usados por la aplicación.'),
    (10,4,'Un TextBox sirve para mostrar un resultado fijo, no para recibir datos. ¿Verdadero o falso?','Falso','TextBox recibe texto escrito; Label puede mostrar resultados.'),
    (10,5,'VerticalArrangement permite ordenar componentes en una columna. ¿Verdadero o falso?','Verdadero','La disposición vertical coloca los elementos uno debajo de otro.'),
    (11,1,'La clave primaria identifica de forma única cada registro de una tabla. ¿Verdadero o falso?','Verdadero','Cada registro debe tener un identificador único.'),
    (11,2,'Una clave foránea relaciona una tabla con la clave de otra tabla. ¿Verdadero o falso?','Verdadero','La clave foránea apunta al registro relacionado.'),
    (11,3,'Un campo de fecha debe guardar nombres de personas. ¿Verdadero o falso?','Falso','El tipo de dato fecha guarda fechas.'),
    (11,4,'Una hospitalización puede relacionarse con un paciente y una habitación. ¿Verdadero o falso?','Verdadero','Esos datos se vinculan mediante claves foráneas.'),
    (11,5,'Las relaciones ayudan a conectar datos de distintas tablas. ¿Verdadero o falso?','Verdadero','Las relaciones enlazan registros relacionados.')
), existing AS (
  SELECT grade, count(*) AS amount
  FROM public.questions
  WHERE type = 'true_false' AND status = 'approved'
  GROUP BY grade
), numbered AS (
  SELECT c.*, row_number() OVER (PARTITION BY c.grade ORDER BY c.item_no) AS row_no
  FROM candidates c
)
INSERT INTO public.questions (grade, type, prompt, options, correct_answer, explanation, status)
SELECT n.grade, 'true_false', n.prompt, '["Verdadero","Falso"]'::jsonb,
       n.answer, n.explanation, 'approved'
FROM numbered n
LEFT JOIN existing e ON e.grade = n.grade
WHERE n.row_no > coalesce(e.amount, 0)
  AND NOT EXISTS (
    SELECT 1 FROM public.questions q
    WHERE q.grade = n.grade AND q.type = 'true_false' AND q.prompt = n.prompt
  );

-- Retire open-answer prompts from the active exam bank. Historical attempt
-- snapshots remain unchanged for audit and grade review.
UPDATE public.questions
SET status = 'draft'
WHERE type = 'open' AND status = 'approved';

-- Copy the existing visual/choice bank into a private short-exam pool. These
-- questions already contain options; diagram questions remain answer-by-choice.
INSERT INTO public.questions
  (grade, type, prompt, options, correct_answer, explanation, image_url, status, needs_review, accessible_mode)
SELECT q.grade, q.type, q.prompt, q.options, q.correct_answer, q.explanation,
       q.image_url, q.status, q.needs_review, true
FROM public.questions q
WHERE q.grade IN (6,7,8,10,11)
  AND q.type IN ('multiple','image')
  AND q.status = 'approved'
  AND q.accessible_mode = false
  AND NOT EXISTS (
    SELECT 1 FROM public.questions copy
    WHERE copy.grade = q.grade AND copy.type = q.type
      AND copy.prompt = q.prompt AND copy.accessible_mode = true
  );
