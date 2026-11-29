# Ruso A1 · Точка Ру — web de práctica (v2)

Web para estudiar ruso nivel A1 con el libro *Точка Ру A1*: vocabulario con audio, gramática, pronunciación,
monólogos y simulacro de examen. Funciona en el celular y en la computadora, con cuentas y progreso en la nube.

## Qué incluye

- **Hoy**: meta diaria, racha, repaso inteligente (repetición espaciada) y la lección que toca.
- **Curso**: unidades 1–5 por lecciones (1.1 … 5.3), con palabras, gramática y teoría de cada lección.
- **Practicar**: 11 modos de vocabulario (tarjetas, escuchar, parejas, dictado, acento, micrófono…),
  gramática por temas, 6 modos de frases y conjugación de 59 verbos.
- **Hablar**: preguntas del examen oral con respuesta modelo, monólogos (leer, memorizar con huecos y
  grabarse; también textos propios) y pronunciación con reconocimiento de voz.
- **Teoría**: alfabeto con audio, 12 reglas de pronunciación, tablas de gramática y verbos conjugados.
- **Simulacro de examen**: léxico y gramática, audición, lectura, escritura y oral, con nota final.

## Estructura

```
app.py              Flask: cuentas, progreso, repaso espaciado, preferencias (y migra la base de datos sola)
requirements.txt
Procfile            gunicorn
static/
  index.html        página única
  css/app.css       diseño (claro y oscuro)
  js/               core.js, runner.js (ejercicios), pages.js, speak.js (hablar), exam.js (simulacro)
  data/             vocab, gram, sent, lessons, verbs, speak, texts, alphabet (.json) y tabla.html
  audio/irina|ruslan/{w,s,x}/<id>.mp3   voces femenina y masculina
  icons/, manifest.webmanifest           para instalarla en el celular
```

## Probar en local

```
pip install -r requirements.txt
SECRET_KEY=algo python -m flask --app app run
```

Sin `DATABASE_URL` usa SQLite (`local.db`).

## Publicar en Railway

Variables: `DATABASE_URL=${{Postgres.DATABASE_URL}}` y `SECRET_KEY`.
Al arrancar, la app añade sola las columnas nuevas (`box`, `due`, `prefs`): no hay que tocar la base de datos.

```
git add -A
git commit -m "Web v2"
git push
```

## Audio

Generado con Piper (voces `ru_RU-irina-medium` y `ru_RU-ruslan-medium`), con el acento marcado en cada palabra,
y verificado automáticamente con un reconocedor de voz (GigaAM). Ante la duda, sigue la pronunciación de tu profesora.
