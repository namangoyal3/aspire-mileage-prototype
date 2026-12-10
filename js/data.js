'use strict';
/* Reference data. All people, companies and balances are fictional demo data. */
const TODAY = '2026-12-10';
const DATA_VER = 14; // bump on every release: old saved demo data is replaced automatically
const BUILD = 'v14 · Dec 10, 2026';
const CUR = { US: '$', UK: '£' };
const COMPANY = 'Brightline Inc.';
const TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'; // Esri tiles, no key; works from file://
const TILE_BACKUP = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const LOGO = 'https://cdn.prod.website-files.com/5ed5b60be1889f546024ada0/672b1e9d21d98dcfc6d10d5a_aspire-logo.webp';

const PL = {};
[
  ['o-sf', 'Aspire office, San Francisco', 'Office', 'US', 37.7897, -122.3972, 'office'],
  ['c-sj', 'Acme Corp, San Jose', 'Acme Corp', 'US', 37.3337, -121.8907, 'client'],
  ['c-pa', 'Northwind, Palo Alto', 'Northwind', 'US', 37.4419, -122.1430, 'client'],
  ['c-sac', 'Delta Foods, Sacramento', 'Delta Foods', 'US', 38.5816, -121.4944, 'client'],
  ['c-wc', 'Globex, Walnut Creek', 'Globex', 'US', 37.9101, -122.0652, 'client'],
  ['a-sfo', 'SFO Airport', 'SFO', 'US', 37.6213, -122.3790, 'airport'],
  ['h-maya', 'Home, Oakland', 'Home', 'US', 37.8044, -122.2712, 'home'],
  ['h-leo', 'Home, Berkeley', 'Home', 'US', 37.8715, -122.2730, 'home'],
  ['o-ldn', 'Aspire office, London', 'Office', 'UK', 51.5155, -0.0922, 'office'],
  ['c-bri', 'Initech, Bristol', 'Initech', 'UK', 51.4545, -2.5879, 'client'],
  ['c-oxf', 'Umbrella, Oxford', 'Umbrella', 'UK', 51.7520, -1.2577, 'client'],
  ['c-bhm', 'Hooli, Birmingham', 'Hooli', 'UK', 52.4862, -1.8904, 'client'],
  ['a-lhr', 'Heathrow Airport', 'Heathrow', 'UK', 51.4700, -0.4543, 'airport'],
  ['h-tom', 'Home, Reading', 'Home', 'UK', 51.4543, -0.9781, 'home'],
  ['s-safeway', 'Safeway supermarket, Oakland', 'Safeway', 'US', 37.8128, -122.2477, 'shop'],
  ['s-gym', 'Fitness SF, Oakland', 'Gym', 'US', 37.8270, -122.2650, 'shop'],
].forEach(([id, name, short, c, lat, lng, type]) => { PL[id] = { id, name, short, c, lat, lng, type }; });

const USERS0 = {
  u1: { id: 'u1', name: 'Maya Chen', first: 'Maya', title: 'Account Executive', role: 'employee', c: 'US', home: 'h-maya', office: 'o-sf', mgr: 'u3', device: 'company', vehicle: 'car', bank: 'Chase ••2231', setup: true, consent: true, osLoc: 'while', calendar: true, color: '#7F56D9' },
  u2: { id: 'u2', name: 'Tom Reed', first: 'Tom', title: 'Customer Success Lead', role: 'employee', c: 'UK', home: 'h-tom', office: 'o-ldn', mgr: 'u3', device: 'personal', vehicle: 'car', bank: 'Barclays ••7712', setup: true, consent: true, osLoc: 'while', calendar: true, color: '#E04F16' },
  u6: { id: 'u6', name: 'Leo Park', first: 'Leo', title: 'Sales Associate (new)', role: 'employee', c: 'US', home: 'h-leo', office: 'o-sf', mgr: 'u3', device: 'personal', vehicle: 'car', bank: null, setup: false, consent: false, color: '#0E9384' },
  u3: { id: 'u3', name: 'Priya Shah', first: 'Priya', title: 'Head of Sales', role: 'manager', c: 'US', color: '#DD2590' },
  u4: { id: 'u4', name: 'Sam Ortiz', first: 'Sam', title: 'Finance team', role: 'finance', c: 'US', color: '#175CD3' },
  u5: { id: 'u5', name: 'Alex Kim', first: 'Alex', title: 'Admin', role: 'admin', c: 'US', color: '#0C365A' },
};
const PERSONAS = [['u1', 'Employee · US'], ['u2', 'Employee · UK'], ['u6', 'New joiner'], ['u3', 'Manager'], ['u4', 'Finance'], ['u5', 'Admin']];

/* Statutory rates (per mile). US: IRS 2026. UK: HMRC AMAP from 6 Apr 2026. Date-effective, never retroactive. */
const RATES0 = [
  { c: 'US', v: 'car', from: '2026-01-01', rate: 0.725, src: 'IRS' },
  { c: 'US', v: 'car', from: '2026-07-01', rate: 0.76, src: 'IRS' },
  { c: 'UK', v: 'car', from: '2025-04-06', rate: 0.45, tierAt: 10000, tierRate: 0.25, src: 'HMRC' },
  { c: 'UK', v: 'car', from: '2026-04-06', rate: 0.55, tierAt: 10000, tierRate: 0.25, src: 'HMRC' },
  { c: 'UK', v: 'moto', from: '2011-04-06', rate: 0.24, src: 'HMRC' },
];
const SRC = { IRS: 'US government rate (IRS)', HMRC: 'UK government rate (HMRC)', Custom: 'Company rate' };
const VEH = { car: 'Car / van', moto: 'Motorcycle' };
const BUDGETS = ['Sales travel', 'Customer success', 'Events'];
const STATUS_PILL = { 'Pending Review': 'amber', 'Needs info': 'purple', 'Pending Payment': 'blue', 'Payment Submitted': 'blue', Paid: 'green', Rejected: 'red', Withdrawn: 'grey', Pending: 'amber', Approved: 'green', Unclassified: 'grey', Ready: 'green' };
const OPEN = ['Pending Review', 'Needs info', 'Pending Payment', 'Payment Submitted'];
const DEAD = ['Rejected', 'Withdrawn'];
