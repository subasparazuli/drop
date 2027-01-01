import React from 'react';
import { StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import {
  BarcodeIcon,
  HomeIcon,
  PopularIcon,
  WatchlistIcon,
} from '@/components/DropIcons';
import { useDrop } from '@/context/DropContext';
import { COLORS, FONTS } from '@/lib/theme';

export default function TabLayout() {
  const { watchlist } = useDrop();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.ink,
        tabBarInactiveTintColor: COLORS.soft,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <HomeIcon
              size={21}
              color={typeof color === 'string' ? color : COLORS.ink}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="popular"
        options={{
          title: 'Popular',
          tabBarIcon: ({ color }) => (
            <PopularIcon
              size={21}
              color={typeof color === 'string' ? color : COLORS.ink}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="watchlist"
        options={{
          title: 'Saved',
          tabBarBadge: watchlist.length > 0 ? watchlist.length : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: ({ color, focused }) => (
            <WatchlistIcon
              size={21}
              color={typeof color === 'string' ? color : COLORS.ink}
              filled={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: 'Scan',
          tabBarIcon: ({ color }) => (
            <BarcodeIcon
              size={21}
              color={typeof color === 'string' ? color : COLORS.ink}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.paper,
    borderTopColor: COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
  badge: {
    backgroundColor: COLORS.ink,
    color: COLORS.paper,
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
});
