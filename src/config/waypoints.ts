export interface SkyPalette {
  zenith: string;
  mid: string;
  horizon: string;
  sun: string;
  waterDeep: string;
  waterShallow: string;
  fog: string;
}

export type StationId =
  | 'welcome'
  | 'about'
  | 'projects'
  | 'experience'
  | 'achievements'
  | 'contact';

export interface StationWaypoint {
  id: StationId;
  code: string;
  name: string;
  sectionLabel: string;
  /** Scroll progress stop (0..1) */
  progress: number;
  /** Parametric position (0..1) along the railway track spline */
  trainT: number;
  /** Which side of the track the station platform rises from */
  side: 'left' | 'right';
  /** Overlay card alignment to avoid covering the 3D landmark & train */
  cardAlign: 'left' | 'right' | 'center';
  /** 3D coordinates of the landmark platform center */
  landmarkPosition: [number, number, number];
  /** 3D camera position when stopped at this station (or facing Driver at Stop 0) */
  cameraPosition: [number, number, number];
  /** 3D camera lookAt target shifted slightly left so landmark frames cleanly on the right */
  lookAt: [number, number, number];
  /** Sky/water atmosphere palette at this stop */
  palette: SkyPalette;
}

export const RAILWAY_TRACK_POINTS: [number, number, number][] = [
  [0, 0.14, 18],
  [3.5, 0.14, -20],
  [-2.5, 0.14, -60],
  [-5.5, 0.14, -100],
  [2.5, 0.14, -140],
  [6.5, 0.14, -180],
  [1.5, 0.14, -220],
];

export const WAYPOINTS: StationWaypoint[] = [
  {
    id: 'welcome',
    code: '01',
    name: 'Introduction',
    sectionLabel: 'Intro',
    progress: 0.0,
    trainT: 0.05,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [8.5, 0, 2],
    cameraPosition: [-1.6, 2.3, -1.2],
    lookAt: [2.45, 1.8, 4.4],
    palette: {
      zenith: '#1867c0',
      mid: '#4ea8ef',
      horizon: '#cde9ff',
      sun: '#fffbe6',
      waterDeep: '#2e88c7',
      waterShallow: '#7fd1e8',
      fog: '#b8e0ff',
    },
  },
  {
    id: 'about',
    code: '02',
    name: 'About & Education',
    sectionLabel: 'About',
    progress: 0.24,
    trainT: 0.23,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [8.5, 0, -40.5],
    cameraPosition: [-3.2, 3.2, -31.5],
    lookAt: [5.0, 2.1, -40.5],
    palette: {
      zenith: '#1d6ec9',
      mid: '#5fb2f2',
      horizon: '#d8efff',
      sun: '#fff9df',
      waterDeep: '#3290cc',
      waterShallow: '#8cd6eb',
      fog: '#c4e4ff',
    },
  },
  {
    id: 'projects',
    code: '03',
    name: 'Projects',
    sectionLabel: 'Projects',
    progress: 0.43,
    trainT: 0.41,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [4.5, 0, -84.0],
    cameraPosition: [-6.5, 3.5, -73.5],
    lookAt: [1.2, 2.3, -83.5],
    palette: {
      zenith: '#2167bd',
      mid: '#67aeea',
      horizon: '#e3f0ff',
      sun: '#fff5d4',
      waterDeep: '#3687bf',
      waterShallow: '#92d2e6',
      fog: '#cce5fb',
    },
  },
  {
    id: 'experience',
    code: '04',
    name: 'Experience',
    sectionLabel: 'Experience',
    progress: 0.62,
    trainT: 0.6,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [7.5, 0, -126.5],
    cameraPosition: [-4.2, 3.6, -115.5],
    lookAt: [3.8, 3.0, -126.5],
    palette: {
      zenith: '#2561b3',
      mid: '#79a8df',
      horizon: '#ffe1cf',
      sun: '#ffefc2',
      waterDeep: '#3b7bb0',
      waterShallow: '#b4d6e0',
      fog: '#ebd9dd',
    },
  },
  {
    id: 'achievements',
    code: '05',
    name: 'Milestones & Certs',
    sectionLabel: 'Milestones',
    progress: 0.81,
    trainT: 0.78,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [14.5, 0, -168.5],
    cameraPosition: [1.5, 3.1, -160.5],
    lookAt: [10.5, 2.5, -168.5],
    palette: {
      zenith: '#2a529e',
      mid: '#8e8fd1',
      horizon: '#ffd2c2',
      sun: '#ffe3ad',
      waterDeep: '#356699',
      waterShallow: '#d1b5ca',
      fog: '#efc6c8',
    },
  },
  {
    id: 'contact',
    code: '06',
    name: 'Contact',
    sectionLabel: 'Contact',
    progress: 1.0,
    trainT: 0.94,
    side: 'right',
    cardAlign: 'left',
    landmarkPosition: [11.0, 0, -208.0],
    cameraPosition: [-2.5, 3.8, -196.0],
    lookAt: [7.0, 3.6, -208.0],
    palette: {
      zenith: '#1c3172',
      mid: '#8a6fb0',
      horizon: '#ffb08a',
      sun: '#ffc978',
      waterDeep: '#284a7e',
      waterShallow: '#e0a3b0',
      fog: '#eeb0a6',
    },
  },
];
