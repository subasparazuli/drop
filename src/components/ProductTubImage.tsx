import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import { COLORS } from '@/lib/theme';
import type { CategoryKey, ProductPhoto } from '@/lib/types';

interface ProductTubImageProps {
  photo: ProductPhoto | null | undefined;
  size?: number;
  caps?: boolean;
  sort?: Exclude<CategoryKey, 'all'> | null;
}

function DrawnTubFallback({
  size,
  caps,
  sort,
}: {
  size: number;
  caps?: boolean;
  sort?: Exclude<CategoryKey, 'all'> | null;
}) {
  const accentFill =
    sort === 'protein'
      ? '#111111'
      : sort === 'creatine'
        ? '#262626'
        : sort === 'burner'
          ? '#3d3d3d'
          : '#111111';

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Ellipse cx={60} cy={104} rx={30} ry={5} fill="rgba(0,0,0,0.14)" />
      {caps ? (
        <>
          <Rect
            x={38}
            y={22}
            width={44}
            height={14}
            rx={4}
            fill={COLORS.ink}
          />
          <Rect
            x={32}
            y={36}
            width={56}
            height={66}
            rx={10}
            fill={COLORS.mist}
            stroke={COLORS.line}
            strokeWidth={2}
          />
          <Rect x={34} y={50} width={52} height={34} fill={accentFill} />
          <Path
            d="M44 63h32M44 71h20"
            stroke={COLORS.paper}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <Rect
            x={28}
            y={20}
            width={64}
            height={15}
            rx={4}
            fill={COLORS.ink}
          />
          <Rect
            x={24}
            y={35}
            width={72}
            height={67}
            rx={10}
            fill={COLORS.mist}
            stroke={COLORS.line}
            strokeWidth={2}
          />
          <Rect x={26} y={48} width={68} height={38} fill={accentFill} />
          <Path
            d="M38 62h44M38 71h26"
            stroke={COLORS.paper}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

export function ProductTubImage({
  photo,
  size = 110,
  caps = false,
  sort = null,
}: ProductTubImageProps) {
  const [failed, setFailed] = useState(false);

  if (!photo?.src || failed) {
    return (
      <View style={[styles.wrap, { width: size, height: size }]}>
        <DrawnTubFallback size={size} caps={caps} sort={sort} />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Image
        source={{ uri: photo.src }}
        style={{ width: size, height: size }}
        contentFit="contain"
        transition={180}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
