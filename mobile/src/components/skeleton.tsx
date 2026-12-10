import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";

/** A pulsing placeholder block. Size and shape come from className. */
export function Skeleton({ className = "" }: { className?: string }) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();

    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <View className={`rounded-lg bg-raised-strong ${className}`} />
    </Animated.View>
  );
}

/** Avatar + two text lines, the shape of a friend row. */
export function SkeletonRow() {
  return (
    <View className="flex-row items-center py-3">
      <Skeleton className="h-11 w-11 rounded-full" />

      <View className="ml-3 flex-1">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-2 h-3 w-48" />
      </View>

      <Skeleton className="h-4 w-14" />
    </View>
  );
}

/** A card with a title line, a detail line and a footer bar. */
export function SkeletonCard() {
  return (
    <View className="mb-4 rounded-3xl border border-line bg-card p-5">
      <View className="flex-row items-start justify-between">
        <View>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-3 w-24" />
        </View>

        <Skeleton className="h-5 w-20" />
      </View>

      <Skeleton className="mt-5 h-3 w-52" />
      <Skeleton className="mt-3 h-3 w-44" />
      <Skeleton className="mt-5 h-11 w-full rounded-2xl" />
    </View>
  );
}
