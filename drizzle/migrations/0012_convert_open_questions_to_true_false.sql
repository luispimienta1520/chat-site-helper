-- Replace the former open-response items with concise, curriculum-aligned
-- true/false questions. Preserve the question rows and approve them for use.
WITH replacements (grade, item_no, prompt, answer, explanation) AS (
  VALUES
    (6,1,'En Scratch, un personaje puede tener movimiento programado con bloques. ¿Verdadero o falso?','Verdadero','Los bloques de movimiento controlan acciones como avanzar o girar.'),
    (6,2,'El escenario es el espacio donde aparecen los personajes de un videojuego. ¿Verdadero o falso?','Verdadero','El escenario contiene el fondo y el espacio de juego.'),
    (6,3,'Una mecánica de juego es una regla o acción que define cómo se juega. ¿Verdadero o falso?','Verdadero','Las mecánicas describen acciones y reglas, como recoger objetos.'),
    (6,4,'Una variable llamada «puntos» puede guardar la puntuación del jugador. ¿Verdadero o falso?','Verdadero','Las variables almacenan valores como puntos o vidas.'),
    (6,5,'El bloque «mover 10 pasos» sirve para cambiar el disfraz del personaje. ¿Verdadero o falso?','Falso','Ese bloque cambia la posición del personaje.'),
    (7,1,'Un evento de teclado puede iniciar el movimiento de un personaje en Scratch. ¿Verdadero o falso?','Verdadero','El evento de una tecla puede activar bloques de movimiento.'),
    (7,2,'La posición x controla el movimiento horizontal de un personaje. ¿Verdadero o falso?','Verdadero','En el escenario de Scratch, x corresponde al eje horizontal.'),
    (7,3,'Una variable puede guardar las vidas que le quedan al jugador. ¿Verdadero o falso?','Verdadero','La cantidad de vidas se puede representar con una variable.'),
    (7,4,'Un nivel puede cambiar cuando el jugador cumple una meta del juego. ¿Verdadero o falso?','Verdadero','Una regla puede avanzar al siguiente nivel al cumplir el objetivo.'),
    (7,5,'Los bloques de movimiento nunca pueden combinarse con controles del teclado. ¿Verdadero o falso?','Falso','Un evento de teclado puede activar bloques de movimiento.'),
    (8,1,'En un algoritmo, la entrada contiene los datos que se van a utilizar. ¿Verdadero o falso?','Verdadero','La entrada proporciona los datos para el proceso.'),
    (8,2,'En un diagrama de flujo, el rombo representa una decisión. ¿Verdadero o falso?','Verdadero','El rombo representa una condición con caminos posibles.'),
    (8,3,'El área de un rectángulo se calcula multiplicando base por altura. ¿Verdadero o falso?','Verdadero','La fórmula del área es base × altura.'),
    (8,4,'Una estructura secuencial ejecuta los pasos uno después del otro. ¿Verdadero o falso?','Verdadero','En una secuencia, las instrucciones siguen un orden definido.'),
    (8,5,'Una condición permite escoger acciones según si se cumple una regla. ¿Verdadero o falso?','Verdadero','Una estructura condicional toma una decisión.'),
    (9,1,'En MIT App Inventor, el Diseñador permite organizar componentes de la interfaz. ¿Verdadero o falso?','Verdadero','El Diseñador se usa para construir visualmente las pantallas.'),
    (9,2,'Los Bloques permiten definir qué sucede cuando se toca un botón. ¿Verdadero o falso?','Verdadero','Los bloques programan eventos y acciones de los componentes.'),
    (9,3,'Una etiqueta (Label) se usa principalmente para que el usuario escriba datos. ¿Verdadero o falso?','Falso','Un cuadro de texto recibe datos; una etiqueta muestra texto.'),
    (9,4,'Una disposición vertical organiza componentes de arriba hacia abajo. ¿Verdadero o falso?','Verdadero','La disposición vertical ordena los componentes en una columna.'),
    (9,5,'La propiedad Texto puede cambiar las palabras visibles en una etiqueta. ¿Verdadero o falso?','Verdadero','La propiedad Texto define el contenido que muestra el componente.'),
    (10,1,'En App Inventor, el Diseñador organiza la interfaz y los Bloques programan su comportamiento. ¿Verdadero o falso?','Verdadero','Cada entorno cumple esa función dentro del proyecto.'),
    (10,2,'El evento Clic de un botón puede iniciar una operación con variables. ¿Verdadero o falso?','Verdadero','El evento puede ejecutar los bloques conectados al botón.'),
    (10,3,'Una variable puede guardar un valor que cambia durante el uso de una aplicación. ¿Verdadero o falso?','Verdadero','Las variables conservan datos que pueden actualizarse.'),
    (10,4,'Una disposición vertical coloca sus componentes uno al lado del otro en una fila. ¿Verdadero o falso?','Falso','La disposición vertical coloca los componentes en una columna.'),
    (10,5,'El evento de un botón puede hacer que una etiqueta muestre un resultado. ¿Verdadero o falso?','Verdadero','Los bloques del evento pueden cambiar la propiedad Texto de una etiqueta.'),
    (11,1,'Una base de datos relacional organiza información en tablas que pueden relacionarse. ¿Verdadero o falso?','Verdadero','Las relaciones conectan datos de tablas mediante campos relacionados.'),
    (11,2,'La clave primaria identifica de manera única cada registro de una tabla. ¿Verdadero o falso?','Verdadero','La clave primaria distingue cada registro.'),
    (11,3,'Una clave foránea puede conectar un registro con otro registro de una tabla relacionada. ¿Verdadero o falso?','Verdadero','La clave foránea referencia una clave de otra tabla.'),
    (11,4,'En el modelo del hospital, una hospitalización puede relacionarse con un paciente y una habitación. ¿Verdadero o falso?','Verdadero','La hospitalización puede guardar referencias a ambos registros.'),
    (11,5,'En el modelo del restaurante, un pedido puede incluir varios platos con sus cantidades. ¿Verdadero o falso?','Verdadero','El detalle del pedido puede registrar cada plato y cantidad.')
), ranked_open AS (
  SELECT q.id, q.grade,
         row_number() OVER (PARTITION BY q.grade ORDER BY q.created_at, q.id) AS item_no
  FROM public.questions q
  WHERE q.type = 'open'
)
UPDATE public.questions AS q
SET type = 'true_false',
    prompt = r.prompt,
    options = '["Verdadero","Falso"]'::jsonb,
    correct_answer = r.answer,
    explanation = r.explanation,
    status = 'approved',
    needs_review = false
FROM ranked_open AS o
JOIN replacements AS r
  ON r.grade = o.grade
 AND r.item_no = ((o.item_no - 1) % 5) + 1
WHERE q.id = o.id;

-- The regular exam has five questions per section. 0011 may have already
-- added five approved true/false candidates, so keep only five approved
-- regular questions per grade after converting the former open questions.
WITH ranked_true_false AS (
  SELECT id,
         row_number() OVER (PARTITION BY grade ORDER BY created_at, id) AS item_no
  FROM public.questions
  WHERE type = 'true_false'
    AND status = 'approved'
    AND accessible_mode = false
)
UPDATE public.questions AS q
SET status = 'draft'
FROM ranked_true_false AS ranked
WHERE q.id = ranked.id
  AND ranked.item_no > 5;
