// Tour stops. Positions are plan metres: [x, y away from the road, height above that floor].
const E = 1.62, D = 1.35 + 1.62;   // eye level, and eye level on the raised pool deck
export const SHOTS = [
  { floor: 1, all: true, name: 'Arrival from the bypass road', from: [27, -24, 9], to: [13, -11, 2.4], look: [9, 6, 13], lookTo: [10, 6, 5], secs: 6 },
  { floor: 1, all: true, name: 'Main entrance', from: [6.6, -9.4, 1.5], to: [9.3, -4.6, 1.2], look: [9.6, 0, 1.7], lookTo: [9.6, 0, 1.55], secs: 6 },
  { floor: 1, name: 'Showroom', from: [12.9, 1.4, E], to: [12.9, 7.4, E], look: [8, 11, 1.1], lookTo: [4, 13, 1.1], secs: 5 },
  { floor: 1, all: true, name: 'Hotel entrance', from: [25.4, 19.4, 1.7], to: [20.4, 17.9, 1.2], look: [16, 17, 1.7], lookTo: [14.4, 17.2, 1.45], secs: 6 },
  { floor: 1, name: 'Reception', from: [12.8, 16.95, E], to: [10.4, 17.2, E], look: [11.2, 20.6, 1.25], lookTo: [11.6, 20.8, 1.3], secs: 6 },
  { floor: 1, name: 'Reception lounge', from: [8.9, 19.1, E], to: [9.5, 18.9, E], look: [12.6, 17.6, 1.1], lookTo: [12, 16.2, 1.0], secs: 5 },
  { floor: 2, name: 'First floor lounge', from: [9.95, 16.9, E], to: [10.5, 17.6, E], look: [12, 21, 0.8], lookTo: [11.6, 21.5, 0.7], secs: 5 },
  { floor: 4, name: 'Restaurant', from: [10.5, 0.9, E], to: [10.5, 8.6, E], look: [9.4, 12, 1], lookTo: [9.6, 16, 1.1], secs: 6 },
  { floor: 4, name: 'Banquet hall', from: [6.3, 7.1, E], to: [6.35, 11.4, E], look: [1.5, 11, 0.8], lookTo: [2, 8.6, 0.8], secs: 5 },
  { floor: 4, name: 'Restaurant kitchen', from: [10, 16.1, E], to: [10.1, 18.8, E], look: [12.4, 20.5, 0.9], lookTo: [12.2, 21.6, 0.9], secs: 4 },
  { floor: 4, all: true, name: 'Pool deck', from: [15.1, 1, D + 0.3], to: [15.1, 8.6, D + 0.2], look: [19.5, 8, 1.4], lookTo: [20.5, 11, 1.5], secs: 6 },
  { floor: 6, name: 'Hotel room', from: [4.45, 12.45, E], to: [3.75, 12.55, E], look: [1.9, 11.7, 1.0], lookTo: [1.2, 10.9, 0.85], secs: 5 },
  { floor: 6, name: 'Family room', from: [13.2, 16.0, E], to: [13.3, 15.0, E], look: [11.6, 13.0, 0.8], lookTo: [11.9, 12.2, 0.9], secs: 5 },
  { floor: 9, name: 'Breakfast terrace', from: [8.6, 4.2, E], to: [7.2, 9.3, E], look: [5, 12, 0.9], lookTo: [8.5, 13.5, 0.9], secs: 6 },
  { floor: 9, name: 'Terrace garden', from: [12.9, 14.2, E], to: [12.2, 13.3, E], look: [10, 9, 0.8], lookTo: [10.6, 8.5, 0.7], secs: 5 },
  { floor: 9, name: 'Gym', from: [10.1, 6.7, E], to: [10, 4.9, E], look: [12.5, 1.5, 0.9], lookTo: [13, 2.5, 0.8], secs: 4 },
  { floor: 9, all: true, name: 'The whole building', from: [30, -14, 3], to: [35, -25, 1], look: [10, 10, -12], lookTo: [10, 10, -13], secs: 6 },
];
