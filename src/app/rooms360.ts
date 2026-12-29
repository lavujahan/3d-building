// Rooms with a look-around picture. at / look: plan position of the viewer and what they face first. The pictures are made by `npm run rooms`.
export interface RoomView { id: string; name: string; floors: number[]; from: number; at: [number, number]; look: [number, number]; open?: boolean; up?: number }
const HOTEL = [5, 6, 7, 8];                    // four floors with the same rooms; only Room 5 differs on the fourth
export const ROOM_VIEWS: RoomView[] = [
  { id: 'g-showroom', name: 'Showroom', floors: [1], from: 1, at: [12.4, 5.2], look: [6, 11] },
  { id: 'g-reception', name: 'Reception', floors: [1], from: 1, at: [11.1, 17.6], look: [11.7, 21] },
  { id: 'f-showroom', name: 'Showroom', floors: [2, 3], from: 2, at: [10.9, 6.6], look: [6, 11] },
  { id: 'f-lounge', name: 'Lounge', floors: [2, 3], from: 2, at: [11.2, 18.2], look: [11.9, 21.5] },
  { id: 'restaurant', name: 'Restaurant', floors: [4], from: 4, at: [10.5, 6.4], look: [9.6, 13] },
  { id: 'banquet', name: 'Banquet', floors: [4], from: 4, at: [5.7, 9.6], look: [2, 9.2] },
  { id: 'r-kitchen', name: 'Kitchen', floors: [4], from: 4, at: [10.6, 18], look: [12.2, 21] },
  { id: 'pool', name: 'Swimming pool', floors: [4], from: 4, at: [15.3, 3.4], look: [19, 6.4], open: true, up: 1.35 },
  { id: 'room1', name: 'Room 1', floors: HOTEL, from: 5, at: [3.8, 14.5], look: [1.6, 15.6] },
  { id: 'room2', name: 'Room 2', floors: HOTEL, from: 5, at: [3.7, 12.5], look: [1.6, 11.2] },
  { id: 'room3', name: 'Room 3', floors: HOTEL, from: 5, at: [3.7, 7.4], look: [1.6, 8.6] },
  { id: 'room4', name: 'Room 4', floors: HOTEL, from: 5, at: [12.6, 19.7], look: [10.8, 21.4] },
  { id: 'room5', name: 'Room 5', floors: [5], from: 5, at: [11.2, 14.6], look: [12.8, 13] },
  { id: 'family', name: 'Room 5', floors: [6, 7, 8], from: 6, at: [13.2, 15.2], look: [11.8, 12.8] },
  { id: 'room6', name: 'Room 6', floors: HOTEL, from: 5, at: [11.2, 8.8], look: [12.8, 10.4] },
  { id: 'room7', name: 'Room 7', floors: HOTEL, from: 5, at: [11.2, 7], look: [12.8, 5.4] },
  { id: 'room8', name: 'Room 8', floors: HOTEL, from: 5, at: [11.2, 1.1], look: [12.8, 2.7] },
  { id: 'passage', name: 'Passage', floors: HOTEL, from: 5, at: [7.5, 4], look: [7.5, 12] },
  { id: 'breakfast', name: 'Breakfast terrace', floors: [9], from: 9, at: [3.4, 8.2], look: [4.6, 14] },
  { id: 'terrace', name: 'Open terrace', floors: [9], from: 9, at: [11.6, 9], look: [11.6, 14], open: true },
  { id: 'gym', name: 'Gym', floors: [9], from: 9, at: [11.5, 4.4], look: [12.4, 1.6] },
  { id: 't-kitchen', name: 'Kitchen', floors: [9], from: 9, at: [10.9, 17.4], look: [12, 21] },
];
export const roomsOn = (k: number | null) => (k === null ? [] : ROOM_VIEWS.filter((r) => r.floors.includes(k)));
export const yawOf = (r: RoomView) => Math.atan2(-(r.look[0] - r.at[0]), r.look[1] - r.at[1]);   // three's turn about the upright axis; 0 faces away from the road
