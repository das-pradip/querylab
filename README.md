# QueryLab

A 21-day PostgreSQL practice app for analytics, data science and data engineering interviews. Exercises use synthetic payment and customer records.

## Run locally

Open this folder in VS Code. In the terminal, run `python -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. Press Ctrl+C to stop the server.

## Practice

Predict the result, write SQL from scratch and press Ctrl+Enter. The app checks output columns and rows against three datasets, including missing values and duplicate records. Review missed topics and try a timed interview for each role.

## Project structure

- index.html and style.css define the layout.
- app.js handles the editor, interviews and browser-local progress.
- course.js contains exercises, synthetic data and reference queries.
- engine.js runs PostgreSQL in a web worker with PGlite from pg/.
- Bundled assets include Lucide icons, Inter and JetBrains Mono. Keep the included third-party license files.

Progress is stored in the current browser for each site address. Interview explanations are self-assessed. Passing the sample tests does not guarantee correctness on every possible input.
