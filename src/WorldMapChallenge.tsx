import React from "react";

export type MapPoint = { lat: number; lng: number };

type WorldMapChallengeProps = {
  guess: MapPoint | null;
  onGuess: (point: MapPoint) => void;
  target: MapPoint;
  targetName: string;
  reveal: boolean;
  disabled: boolean;
};

const project = (lng: number, lat: number) => ({
  x: ((lng + 180) / 360) * 1000,
  y: ((90 - lat) / 180) * 500,
});

const landmasses: number[][][] = [
  [[-168,70],[-150,70],[-138,61],[-130,54],[-126,45],[-123,38],[-117,32],[-108,24],[-98,17],[-90,15],[-84,9],[-80,9],[-77,18],[-82,25],[-78,34],[-72,42],[-62,48],[-55,54],[-63,60],[-80,65],[-96,72],[-120,74],[-145,72]],
  [[-56,82],[-42,79],[-28,72],[-38,60],[-50,59],[-58,66]],
  [[-81,12],[-73,10],[-66,7],[-58,3],[-50,-2],[-46,-10],[-48,-20],[-54,-30],[-62,-39],[-68,-55],[-74,-49],[-77,-31],[-79,-12]],
  [[-11,36],[-8,44],[1,50],[8,55],[20,58],[30,60],[42,52],[55,55],[68,58],[82,55],[96,57],[110,53],[125,49],[140,53],[155,60],[170,58],[179,51],[165,45],[150,40],[143,34],[132,31],[123,23],[115,15],[109,8],[102,2],[105,-7],[115,-7],[128,-4],[140,-8],[151,-17],[145,-27],[132,-35],[117,-34],[112,-25],[105,-18],[98,-10],[91,5],[81,8],[74,18],[63,25],[52,28],[43,34],[33,36],[25,39],[17,38],[10,35],[1,38],[-5,36]],
  [[-17,35],[-5,37],[10,35],[24,32],[33,27],[39,15],[50,10],[44,-2],[42,-13],[35,-25],[25,-34],[17,-31],[12,-18],[5,-5],[-4,5],[-12,15],[-17,25]],
  [[35,32],[48,29],[57,21],[54,13],[47,12],[40,18]],
  [[68,24],[78,28],[88,22],[91,12],[82,6],[75,9]],
  [[-9,58],[-3,58],[0,52],[-5,50],[-8,53]],
  [[-25,66],[-16,65],[-14,61],[-22,62]],
  [[47,-13],[50,-16],[49,-25],[45,-24]],
  [[112,-11],[128,-10],[138,-17],[153,-26],[150,-38],[135,-44],[117,-35],[113,-24]],
  [[130,32],[136,35],[141,43],[145,44],[143,35],[138,31]],
  [[119,5],[128,1],[132,-4],[126,-8],[119,-4]],
  [[166,-34],[178,-38],[174,-46],[168,-44]],
];

const projectPolygon = (points: number[][]) =>
  points.map(([lng, lat]) => {
    const point = project(lng, lat);
    return `${point.x},${point.y}`;
  }).join(" ");

const longitudes = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
const latitudes = [-60, -30, 0, 30, 60];

export default function WorldMapChallenge({
  guess,
  onGuess,
  target,
  targetName,
  reveal,
  disabled,
}: WorldMapChallengeProps) {
  const guessXY = guess ? project(guess.lng, guess.lat) : null;
  const targetXY = project(target.lng, target.lat);

  function handleMapClick(event: React.MouseEvent<SVGSVGElement>) {
    if (disabled) return;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const x = Math.max(0, Math.min(1000, point.x));
    const y = Math.max(0, Math.min(500, point.y));
    onGuess({
      lng: Number(((x / 1000) * 360 - 180).toFixed(2)),
      lat: Number((90 - (y / 500) * 180).toFixed(2)),
    });
  }

  return (
    <div className="world-map-wrap">
      <div className="world-map-topline">
        <span><i className="map-live-dot" /> خريطة العالم</span>
        <strong>{guess ? "الدبوس جاهز — ثبّت اختيارك" : "المس المكان على الخريطة"}</strong>
      </div>
      <div className="world-map-canvas">
        <svg
          viewBox="0 0 1000 500"
          role="button"
          aria-label="خريطة العالم، اضغط لتحديد موقعك"
          onClick={handleMapClick}
          className={`world-map-svg ${disabled ? "map-disabled" : ""}`}
        >
          <defs>
            <linearGradient id="map-ocean" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#152e50" />
              <stop offset="100%" stopColor="#09182e" />
            </linearGradient>
            <linearGradient id="map-land" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#b7d99a" />
              <stop offset="100%" stopColor="#78a98a" />
            </linearGradient>
            <filter id="map-pin-shadow" x="-100%" y="-100%" width="300%" height="300%">
              <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#020817" floodOpacity=".55" />
            </filter>
          </defs>
          <rect width="1000" height="500" fill="url(#map-ocean)" />
          {longitudes.map((lng) => {
            const x = project(lng, 0).x;
            return <line key={lng} x1={x} y1="0" x2={x} y2="500" className="map-gridline" />;
          })}
          {latitudes.map((lat) => {
            const y = project(0, lat).y;
            return <line key={lat} x1="0" y1={y} x2="1000" y2={y} className="map-gridline" />;
          })}
          <path d="M0 250 H1000" className="map-equator" />
          {landmasses.map((shape, index) => (
            <polygon key={index} points={projectPolygon(shape)} fill="url(#map-land)" className="map-landmass" />
          ))}
          <g className="map-continent-labels">
            <text x="235" y="170">N. AMERICA</text>
            <text x="325" y="375">S. AMERICA</text>
            <text x="535" y="130">EUROPE</text>
            <text x="570" y="280">AFRICA</text>
            <text x="760" y="165">ASIA</text>
            <text x="825" y="390">OCEANIA</text>
          </g>
          {guessXY && reveal && <line x1={guessXY.x} y1={guessXY.y} x2={targetXY.x} y2={targetXY.y} className="map-guess-line" />}
          {guessXY && <g className="map-guess-pin" filter="url(#map-pin-shadow)">
            <circle cx={guessXY.x} cy={guessXY.y} r="18" className="map-pin-halo" />
            <circle cx={guessXY.x} cy={guessXY.y} r="8" className="map-pin-dot" />
            <circle cx={guessXY.x} cy={guessXY.y} r="3" fill="#fff" />
          </g>}
          {reveal && <g className="map-target-pin" filter="url(#map-pin-shadow)">
            <circle cx={targetXY.x} cy={targetXY.y} r="23" className="map-target-halo" />
            <circle cx={targetXY.x} cy={targetXY.y} r="10" className="map-target-dot" />
            <path d={`M${targetXY.x - 5} ${targetXY.y} L${targetXY.x - 1} ${targetXY.y + 5} L${targetXY.x + 7} ${targetXY.y - 6}`} className="map-target-check" />
            <text x={targetXY.x + 16} y={targetXY.y - 16} className="map-target-label">{targetName}</text>
          </g>}
        </svg>
        <div className="map-zoom-hint"><span>−180°</span><span>خط الاستواء</span><span>+180°</span></div>
      </div>
      <div className="world-map-legend">
        <span><i className="legend-guess" /> دبوسك</span>
        {reveal && <span><i className="legend-target" /> الموقع الصحيح</span>}
        <small>{disabled ? "انتهى التحدي" : "قرّب بإصبعك من الموقع قدر الإمكان"}</small>
      </div>
    </div>
  );
}
