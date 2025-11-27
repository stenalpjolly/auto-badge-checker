export type Guest = {
  id: number;
  name: string;
  status: 'Pending' | 'Arrived';
  arrivalTime: string | null;
};

export const GUEST_LIST: Guest[] = [
  { id: 1, name: 'Eleanor Vance', status: 'Pending', arrivalTime: null },
  { id: 2, name: 'Jasper Reed', status: 'Pending', arrivalTime: null },
  { id: 3, name: 'Seraphina Monroe', status: 'Pending', arrivalTime: null },
  { id: 4, name: 'Caspian Blackwood', status: 'Pending', arrivalTime: null },
  { id: 5, name: 'Aurora Sterling', status: 'Pending', arrivalTime: null },
  { id: 6, name: 'Orion Valerius', status: 'Pending', arrivalTime: null },
  { id: 7, name: 'Lyra Moon', status: 'Pending', arrivalTime: null },
  { id: 8, name: 'Atticus Finch', status: 'Pending', arrivalTime: null },
  { id: 9, name: 'Genevieve Lacroix', status: 'Pending', arrivalTime: null },
  { id: 10, name: 'Felix Everard', status: 'Pending', arrivalTime: null },
  { id: 11, name: 'Isadora Faye', status: 'Pending', arrivalTime: null },
  { id: 12, name: 'Ronan Atlas', status: 'Pending', arrivalTime: null },
];
