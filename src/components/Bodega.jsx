/** Ilustración del inicio de sesión: estantería con granos, galería y aseo. */
const Saco = ({ x, y, color = '#e9d8b4', sombra = '#cdb584' }) => (
    <g transform={`translate(${x} ${y})`}>
        <path d="M12 0h56c-4 8-4 12 0 18 14 10 16 78 6 92H6C-4 96-2 28 12 18c4-6 4-10 0-18z" fill={color} />
        <path d="M54 0h14c-4 8-4 12 0 18 14 10 16 78 6 92H52c12-20 12-72 0-92 4-6 4-10 2-18z" fill={sombra} />
        <path d="M12 18h56" stroke="#a88c55" strokeWidth="4" strokeLinecap="round" />
        <path d="M34 82V52m0 8c-8 0-10-6-10-10 7 0 10 4 10 10zm0 0c8 0 10-6 10-10-7 0-10 4-10 10zm0 14c-8 0-10-6-10-10 7 0 10 4 10 10zm0 0c8 0 10-6 10-10-7 0-10 4-10 10z" stroke="#b5762a" strokeWidth="2.5" fill="#e2a650" />
    </g>
);

const Caja = ({ x, y, w = 100, h = 80 }) => (
    <g transform={`translate(${x} ${y})`}>
        <rect width={w} height={h} rx="3" fill="#d49a5b" />
        <path d={`M${w * 0.72} 0H${w - 3}a3 3 0 0 1 3 3V${h - 3}a3 3 0 0 1-3 3H${w * 0.72}z`} fill="#b97f42" />
        <rect x={w * 0.42} width={w * 0.14} height={h} fill="#efc58d" />
        <rect x="10" y={h - 26} width={w * 0.24} height="14" rx="2" fill="#fbf4e6" />
    </g>
);

const Canasta = ({ x, y }) => (
    <g transform={`translate(${x} ${y})`}>
        {[[22, 8, '#d9532c'], [48, 2, '#e9762f'], [74, 6, '#d9532c'], [100, 3, '#7fa83a'], [122, 10, '#e9762f']].map(([cx, cy, c]) => (
            <g key={cx}><circle cx={cx} cy={cy} r="17" fill={c} /><path d={`M${cx} ${cy - 15}q4-9 11-9`} stroke="#4e7a2a" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
        ))}
        <path d="M0 12h144l-8 62H8z" fill="#3f9b8c" />
        <path d="M110 12h34l-8 62h-32z" fill="#2f7f73" />
        <path d="M14 30h114M16 48h110" stroke="#1f6158" strokeWidth="6" strokeLinecap="round" />
    </g>
);

const Botella = ({ x, y, color, sombra }) => (
    <g transform={`translate(${x} ${y})`}>
        <path d="M14 0h18v8H22v8h-8zM8 6h8v5H8z" fill="#f7f3ea" />
        <path d="M12 16h14c2 14 12 16 12 32v46a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V48c0-16 10-18 12-32z" fill={color} />
        <path d="M24 16h2c2 14 12 16 12 32v46a6 6 0 0 1-6 6h-8z" fill={sombra} />
        <rect x="5" y="56" width="23" height="26" rx="3" fill="#f7f3ea" />
    </g>
);

/** Con soloGrano se dibuja únicamente la balda inferior, para pantallas pequeñas. */
export default function Bodega({ soloGrano, className }) {
    return (
        <svg viewBox={soloGrano ? '0 372 720 248' : '0 0 720 620'} preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true">
            <rect x="-2000" y="560" width="4720" height="60" fill="#0a2624" />

            {/* Fondo de la estantería */}
            <rect x="70" y="60" width="580" height="500" fill="#0c2d2a" />

            {/* Aseo */}
            {[[110, '#4f9fd0', '#3880ae'], [160, '#4f9fd0', '#3880ae'], [210, '#f2a541', '#d9822b'], [260, '#f2a541', '#d9822b'], [310, '#e5e0d2', '#c6bfab']].map(([x, c, s]) => <Botella key={x} x={x} y={105} color={c} sombra={s} />)}
            <Caja x={400} y={125} /><Caja x={510} y={115} w={110} h={90} />
            {/* Galería */}
            <Canasta x={100} y={298} /><Canasta x={262} y={298} /><Caja x={440} y={292} w={90} /><Caja x={540} y={302} w={80} h={70} />
            {/* Grano */}
            <Saco x={100} y={432} /><Saco x={190} y={432} color="#f0e3c6" sombra="#d6c194" /><Saco x={280} y={432} /><Saco x={440} y={432} color="#f0e3c6" sombra="#d6c194" /><Saco x={530} y={432} />

            {/* Estructura */}
            {[205, 372, 542].map((y) => <g key={y}><rect x="60" y={y} width="600" height="18" fill="#e07b39" /><rect x="60" y={y + 12} width="600" height="6" fill="#b95c23" /></g>)}
            {[60, 640].map((x) => <g key={x}><rect x={x} y="30" width="22" height="545" fill="#24756c" /><rect x={x + 15} y="30" width="7" height="545" fill="#175249" />{[70, 120, 170, 250, 300, 350, 420, 470, 520].map((y) => <rect key={y} x={x + 5} y={y} width="6" height="12" rx="2" fill="#0a2624" />)}</g>)}
            <ellipse cx="360" cy="582" rx="330" ry="9" fill="#061a18" />
        </svg>
    );
}
