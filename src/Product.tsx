function OatMilk() {
  return (
    <g transform="rotate(-5 50 50)">
      <path fill="#305d93" d="M18 31 31 14V7l42 5v7l8 15v53l-20 9-43-6z" />
      <path fill="#5396d9" d="m18 31 43 5v60l-43-6z" />
      <path fill="#b6dfff" d="m18 31 13-17 42 5-12 17z" />
      <path fill="#75b6ed" d="M31 7l42 5v7l-42-5zM61 36l12-17 8 15z" />
      <path fill="#396da5" d="m66 34 7-10 5 9z" />
      <path d="m32 10 38 5M21 33l37 4" stroke="#e4f3ff" strokeWidth="2" />
      <ellipse cx="44" cy="27" rx="9.5" ry="4" fill="#6695b9" />
      <rect x="36" y="18" width="16" height="9" rx="4" fill="#e5e6d5" />
      <ellipse cx="44" cy="19" rx="8" ry="3.6" fill="#fffdf0" />
      <path fill="#3373b7" d="M18 73q6-7 14-1t14 1 15 0v23l-43-6z" />
      <ellipse cx="40" cy="57" rx="16" ry="17" fill="#fff7e4" />
      <g transform="rotate(20 40 57)">
        <path d="M40 71V46" stroke="#92612d" strokeWidth="2.4" />
        <path
          fill="#e7a139"
          d="M40 54q-7-6 0-12 7 6 0 12m0 5q-9 0-9-9 9 1 9 9 1-8 9-9 0 9-9 9m0 8q-9 0-9-8 9 0 9 8 1-8 9-8 0 8-9 8"
        />
      </g>
      <path stroke="#bedff8" strokeWidth="2.5" d="m29 81 21 3m17-37 9-4m-9 10 9-4m-9 10 6-3" />
    </g>
  );
}

function Coffee() {
  return (
    <g transform="rotate(7 50 50)">
      <path fill="#953e34" d="m20 9 61 2-2 13 5 61-5 7H17l6-66z" />
      <path fill="#d54f3b" d="M20 9h60l-5 14 6 58-6 9H16l5-67z" />
      <path fill="#fa765a" d="M20 9h51l-2 13 3 61-3 7H16l5-67z" />
      <path fill="#ed5e48" d="m21 21 48-1-7 9-26-4-15 7zM16 90l9-11 24 4 15-9 5 16z" />
      <path d="m24 14 42 1M23 80l13-3" stroke="#ffb399" strokeWidth="3" />
      <rect x="26" y="32" width="38" height="41" rx="4" fill="#ffefce" />
      <g transform="rotate(34 45 49)">
        <ellipse cx="45" cy="49" rx="10.5" ry="14" fill="#63332c" />
        <path d="M45 35c-10 13 10 15 0 28" stroke="#ffefce" strokeWidth="2.7" fill="none" />
      </g>
      <path d="M35 67h20" stroke="#b05537" strokeWidth="3" />
      <path d="m76 67-3 13 6 1" stroke="#a64330" strokeWidth="2" fill="none" />
    </g>
  );
}

function Egg({ x, y, shell }: { x: number; y: number; shell: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path fill={shell} d="M-13 0C-13-10-7-21 0-21S13-10 13 0A13 13 0 1 1-13 0" />
      <path fill="#9b501f" opacity=".18" d="M5-19Q16 6-9 9C10 23 21-5 5-19" />
      <path d="M-8-5q1-6 5-9" stroke="#fff" strokeWidth="3.4" opacity=".64" fill="none" />
    </g>
  );
}

function Eggs() {
  return (
    <g transform="rotate(-6 50 50)">
      <rect x="8" y="12" width="84" height="41" rx="9" fill="#e4ac46" />
      <rect x="8" y="10" width="84" height="39" rx="9" fill="#ffe9a2" />
      <rect x="15" y="16" width="70" height="28" rx="7" fill="#f6cf70" />
      <path fill="#e6b555" d="M18 36V23q0-5 6-5h52q6 0 6 5v2H27q-7 0-9 11" />
      <path fill="#b27633" d="M8 46h84l5 18-94 1z" />
      <Egg x={23} y={51} shell="#f7b86e" />
      <Egg x={50} y={49} shell="#fff6de" />
      <Egg x={77} y={51} shell="#f7b86e" />
      <Egg x={21} y={65} shell="#fff9ea" />
      <Egg x={50} y={64} shell="#f4af66" />
      <Egg x={79} y={65} shell="#fff9ea" />
      <path
        fill="#e4ae47"
        d="M4 66h92l-6 18q-1 5-6 5H71q-5 0-8-6-2 6-6 6H43q-4 0-7-6-2 6-7 6H16q-5 0-6-5z"
      />
      <path
        fill="#ffdc76"
        d="M5 69h27l-2 11q-1 4-5 4H14q-4 0-5-4zm33 0h23l-2 11q0 4-4 4H45q-4 0-5-4zm30 0h25l-5 11q-1 4-5 4H73q-4 0-4-4z"
      />
      <rect x="2" y="63" width="96" height="9" rx="4" fill="#ffe9a2" />
    </g>
  );
}

