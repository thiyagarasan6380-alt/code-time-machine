// changes: file path -> total lines after the commit (0 = deleted)
export const commits = [
  { message: 'Start project', changes: { 'src/App.jsx': 40, 'src/main.jsx': 15, 'styles/index.css': 30 } },
  { message: 'Add components', changes: { 'components/Navbar.jsx': 60, 'components/Card.jsx': 45, 'src/App.jsx': 80 } },
  { message: 'Create server', changes: { 'server/index.js': 70, 'server/routes.js': 40 } },
  { message: 'Read git history', changes: { 'server/gitLog.js': 190, 'server/routes.js': 95, 'utils/parse.js': 80 } },
  { message: 'Build the city', changes: { 'components/City.jsx': 260, 'styles/city.css': 80, 'src/App.jsx': 130 } },
  { message: 'Add timeline', changes: { 'components/Timeline.jsx': 180, 'utils/format.js': 35, 'styles/index.css': 120 } },
  { message: 'Remove old card', changes: { 'components/Card.jsx': 0, 'components/Modal.jsx': 110 } },
  { message: 'Polish and fix bugs', changes: { 'server/gitLog.js': 310, 'utils/parse.js': 200, 'components/City.jsx': 320 } },
]
