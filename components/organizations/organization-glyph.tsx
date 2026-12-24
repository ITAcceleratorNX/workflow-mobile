import Svg, { G, Path } from 'react-native-svg';

const circle = (x: number, y: number, r: number) => `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Контуры из макета: сторона квадрата, толщина линии и пути со сдвигом от его угла. */
const GLYPHS = {
  back: { box: 16, width: 1.7, paths: [[5, 3, 'M 5 0 L 0 5 L 5 10']] },
  forward: { box: 16, width: 1.7, paths: [[6, 3, 'M 0 0 L 5 5 L 0 10']] },
  down: { box: 16, width: 1.6, paths: [[4, 6, 'M 0 0 L 4 4 L 8 0']] },
  up: { box: 16, width: 1.7, paths: [[4, 6, 'M 0 4 L 4 0 L 8 4']] },
  check: { box: 16, width: 1.7, paths: [[2, 4, 'M 0 4 L 4 8 L 12 0']] },
  plus: { box: 18, width: 1.35, paths: [[3.75, 3.75, 'M 0 5.25 L 10.5 5.25 M 5.25 0 L 5.25 10.5']] },
  clock: { box: 18, width: 1.35, paths: [[1.5, 1.5, `M 7.5 3 L 7.5 7.5 L 10.5 9 ${circle(7.5, 7.5, 7.5)}`]] },
  edit: {
    box: 17,
    width: 1.27,
    paths: [[2.13, 1.77, 'M 8.49 1.77 L 11.33 4.6 M 0.7 9.56 L 9.91 0.35 C 10.38 -0.11 10.86 -0.11 11.33 0.35 L 12.74 1.77 C 13.22 2.24 13.22 2.71 12.74 3.18 L 3.54 12.39 L 0 13.1 L 0.7 9.56 Z']],
  },
  archive: { box: 17, width: 1.27, paths: [[2.13, 2.83, 'M 1.41 2.83 L 1.41 11.33 L 11.33 11.33 L 11.33 2.83 M 4.95 5.66 L 7.79 5.66 M 0 0 L 12.75 0 L 12.75 2.83 L 0 2.83 Z']] },
  copy: {
    box: 18,
    width: 1.5,
    paths: [
      [6, 6, 'M 1.5 0 L 8.25 0 A 1.5 1.5 0 0 1 9.75 1.5 L 9.75 8.25 A 1.5 1.5 0 0 1 8.25 9.75 L 1.5 9.75 A 1.5 1.5 0 0 1 0 8.25 L 0 1.5 A 1.5 1.5 0 0 1 1.5 0 Z'],
      [1.5, 1.5, 'M 10.5 2.25 L 10.5 1.5 C 10.5 0.49 10 0 9 0 L 1.5 0 C 0.49 0 0 0.49 0 1.5 L 0 9 C 0 10 0.49 10.5 1.5 10.5 L 2.25 10.5'],
    ],
  },
  search: { box: 20, width: 1.67, paths: [[1.67, 1.67, `M 11.66 11.66 L 16.66 16.66 ${circle(6.66, 6.66, 6.66)}`]] },
  chosen: { box: 20, width: 1.67, paths: [[3.33, 5, 'M 0 5 L 5 10 L 13.33 0']] },
  leave: { box: 20, width: 1.8, paths: [[3, 4, 'M 14 6 L 0 6 M 0 6 L 6 0 M 0 6 L 6 12']] },
  person: {
    box: 16,
    width: 1.2,
    paths: [[2.67, 2, `M 0 12 L 0 10.66 C 0 8.44 1.77 7.33 5.33 7.33 C 8.88 7.33 10.66 8.44 10.66 10.66 L 10.66 12 ${circle(5.33, 2.67, 2.67)}`]],
  },
  offices: {
    box: 16,
    width: 1.2,
    paths: [[1.33, 2, 'M 2.66 12 L 2.66 0 L 10.66 0 L 10.66 12 M 2.66 4 L 0 4 L 0 12 L 13.33 12 L 13.33 4 L 10.66 4 M 5.33 2.66 L 8 2.66 M 5.33 5.33 L 8 5.33 M 5.33 8 L 8 8']],
  },
  people: {
    box: 16,
    width: 1.2,
    paths: [[1.33, 2.67, `M 0 11.33 L 0 10 C 0 8.22 1.55 7.33 4.66 7.33 C 7.77 7.33 9.33 8.22 9.33 10 L 9.33 11.33 M 10 0 C 12.66 1.77 12.66 3.55 10 5.33 M 10.66 7.33 C 12.44 7.77 13.33 9.11 13.33 11.33 ${circle(4.66, 2.67, 2.67)}`]],
  },
} as const satisfies Record<string, { box: number; width: number; paths: readonly (readonly [number, number, string])[] }>;

interface OrganizationGlyphProps {
  name: keyof typeof GLYPHS;
  color: string;
  /** Сторона квадрата, если она не как в макете значка. */
  size?: number;
}

/** Значок раздела «Организации»: в наборе MaterialIcons таких линий нет. */
export function OrganizationGlyph({ name, color, size }: OrganizationGlyphProps) {
  const { box, width, paths } = GLYPHS[name];
  const side = size ?? box;
  return (
    <Svg
      width={side}
      height={side}
      viewBox={`0 0 ${box} ${box}`}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      // Рядом с длинной подписью сокращается она, а не знак.
      style={{ flexShrink: 0 }}
    >
      {paths.map(([x, y, d]) => (
        <G key={d} transform={`translate(${x} ${y})`}>
          <Path d={d} />
        </G>
      ))}
    </Svg>
  );
}
