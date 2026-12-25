<p align="center">
  <img src="public/favicon.svg" width="110" alt="Code Time Machine logo">
</p>

<h1 align="center">Code Time Machine</h1>

<p align="center">Paste a public GitHub link and watch the project grow into a village, commit by commit.</p>

<p align="center"><a href="https://code-time-machine-jade.vercel.app/"><strong>Live demo</strong></a></p>

![Code Time Machine screenshot](screenshot.png)

## What you see

| In the repository | In the village |
|---|---|
| File under 50 lines | Grass |
| File of 50 to 149 lines | Tree |
| File of 150 lines or more | Wooden house |
| Deleted file | A snake strikes it |
| Contributor | Drone |

## Features

- Play, pause and scrub through a repository's history
- Hover over any item to see its file path and line count
- Sunny 3D scene with shadows, clouds and optional sound
- Large histories are condensed to at most 200 steps, and the 300 biggest files are shown

## Built with

React, Vite, three.js, React Three Fiber, GSAP, Node.js, Express and Oxlint. The website is hosted on Vercel and the server on Render.

## Run it locally

You need Node.js 22 or later and Git.

```bash
git clone https://github.com/thiyagarasan6380-alt/code-time-machine.git
cd code-time-machine
npm install
npm run server   # terminal 1: API on port 3001
npm run dev      # terminal 2: website on port 5173
```

## Limitations

- Only public GitHub repositories are supported.
- The free server sleeps when idle, so the first request can take about a minute.
- Very large repositories may time out.

## Author

**Thiyagarasan C** · [GitHub](https://github.com/thiyagarasan6380-alt)
