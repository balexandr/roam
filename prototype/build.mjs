// Builds data.js for the mystery-place prototype from Natural Earth (world-atlas 50m).
import fs from 'fs'
import { feature, neighbors } from 'topojson-client'
import { geoCentroid, geoDistance, geoMercator, geoEqualEarth, geoPath, geoArea } from 'd3-geo'

const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'))
const geoms = topo.objects.countries.geometries
const feats = feature(topo, topo.objects.countries).features
const nbrs = neighbors(geoms)

const SKIP = new Set(['Antarctica', 'Ashmore and Cartier Is.', 'Siachen Glacier', 'Indian Ocean Ter.', 'Br. Indian Ocean Ter.', 'Heard I. and McDonald Is.', 'S. Geo. and the Is.', 'Fr. S. Antarctic Lands', 'N. Cyprus', 'Somaliland', 'Åland', 'Norfolk Island', 'Pitcairn Is.', 'Wallis and Futuna Is.', 'Niue', 'Cook Is.', 'Saint Helena', 'St. Pierre and Miquelon', 'St-Barthélemy', 'St-Martin', 'Sint Maarten', 'Montserrat', 'Anguilla', 'Guernsey', 'Jersey', 'Isle of Man', 'Faeroe Is.', 'Macao', 'N. Mariana Is.', 'Guam', 'American Samoa', 'Fr. Polynesia', 'New Caledonia', 'Turks and Caicos Is.', 'Cayman Is.', 'British Virgin Is.', 'U.S. Virgin Is.', 'Aruba', 'Curaçao', 'Bermuda', 'Falkland Is.'])
const RENAME = {
  'Antigua and Barb.': 'Antigua and Barbuda', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Central African Rep.': 'Central African Republic',
  'Dem. Rep. Congo': 'DR Congo', 'Dominican Rep.': 'Dominican Republic', 'Eq. Guinea': 'Equatorial Guinea', 'S. Sudan': 'South Sudan',
  'Solomon Is.': 'Solomon Islands', 'Marshall Is.': 'Marshall Islands', 'United States of America': 'United States', 'Macedonia': 'North Macedonia',
  'eSwatini': 'Eswatini', 'W. Sahara': 'Western Sahara', 'St. Kitts and Nevis': 'Saint Kitts and Nevis', 'St. Vin. and Gren.': 'Saint Vincent and the Grenadines',
  'São Tomé and Principe': 'Sao Tome and Principe', "Côte d'Ivoire": 'Ivory Coast', 'Congo': 'Republic of the Congo', 'Vatican': 'Vatican City',
}
const ANSWERS = new Set(`Argentina Australia Austria Brazil Canada Chile China Colombia Cuba Egypt Ethiopia Finland France Germany Greece Iceland India Indonesia
Iran Iraq Ireland Italy Japan Kenya Madagascar Mexico Mongolia Morocco Nepal New Zealand Nigeria Norway Pakistan Peru Philippines Poland Portugal Russia
Saudi Arabia South Africa South Korea Spain Sweden Switzerland Thailand Turkey Ukraine United Kingdom United States Vietnam Venezuela Kazakhstan Algeria
Libya Bolivia Ecuador Cambodia Malaysia Afghanistan Somalia Tanzania Angola Namibia Botswana Zimbabwe Ghana Mali Chad Sudan Bangladesh Sri Lanka Myanmar
Netherlands Belgium Denmark Romania Hungary Czechia Croatia Israel Jordan Syria Yemen Oman Jamaica Haiti Panama Costa Rica Guatemala Honduras Paraguay
Uruguay Greenland Papua New Guinea Taiwan North Korea Laos Uzbekistan Turkmenistan Senegal Cameroon Uganda Zambia Mozambique Tunisia`.split(/\s+/).join(' ')
  .replace(/New Zealand|Saudi Arabia|South Africa|South Korea|United Kingdom|United States|Sri Lanka|Costa Rica|Papua New Guinea|North Korea/g, (m) => m.replace(/ /g, '_')).split(' ').map((s) => s.replace(/_/g, ' ')))

// Main landmass: largest polygon, plus parts within 800 km of it or at
// least 5% of its size within 1,400 km (keeps Hokkaido; drops the Canaries,
// Azores, Alaska, French Guiana, Svalbard).
function mainland(f) {
  if (f.geometry.type !== 'MultiPolygon') return f
  const polys = f.geometry.coordinates.map((c) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: c } }))
  polys.sort((a, b) => geoArea(b) - geoArea(a))
  const c0 = geoCentroid(polys[0])
  const a0 = geoArea(polys[0])
  const keep = polys.filter((p, i) => { if (i === 0) return true; const km = geoDistance(geoCentroid(p), c0) * 6371; return km < 800 || (km < 1400 && geoArea(p) >= a0 * 0.05) })
  return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: keep.map((p) => p.geometry.coordinates) } }
}

const round = (d) => d.replace(/(\d+\.\d)\d+/g, '$1')
const W = 640, H = 330
const world = geoEqualEarth().fitSize([W, H], { type: 'FeatureCollection', features: feats.filter((f) => f.properties.name !== 'Antarctica') })
const worldPath = geoPath(world)

const keepIdx = feats.map((f, i) => (SKIP.has(f.properties.name) ? -1 : i)).filter((i) => i >= 0)
const pos = new Map(keepIdx.map((i, k) => [i, k]))
const out = keepIdx.map((i) => {
  const f = feats[i]
  const main = mainland(f)
  const [clon] = geoCentroid(main)
  const sil = geoMercator().rotate([-clon, 0]).fitSize([200, 200], main) // centered, so the date line can't split it
  const name = RENAME[f.properties.name] || f.properties.name
  return {
    n: name,
    c: geoCentroid(main).map((v) => +v.toFixed(2)),
    s: round(geoPath(sil)(main) || ''),
    m: round(worldPath(f) || ''),
    nb: nbrs[i].filter((j) => pos.has(j)).map((j) => pos.get(j)),
    a: ANSWERS.has(name) ? 1 : 0,
  }
})
const missing = [...ANSWERS].filter((a) => !out.some((o) => o.n === a))
console.log('countries', out.length, 'answers', out.filter((o) => o.a).length, 'missing', missing)
fs.writeFileSync(process.argv[2], 'const GEO = ' + JSON.stringify({ w: W, h: H, list: out }) + '\n')
console.log('bytes', fs.statSync(process.argv[2]).size)