function Avocado() {
  return (
    <g transform="rotate(25 50 50)">
      <path fill="#234c32" d="M25 23C28-2 67-3 70 26S88 56 81 74C70 109 12 99 14 62q0-9 6-24z" />
      <path fill="#569742" d="M32 23C36-1 65 1 69 24S84 52 81 70C72 101 22 98 21 65q0-12 6-24z" />
      <path fill="#c0df56" d="M36 24C39 5 60 5 65 25S79 54 77 69C71 95 27 93 25 65q0-11 6-23z" />
      <path fill="#fff2a0" d="M41 27q9-25 19 0c3 15 15 27 12 41-6 25-42 20-42-2 0-11 7-24 11-39" />
      <ellipse cx="50" cy="65" rx="19" ry="20" fill="#ce9339" />
      <circle cx="51" cy="62" r="18" fill="#793e25" />
      <circle cx="54" cy="59" r="15" fill="#a85a31" />
      <path fill="#d78a51" d="M50 48c-5 2-9 8-7 11s5-3 11-5 3-8-4-6" />
      <path d="M39 36q2-13 7-16" stroke="#ffffd4" strokeWidth="4" fill="none" />
    </g>
  );
}

function Sourdough() {
  return (
    <g transform="rotate(-30 50 50)">
      <ellipse cx="50" cy="54" rx="48" ry="31" fill="#9c5127" />
      <ellipse cx="50" cy="49" rx="47" ry="31" fill="#ce722e" />
      <ellipse cx="50" cy="44" rx="44" ry="26" fill="#f2a752" />
      <path fill="#f9c87c" d="M11 37q24-30 65-13-35-6-52 18-20 17-13-5" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 19} ${(i - 1) ** 2 * 3})`}>
          <path fill="#a64e21" d="M21 25q18 5 19 34-12-8-19-34" />
          <path fill="#ffe6a8" d="M21 25q16 11 19 34-20-7-19-34" />
        </g>
      ))}
      <path d="m14 52 3 3m8 4 2 3m25-2 2 3m29-29 3 4m-2 8 2 3" stroke="#ffecc5" strokeWidth="2.5" />
    </g>
  );
}

function Yogurt() {
  return (
    <g transform="rotate(-5 50 50)">
      <path fill="#256693" d="M10 25h80l-9 58q-31 15-62 0z" />
      <path fill="#2d9eaf" d="M10 25h70l-9 58q-21 12-52 0z" />
      <path fill="#c5e3ed" d="M12 37q38 11 76 0l-5 34q-33 14-66 0z" />
      <path fill="#fff9ec" d="M12 37q35 10 66 2l-5 35q-27 9-56-3z" />
      <path fill="#204c77" d="M32 70V58a15 15 0 0 1 30 0v12h-7V58a8 8 0 0 0-16 0v12z" />
      <path fill="#e6a744" d="M42 70V58a5 5 0 0 1 10 0v12z" />
      <path fill="#204c77" d="M6 18h88v10c0 15-88 15-88 0z" />
      <ellipse cx="50" cy="19" rx="44" ry="12" fill="#5fbfca" />
      <ellipse cx="50" cy="19" rx="33" ry="8" fill="#2c7198" />
      <path fill="#fff9ec" d="M29 19q18-10 41 0-18 9-41 0" />
    </g>
  );
}

function Berry({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <circle r="18.5" fill="#23386b" />
      <circle cx="-1" cy="-2" r="16.5" fill="#435cac" />
      <ellipse cx="-3" cy="-5" rx="13" ry="11" fill="#617acc" />
      <path fill="#23386b" d="M-4-7 0-14l3 7 8-1-6 5 2 6-7-3-7 3 2-6-6-5z" />
      <path d="M-12-7q-1 4 2 7" stroke="#acbff5" strokeWidth="2.8" fill="none" />
    </g>
  );
}

function Blueberries() {
  return (
    <>
      <path fill="#498051" d="M52 45Q42 7 86 4q1 36-34 41M43 41Q9 43 6 12q36-3 37 29" />
      <path fill="#87ba5f" d="M52 45Q42 7 86 4ZM43 41Q9 43 6 12Z" />
      <Berry x={44} y={32} angle={-15} />
      <Berry x={70} y={47} angle={42} />
      <Berry x={27} y={58} angle={-55} />
      <Berry x={76} y={73} angle={84} />
      <Berry x={47} y={76} angle={15} />
    </>
  );
}

function Rigatoni({ angle, x, y }: { angle: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path fill="#d38327" d="M-31-12h62v24h-62q-8-12 0-24" />
      <path fill="#f1b537" d="M-31-12h62V7h-64q-4-10 2-19" />
      <path d="M-29-8h59M-31-3h60M-32 2h61" stroke="#ffe596" strokeWidth="2.5" />
      <ellipse cx="31" rx="8" ry="12" fill="#ffdc7a" />
      <ellipse cx="31" rx="4.5" ry="8" fill="#965326" />
    </g>
  );
}

function Bag() {
  return (
    <>
      <path fill="none" stroke="#7a5736" strokeWidth="6" d="M35 35V22a15 15 0 0 1 30 0v13" />
      <path fill="#c68444" d="M20 29h60l8 61H12z" />
      <path fill="#f2c782" d="M20 29h47l6 61H12z" />
      <path fill="#478451" d="M42 68q-1-25 18-23-1 19-18 23m0 0Q25 67 25 53q16 0 17 15" />
    </>
  );
}

function illustration(name: string) {
  switch (name.toLowerCase()) {
    case "oat milk":
      return <OatMilk />;
    case "coffee":
      return <Coffee />;
    case "eggs":
      return <Eggs />;
    case "avocados":
      return <Avocado />;
    case "sourdough":
      return <Sourdough />;
    case "greek yogurt":
      return <Yogurt />;
    case "blueberries":
      return <Blueberries />;
    case "pasta":
      return (
        <>
          <Rigatoni x={43} y={33} angle={-27} />
          <Rigatoni x={55} y={56} angle={-27} />
          <Rigatoni x={50} y={69} angle={18} />
        </>
      );
    default:
      return <Bag />;
  }
}

export function Product({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="50" cy="90" rx="34" ry="5" fill="#3b351d" opacity=".11" />
      {illustration(name)}
    </svg>
  );
}
