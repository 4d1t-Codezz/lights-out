// The 2026 Abu Dhabi GP entry list (names, numbers and teams from OpenF1), in the order they qualified.
export const DRIVERS = [
  ['HAD', 'Isack Hadjar', 6, 'Red Bull Racing'], ['ANT', 'Kimi Antonelli', 12, 'Mercedes'], ['RUS', 'George Russell', 63, 'Mercedes'], ['VER', 'Max Verstappen', 3, 'Red Bull Racing'], ['PIA', 'Oscar Piastri', 81, 'McLaren'], ['HAM', 'Lewis Hamilton', 44, 'Ferrari'],
  ['NOR', 'Lando Norris', 1, 'McLaren'], ['LEC', 'Charles Leclerc', 16, 'Ferrari'], ['LIN', 'Arvid Lindblad', 41, 'Racing Bulls'], ['LAW', 'Liam Lawson', 30, 'Racing Bulls'], ['GAS', 'Pierre Gasly', 10, 'Alpine'], ['HUL', 'Nico Hülkenberg', 27, 'Audi'],
  ['COL', 'Franco Colapinto', 43, 'Alpine'], ['BOR', 'Gabriel Bortoleto', 5, 'Audi'], ['SAI', 'Carlos Sainz', 55, 'Williams'], ['ALB', 'Alex Albon', 23, 'Williams'], ['BEA', 'Oliver Bearman', 87, 'Haas F1 Team'], ['CAM', 'Rafael Câmara', 51, 'Haas F1 Team'],
  ['ALO', 'Fernando Alonso', 14, 'Aston Martin'], ['STR', 'Lance Stroll', 18, 'Aston Martin'], ['PER', 'Sergio Pérez', 11, 'Cadillac'], ['BOT', 'Valtteri Bottas', 77, 'Cadillac'],
].map(([code, name, number, team]) => ({ code, name, number, team }));
export const TEAM_COLOR = { McLaren: '#ff8000', Mercedes: '#00d7b6', 'Red Bull Racing': '#4781d7', Ferrari: '#ed1131', Williams: '#1868db', 'Racing Bulls': '#6c98ff', 'Aston Martin': '#229971', 'Haas F1 Team': '#c3c6c8', Audi: '#f50537', Alpine: '#00a1e8', Cadillac: '#909090' };
export const TEAM_NAME = { 'Red Bull Racing': 'Red Bull', 'Haas F1 Team': 'Haas' };
