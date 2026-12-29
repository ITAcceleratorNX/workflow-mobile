import Svg, { G, Path } from 'react-native-svg';

/** Контурный значок из макета: сторона квадрата, толщина линии и пути со сдвигом от его угла. */
export interface LineGlyphShape {
  box: number;
  width: number;
  paths: readonly (readonly [number, number, string])[];
}

interface LineGlyphProps {
  shape: LineGlyphShape;
  color: string;
  /** Сторона квадрата, если она не как в макете значка. */
  size?: number;
}

/** Рисует значок, которого нет в наборе MaterialIcons. */
export function LineGlyph({ shape: { box, width, paths }, color, size = box }: LineGlyphProps) {
  return (
    <Svg
      width={size}
      height={size}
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
